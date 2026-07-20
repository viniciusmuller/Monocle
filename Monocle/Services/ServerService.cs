using Fleck;
using Monocle.Api;
using Monocle.Config;
using Monocle.Models;
using Monocle.Persistence;
using Newtonsoft.Json;
using Newtonsoft.Json.Serialization;
using Rocket.Core.Logging;
using Rocket.Unturned;
using Rocket.Unturned.Events;
using Rocket.Unturned.Player;
using SDG.Unturned;
using Steamworks;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Authentication;
using System.Security.Cryptography.X509Certificates;

namespace Monocle.Services
{
    internal class ServerService
    {
        WebSocketServer? SocketServer { get; set; }
        Dictionary<Guid, UserSession> LoggedInUsers { get; set; }
        MonocleConfiguration Config { get; set; }
        UnturnedService UnturnedService { get; set; }
        LoginAttemptTracker LoginAttempts { get; set; }
        PersistenceFactory Persistence { get; set; }
        AuditLogService AuditLog { get; set; }
        CombatLogService CombatLog { get; set; }
        RaidDetectionService RaidDetection { get; set; }
        DiscordWebhookService Discord { get; set; }
        PlayerHistoryService PlayerHistory { get; set; }
        EconomyService Economy { get; set; }

        JsonSerializerSettings SerializationSettings;

        public ServerService(MonocleConfiguration config, UnturnedService unturnedService)
        {
            Config = config;
            LoggedInUsers = new();
            UnturnedService = unturnedService;
            LoginAttempts = new LoginAttemptTracker(config.MaxFailedLoginAttempts, config.LoginLockoutSeconds);
            Persistence = new PersistenceFactory(config);
            AuditLog = new AuditLogService(Persistence.AuditLog());
            CombatLog = new CombatLogService(Persistence.CombatLog(), config.CombatLogWindowSeconds);
            RaidDetection = new RaidDetectionService(config.RaidDetectionEnabled, config.RaidAlertCooldownSeconds);
            Discord = new DiscordWebhookService(config);
            PlayerHistory = new PlayerHistoryService(Persistence.PlayerHistory());
            Economy = new EconomyService(config.Uconomy);

            SerializationSettings = new JsonSerializerSettings
            {
                ContractResolver = new CamelCasePropertyNamesContractResolver(),
                Converters = new List<JsonConverter>
                {
                    // StringEnumConverter without naming strategy - uses original enum names
                    new Newtonsoft.Json.Converters.StringEnumConverter()
                }
            };
        }

        public void Start()
        {
            BindListeners();
            SocketServer = ConfigureServer();
            SocketServer.Start(socket =>
            {
                socket.OnOpen = () => HandleOpen(socket);
                socket.OnClose = () => HandleClose(socket);
                socket.OnMessage = message => HandleMessage(socket, message);
            });
            Discord.NotifyServerStatus(up: true);
        }

        private WebSocketServer ConfigureServer()
        {
            var scheme = Config.UseSsl ? "wss" : "ws";
            var url = $"{scheme}://{Config.BindAddress}:{Config.ListenPort}";
            var server = new WebSocketServer(url);

            if (Config.UseSsl)
            {
                if (string.IsNullOrEmpty(Config.CertificatePath))
                {
                    throw new InvalidOperationException(
                        "UseSsl is enabled but CertificatePath is not set. Provide a .pfx certificate or disable UseSsl.");
                }

                // Fleck serves wss:// when given a certificate. The .pfx bundles the private
                // key, so it (and its password) must stay out of source control.
                server.Certificate = new X509Certificate2(Config.CertificatePath, Config.CertificatePassword);
                server.EnabledSslProtocols = SslProtocols.Tls12;
            }

            Logger.Log($"Starting WebSocket server at {url}");
            return server;
        }

        public void Stop()
        {
            Discord.NotifyServerStatus(up: false);
            if (SocketServer != null)
            {
                Logger.Log($"Stopping server...");
                SocketServer.Dispose();
            }
        }

        void BindListeners()
        {
            UnturnedPlayerEvents.OnPlayerDeath += (deadPlayer, cause, limb, murdererId) =>
            {
                var @event = EventHandlers.PlayerDeath(deadPlayer, murdererId, cause);
                var message = BuildMessage(ServerMessageType.OnPlayerDeath, @event);
                BroadcastEvent(message);
            };

            UnturnedPlayerEvents.OnPlayerChatted += (UnturnedPlayer player, ref UnityEngine.Color color, string message, EChatMode chatMode, ref bool _cancel) =>
            {
                // TODO: If message starts with /, then it's a command, but can we check if the command failed or succeeded?

                var @event = EventHandlers.PlayerMessage(player, color, chatMode, message);
                var serverMessage = BuildMessage(ServerMessageType.OnPlayerMessage, @event);
                BroadcastEvent(serverMessage);
            };

            U.Events.OnPlayerConnected += (player) =>
            {
                PlayerHistory.OnConnected(player.CSteamID.ToString(), player.DisplayName);

                var @event = EventHandlers.PlayerJoinedOrLeft(player);
                var message = BuildMessage(ServerMessageType.OnPlayerJoined, @event);
                BroadcastEvent(message);
            };

            U.Events.OnPlayerDisconnected += (player) =>
            {
                PlayerHistory.OnDisconnected(player.CSteamID.ToString());

                var @event = EventHandlers.PlayerJoinedOrLeft(player);
                var message = BuildMessage(ServerMessageType.OnPlayerLeft, @event);
                BroadcastEvent(message);

                // Combat-log detection: did this player disconnect right after PvP damage?
                var combat = CombatLog.HandleDisconnect(player.CSteamID.ToString(), player.DisplayName);
                if (combat != null)
                {
                    Logger.Log($"Suspected combat log: {combat.PlayerName} ({combat.PlayerId})");
                    var alert = BuildMessage(ServerMessageType.CombatLogAlert, combat);
                    BroadcastEvent(alert);
                    Discord.NotifyCombatLog(combat);
                }
            };

            // ⚠️ Confirm this Rocket event signature against your RocketMod build. The
            // `killer` CSteamID is the attacker; PvP is inferred from it resolving to a
            // different connected player (zombie/animal/environment damage has no player killer).
            UnturnedPlayerEvents.OnPlayerDamaged += (UnturnedPlayer player, ref EDeathCause cause,
                ref ELimb limb, ref CSteamID killer, ref UnityEngine.Vector3 direction,
                ref float damage, ref float times, ref bool canDamage) =>
            {
                if (killer != CSteamID.Nil && killer != player.CSteamID && Utils.TryGetPlayer(killer, out var attacker))
                {
                    CombatLog.RegisterPvpDamage(
                        player.CSteamID.ToString(), player.DisplayName,
                        killer.ToString(), attacker.player.name);
                }
            };
        }

        void BroadcastEvent<T>(ServerMessage<T> message)
        {
            var payload = JsonConvert.SerializeObject(message, SerializationSettings);
            foreach (var session in LoggedInUsers.Values)
            {
                session.Connection.Send(payload);
            }
        }

        void HandleOpen(IWebSocketConnection socket)
        {
            Logger.Log($"New connection from {socket.ConnectionInfo.Host}");
        }

        void HandleClose(IWebSocketConnection socket)
        {
            Logger.Log($"Closed connection from {socket.ConnectionInfo.Host}");

            if (LoggedInUsers.TryGetValue(socket.ConnectionInfo.Id, out var session))
            {
                Logger.Log($"User {session.User.Username} logged off");
                LoggedInUsers.Remove(socket.ConnectionInfo.Id);
            }
        }

        void HandleMessage(IWebSocketConnection socket, string payload)
        {
            var isAuthenticated = LoggedInUsers.TryGetValue(socket.ConnectionInfo.Id, out var session);
            var type = GetRequestType(payload) ?? RequestType.Unknown;
            if (isAuthenticated)
            {
                // Expire long-lived sessions: force the client to re-authenticate.
                if (session!.IsExpired(Config.SessionTimeoutMinutes))
                {
                    Logger.Log($"Session for {session.User.Username} expired; requiring re-login");
                    LoggedInUsers.Remove(socket.ConnectionInfo.Id);
                    socket.Close();
                    return;
                }

                var user = session.User;

                // Authorization is enforced on the server: the frontend only hides controls,
                // so a forged frame from a lower-privileged session must be rejected here.
                if (type != RequestType.Unknown && !Permissions.IsAllowed(user.Type, type))
                {
                    Logger.Log($"Denied '{type}' for user {user.Username} (role {user.Type})");
                    var denied = BuildMessage(ServerMessageType.Unauthorized, new UnauthorizedError(type, user.Type));
                    SendMessage(socket, denied);
                    return;
                }

                // Audit powerful/destructive actions before dispatch, tying the action to
                // the responsible admin. Reads (including viewing the audit log) are skipped.
                if (Permissions.IsAuditable(type))
                {
                    var entry = AuditLog.Record(user.Username ?? "unknown", type.ToString(), payload);
                    if (entry != null)
                        Discord.NotifyAdminAction(entry.AdminUser, entry.Action, entry.TargetPlayer);
                }

                try
                {
                    ServeRequest(socket, type, payload);
                } catch (Exception ex)
                {
                    Logger.Log(ex.Message);
                    var message = BuildMessage(ServerMessageType.InternalServerError, new InternalError(ex));
                    SendMessage(socket, message);
                }
            }
            else
            {
                var ip = socket.ConnectionInfo.ClientIpAddress;

                if (LoginAttempts.IsLockedOut(ip))
                {
                    Logger.Log($"Rejected login from locked-out IP {ip}");
                    socket.Close();
                    return;
                }

                var loginPayload = JsonConvert.DeserializeObject<LoginRequest>(payload, SerializationSettings);
                var user = Authenticate(loginPayload);
                if (user != null)
                {
                    LoginAttempts.RegisterSuccess(ip);
                    var model = new SuccesfulAuthResponse(user.Type);
                    var response = BuildMessage(ServerMessageType.SuccessfulLogin, model);
                    SendMessage(socket, response);
                    // Never log the password; the username and role are enough for an audit trail.
                    Logger.Log($"Host {socket.ConnectionInfo.Host} logged in as {user.Username} ({user.Type})");
                    LoggedInUsers[socket.ConnectionInfo.Id] = new UserSession(socket, user);
                }
                else
                {
                    LoginAttempts.RegisterFailure(ip);
                    // We don't send an error message because the socket closes before it receives the message
                    socket.Close();
                }
            }
        }

        private void GotScreenshot(string playerId, Guid socketId, byte[] jpg)
        {
            if (LoggedInUsers.TryGetValue(socketId, out var session))
            {
                var socket = session.Connection;
                var message = BuildMessage(ServerMessageType.PlayerScreenshot, new PlayerScreenshotResponse
                {
                    PlayerId = playerId,
                    ScreenEncoded = Convert.ToBase64String(jpg),
                });
                SendMessage(socket, message);
            }
        }

        void ServeRequest(IWebSocketConnection socket, RequestType? type, string payload)
        {
            switch (type)
            {
                case RequestType.Players:
                    var playerModels = UnturnedService.GetPlayers();
                    BuildMessageAndSend(socket, ServerMessageType.Players, playerModels);

                    // Raid detection runs off the players snapshot the panel already polls.
                    foreach (var raid in RaidDetection.Scan(playerModels))
                    {
                        var raidMessage = BuildMessage(ServerMessageType.RaidAlert, raid);
                        BroadcastEvent(raidMessage);
                        Discord.NotifyRaid(raid);
                    }
                    return;
                case RequestType.Structures:
                    // Structs are floors, walls, roofs, stairs, etc
                    var structures = UnturnedService.GetStructures();
                    BuildMessageAndSend(socket, ServerMessageType.Structures, structures);
                    return;
                case RequestType.Barricades:
                    // Barricades are everything that can be stick into cars: lockers, wardrobes, metal plates, etc
                    var barricades = UnturnedService.GetBarricades();
                    BuildMessageAndSend(socket, ServerMessageType.Barricades, barricades);
                    return;
                case RequestType.Vehicles:
                    var vehicles = UnturnedService.GetVehicles();
                    BuildMessageAndSend(socket, ServerMessageType.Vehicles, vehicles);
                    return;
                case RequestType.ServerInfo:
                    var serverInfo = UnturnedService.GetServerInfo();
                    BuildMessageAndSend(socket, ServerMessageType.ServerInfo, serverInfo);
                    return;
                case RequestType.PlayerScreenshot:
                    var request = DeserializeRequest<PlayerScreenshotRequest>(payload);
                    var userId = request?.Data?.UserId;

                    if (userId != null)
                    {
                        UnturnedService.ScreenshotPlayer(userId, socket.ConnectionInfo.Id, GotScreenshot);
                    } else
                    {
                        // TODO: Throw error if user id does not exist in the request
                        BuildMessageAndSend(socket, ServerMessageType.UserNotFound, new UserNotFoundError(userId!));
                    }
                    return;
                case RequestType.GameMap:
                    var gameMap = UnturnedService.GetGameMap();
                    var gameMapEncoded = Convert.ToBase64String(gameMap);
                    BuildMessageAndSend(socket, ServerMessageType.GameMap, gameMapEncoded);
                    return;
                case RequestType.AllItems:
                    var allItems = UnturnedService.GetAllItemAssets();
                    BuildMessageAndSend(socket, ServerMessageType.AllItems, allItems);
                    return;
                case RequestType.AllVehicles:
                    var allVehicles = UnturnedService.GetAllVehicleAssets();
                    BuildMessageAndSend(socket, ServerMessageType.AllVehicles, allVehicles);
                    return;
                case RequestType.GivePlayerItem:
                    var giveItemReq = DeserializeRequest<GivePlayerItemRequest>(payload);
                    if (giveItemReq?.Data != null && giveItemReq.Data.PlayerId != null)
                    {
                        UnturnedService.GivePlayerItem(
                            giveItemReq.Data.PlayerId,
                            giveItemReq.Data.ItemId,
                            giveItemReq.Data.Amount
                        );
                    }
                    return;
                case RequestType.SetServerTime:
                    var timeReq = DeserializeRequest<SetServerTimeRequest>(payload);
                    if (timeReq?.Data != null)
                    {
                        UnturnedService.SetServerTime(timeReq.Data.Time);
                    }
                    return;
                case RequestType.TeleportPlayer:
                    var tpReq = DeserializeRequest<TeleportPlayerRequest>(payload);
                    if (tpReq?.Data != null && tpReq.Data.PlayerId != null)
                    {
                        UnturnedService.TeleportPlayer(
                            tpReq.Data.PlayerId,
                            tpReq.Data.X,
                            tpReq.Data.Y,
                            tpReq.Data.Z,
                            tpReq.Data.TargetPlayerId
                        );
                    }
                    return;
                case RequestType.BroadcastMessage:
                    var msgReq = DeserializeRequest<BroadcastMessageRequest>(payload);
                    if (msgReq?.Data != null && msgReq.Data.Message != null)
                    {
                        UnturnedService.BroadcastMessage(msgReq.Data.Message, msgReq.Data.TargetPlayerId);
                        // A broadcast aimed at one player is treated as a formal warning.
                        if (!string.IsNullOrEmpty(msgReq.Data.TargetPlayerId))
                            PlayerHistory.RecordWarn(msgReq.Data.TargetPlayerId!);
                    }
                    return;
                case RequestType.HealPlayer:
                    var healReq = DeserializeRequest<HealPlayerRequest>(payload);
                    if (healReq?.Data != null && healReq.Data.PlayerId != null)
                    {
                        UnturnedService.HealPlayer(
                            healReq.Data.PlayerId,
                            healReq.Data.Health,
                            healReq.Data.Food,
                            healReq.Data.Water,
                            healReq.Data.Stamina
                        );
                    }
                    return;
                case RequestType.MaximizeSkills:
                    var maxSkillsReq = DeserializeRequest<MaximizeSkillsRequest>(payload);
                    if (maxSkillsReq?.Data != null)
                    {
                        UnturnedService.MaximizeSkills(maxSkillsReq.Data.PlayerId ?? "");
                    }
                    return;

                case RequestType.SpawnVehicle:
                    var spawnVehicleReq = DeserializeRequest<SpawnVehicleRequest>(payload);
                    if (spawnVehicleReq?.Data != null && spawnVehicleReq.Data.PlayerId != null)
                    {
                        UnturnedService.SpawnVehicle(spawnVehicleReq.Data.PlayerId, spawnVehicleReq.Data.VehicleId);
                    }
                    return;

                case RequestType.KickPlayer:
                    var kickReq = DeserializeRequest<KickPlayerRequest>(payload);
                    if (kickReq?.Data != null)
                    {
                        UnturnedService.KickPlayer(
                            kickReq.Data.PlayerId ?? "",
                            kickReq.Data.Reason ?? "Kicked by admin"
                        );
                        if (kickReq.Data.PlayerId != null)
                            PlayerHistory.RecordKick(kickReq.Data.PlayerId);
                    }
                    return;
                case RequestType.BanPlayer:
                    var banReq = DeserializeRequest<BanPlayerRequest>(payload);
                    if (banReq?.Data != null)
                    {
                        UnturnedService.BanPlayer(
                            banReq.Data.PlayerId ?? "",
                            banReq.Data.Reason ?? "Banned by admin",
                            banReq.Data.Duration
                        );
                    }
                    return;
                case RequestType.DestroyVehicle:
                    var destroyVehicleReq = DeserializeRequest<DestroyVehicleRequest>(payload);
                    if (destroyVehicleReq?.Data != null)
                    {
                        UnturnedService.DestroyVehicle(destroyVehicleReq.Data.InstanceId);
                    }
                    return;
                case RequestType.DestroyItem:
                    var destroyItemReq = DeserializeRequest<DestroyItemRequest>(payload);
                    if (destroyItemReq?.Data != null)
                    {
                        UnturnedService.DestroyBarricadeOrStructure(destroyItemReq.Data.InstanceId);
                    }
                    return;
                case RequestType.ClearPlayerInventory:
                    var clearInvReq = DeserializeRequest<ClearPlayerInventoryRequest>(payload);
                    if (clearInvReq?.Data != null)
                    {
                        UnturnedService.ClearPlayerInventory(clearInvReq.Data.PlayerId ?? "");
                    }
                    return;
                case RequestType.GetAuditLog:
                    var auditReq = DeserializeRequest<GetAuditLogRequest>(payload);
                    var entries = AuditLog.Query(
                        auditReq?.Data?.AdminUser,
                        auditReq?.Data?.TargetPlayer,
                        auditReq?.Data?.Limit ?? 500
                    );
                    BuildMessageAndSend(socket, ServerMessageType.AuditLog, entries);
                    return;
                case RequestType.GetCombatLog:
                    var combatReq = DeserializeRequest<GetCombatLogRequest>(payload);
                    var combatEntries = CombatLog.Query(
                        combatReq?.Data?.PlayerId,
                        combatReq?.Data?.From,
                        combatReq?.Data?.To,
                        combatReq?.Data?.Limit ?? 500
                    );
                    BuildMessageAndSend(socket, ServerMessageType.CombatLog, combatEntries);
                    return;
                case RequestType.MarkCombatLogReviewed:
                    var reviewReq = DeserializeRequest<MarkCombatLogReviewedRequest>(payload);
                    if (reviewReq?.Data?.Id != null)
                    {
                        CombatLog.MarkReviewed(reviewReq.Data.Id, reviewReq.Data.Note);
                    }
                    // Return the refreshed list so the panel updates.
                    BuildMessageAndSend(socket, ServerMessageType.CombatLog, CombatLog.Query(null, null, null, 500));
                    return;
                case RequestType.GetPlayerHistory:
                    var historyReq = DeserializeRequest<GetPlayerHistoryRequest>(payload);
                    if (historyReq?.Data?.PlayerId != null)
                    {
                        var record = PlayerHistory.Get(historyReq.Data.PlayerId);
                        BuildMessageAndSend(socket, ServerMessageType.PlayerHistory, record);
                    }
                    return;
                case RequestType.SetPlayerNote:
                    var noteReq = DeserializeRequest<SetPlayerNoteRequest>(payload);
                    if (noteReq?.Data?.PlayerId != null)
                    {
                        PlayerHistory.SetNotes(noteReq.Data.PlayerId, noteReq.Data.Notes);
                        var updated = PlayerHistory.Get(noteReq.Data.PlayerId);
                        BuildMessageAndSend(socket, ServerMessageType.PlayerHistory, updated);
                    }
                    return;
                case RequestType.GetBalances:
                    var balancesReq = DeserializeRequest<GetBalancesRequest>(payload);
                    var balances = Economy.GetTopBalances(balancesReq?.Data?.Limit ?? 100);
                    BuildMessageAndSend(socket, ServerMessageType.Balances, balances);
                    return;
                case RequestType.SetPlayerBalance:
                    var balReq = DeserializeRequest<SetPlayerBalanceRequest>(payload);
                    if (balReq?.Data?.PlayerId != null)
                    {
                        Economy.SetBalance(balReq.Data.PlayerId, balReq.Data.Amount);
                    }
                    // Return the refreshed ranking so the panel updates.
                    BuildMessageAndSend(socket, ServerMessageType.Balances, Economy.GetTopBalances(100));
                    return;
                case RequestType.Unknown:
                    BuildMessageAndSend(socket, ServerMessageType.InvalidRequestType, "The request type was not provided or invalid");
                    return;
                default:
                    throw new ArgumentException("We should never get an invalid request type here");
            }
        }

        private BaseRequest<T>? DeserializeRequest<T>(string payload)
            => JsonConvert.DeserializeObject<BaseRequest<T>>(payload, SerializationSettings);

        private void BuildMessageAndSend<T>(IWebSocketConnection socket, ServerMessageType type, T data)
        {
            var message = BuildMessage(type, data);
            SendMessage(socket, message);
        }

        private ServerMessage<T> BuildMessage<T>(ServerMessageType type, T data) {
            return new ServerMessage<T>(type, data);
        }

        AuthorizedUser? Authenticate(LoginRequest? payload)
        {
            if (payload == null)
            {
                return null;
            }

            return TryToLogin(payload.Username, payload.Password);
        }

        AuthorizedUser? TryToLogin(string? username, string? password) =>
           Config.AuthorizedUsers.Where(au => au.Username == username && au.Password == password).FirstOrDefault();

        RequestType? GetRequestType(string message)
        {
            var baseRequest = JsonConvert.DeserializeObject<BaseRequest<dynamic>>(message, SerializationSettings);
            return baseRequest?.Type;
        }

        void SendMessage<T>(IWebSocketConnection socket, ServerMessage<T> response)
        {
            var serialized = JsonConvert.SerializeObject(response, SerializationSettings);
            socket.Send(serialized);
        }
    }
}

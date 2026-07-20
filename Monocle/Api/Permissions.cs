using System.Collections.Generic;

namespace Monocle.Api
{
    // Capability tiers, ordered by privilege. A user is allowed a request when their
    // tier is >= the request's required tier.
    internal enum Capability
    {
        // Read-only: see players, vehicles, buildings, map, server info, screenshots.
        Read = 0,
        // Moderation: kick, ban, broadcast/warn. Everything Read allows, plus these.
        Moderate = 1,
        // Administration: give items, spawn, teleport, heal, clear inventory, destroy, set time.
        Administer = 2,
    }

    internal static class Permissions
    {
        // The privilege tier granted to each configured role. This is the single place
        // that maps a role to what it can do; RBAC changes happen here, not in enum values.
        private static readonly Dictionary<AuthorizedUserType, Capability> RoleCapabilities = new()
        {
            { AuthorizedUserType.Observer, Capability.Read },
            { AuthorizedUserType.Moderator, Capability.Moderate },
            { AuthorizedUserType.Administrator, Capability.Administer },
        };

        // The minimum capability required to serve each request. Anything not listed here
        // defaults to Administer (fail-closed): a newly added privileged request is denied
        // to non-admins until it is deliberately classified.
        private static readonly Dictionary<RequestType, Capability> RequiredCapability = new()
        {
            // Read
            { RequestType.Players, Capability.Read },
            { RequestType.Structures, Capability.Read },
            { RequestType.Barricades, Capability.Read },
            { RequestType.Vehicles, Capability.Read },
            { RequestType.ServerInfo, Capability.Read },
            { RequestType.GameMap, Capability.Read },
            { RequestType.AllItems, Capability.Read },
            { RequestType.AllVehicles, Capability.Read },
            { RequestType.PlayerScreenshot, Capability.Read },

            // Moderate
            { RequestType.KickPlayer, Capability.Moderate },
            { RequestType.BanPlayer, Capability.Moderate },
            { RequestType.BroadcastMessage, Capability.Moderate },
            { RequestType.GetAuditLog, Capability.Moderate },
            { RequestType.GetCombatLog, Capability.Moderate },
            { RequestType.MarkCombatLogReviewed, Capability.Moderate },
            { RequestType.GetPlayerHistory, Capability.Read },
            { RequestType.SetPlayerNote, Capability.Moderate },
            { RequestType.GetBalances, Capability.Moderate },

            // Administer
            { RequestType.GivePlayerItem, Capability.Administer },
            { RequestType.SpawnVehicle, Capability.Administer },
            { RequestType.TeleportPlayer, Capability.Administer },
            { RequestType.HealPlayer, Capability.Administer },
            { RequestType.MaximizeSkills, Capability.Administer },
            { RequestType.ClearPlayerInventory, Capability.Administer },
            { RequestType.DestroyVehicle, Capability.Administer },
            { RequestType.DestroyItem, Capability.Administer },
            { RequestType.SetServerTime, Capability.Administer },
        };

        public static Capability CapabilityOf(AuthorizedUserType role)
            => RoleCapabilities.TryGetValue(role, out var cap) ? cap : Capability.Read;

        public static Capability RequiredFor(RequestType type)
            => RequiredCapability.TryGetValue(type, out var cap) ? cap : Capability.Administer;

        public static bool IsAllowed(AuthorizedUserType role, RequestType type)
            => CapabilityOf(role) >= RequiredFor(type);

        // Actions that change game state or invade a player's client, and so must be
        // written to the audit log. Pure reads (including viewing the audit log) are not
        // audited. Screenshot is included because it captures a player's screen.
        private static readonly HashSet<RequestType> Auditable = new()
        {
            RequestType.KickPlayer,
            RequestType.BanPlayer,
            RequestType.BroadcastMessage,
            RequestType.GivePlayerItem,
            RequestType.SpawnVehicle,
            RequestType.TeleportPlayer,
            RequestType.HealPlayer,
            RequestType.MaximizeSkills,
            RequestType.ClearPlayerInventory,
            RequestType.DestroyVehicle,
            RequestType.DestroyItem,
            RequestType.SetServerTime,
            RequestType.PlayerScreenshot,
            RequestType.SetPlayerBalance,
        };

        public static bool IsAuditable(RequestType type) => Auditable.Contains(type);
    }
}

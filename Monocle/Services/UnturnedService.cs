using Monocle.Api;
using Monocle.Models;
using SDG.Unturned;
using Steamworks;
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Text;
using System.Threading.Tasks;

namespace Monocle.Services
{
    internal class UnturnedService
    {
        private readonly static string MonocleVersion = Assembly.GetExecutingAssembly().GetName().Version.ToString();

        public List<PlayerModel> GetPlayers()
        {
            var playerModels = Provider.clients.ConvertAll(p => new PlayerModel(p));
            return playerModels;
        }

        public void ScreenshotPlayer(string playerId, Guid socketId, Action<string, Guid, byte[]> callback)
        {
            var client = Provider.clients.Find(p => p.playerID.steamID.ToString() == playerId);
            if (client != null)
            {
                // sendScreenshot must be called from Unity's main thread
                Rocket.Core.Utils.TaskDispatcher.QueueOnMainThread(() =>
                {
                    client.player.sendScreenshot(CSteamID.Nil, (player, jpg) =>
                    {
                        callback(playerId, socketId, jpg);
                    });
                });
            }
        }

        public byte[] GetGameMap()
        {
            var mapName = GetMapName();
            var gameRootPath = Directory.GetParent(Rocket.Core.Environment.PermissionFile).Parent.Parent.Parent;
            var imagePath = Path.Combine(gameRootPath.FullName, "Maps", mapName, "Map.png");
            return File.ReadAllBytes(imagePath);
        }

        private string GetMapName() => Provider.map;

        public ServerInfoModel GetServerInfo()
        {
            return new ServerInfoModel
            {
                MapName = GetMapName(),
                MaxPlayers = Provider.maxPlayers,
                ServerName = Provider.serverName,
                QueueSize = Provider.queueSize,
                CurrentPlayers = Provider.clients.Count,
                UnturnedVersion = Provider.APP_VERSION,
                MonocleVersion = MonocleVersion,
                PlayersInQueue = Provider.queuePosition,
                WorldSize = Level.size,
                BorderSize = Level.border,
                GameTime = GetServerTime(),
            };
        }

        public TimeModel GetServerTime()
        {
            // LightingManager.time is in minutes (0 to 1440 for a 24-hour cycle)
            // 0 = midnight, 360 = 6am, 720 = noon, 1080 = 6pm, 1440 = midnight again
            uint timeInMinutes = LightingManager.time;

            uint hours = timeInMinutes / 60;
            uint minutes = timeInMinutes % 60;

            return new TimeModel
            {
                Hours = hours,
                Minutes = minutes,
            };
        }

        public List<BarricadeModel> GetBarricades()
        {
            if (BarricadeManager.regions == null)
            {
                return new List<BarricadeModel>();
            }

            var barricades = BarricadeManager.regions.Cast<BarricadeRegion>()
                                                     .SelectMany(x => x.drops);

            var barricadeModels = barricades.Select(b => new BarricadeModel(b));
            return barricadeModels.ToList();
        }

        public List<StructureModel> GetStructures()
        {
            if (StructureManager.regions == null)
            {
                return new List<StructureModel>();
            }

            var structures = StructureManager.regions.Cast<StructureRegion>()
                                                     .SelectMany(x => x.drops);

            var structureModels = structures.Select(s => new StructureModel(s));
            return structureModels.ToList();

        }

        public List<VehicleModel> GetVehicles()
        {
            var vehicles = VehicleManager.vehicles;
            var vehicleModels = vehicles.Select(v =>
            {
                // Use vehicle.asset directly instead of searching for it
                var name = v.asset?.FriendlyName ?? v.asset?.vehicleName ?? $"Unknown Vehicle ({v.id})";
                return new VehicleModel(v, name);
            });
            return vehicleModels.ToList();
        }

        public List<ItemModel> FetchInventoryItems(Items[] inventory)
        {
            var playerInventory = new List<ItemModel>();
            foreach (var itemPack in inventory)
            {
                if (itemPack == null)
                {
                    continue;
                }

                foreach (var item in itemPack.items)
                {
                    playerInventory.Add(new ItemModel(item, Utils.FindItem(item.item.id)!));
                }
            }
            return playerInventory;
        }

        public List<ItemAssetInfo> GetAllItemAssets()
        {
            var items = new List<ItemAssetInfo>();
            var itemAssets = new List<Asset>();
            Assets.find(itemAssets);

            foreach (var asset in itemAssets)
            {
                if (asset is ItemAsset itemAsset)
                {
                    items.Add(new ItemAssetInfo
                    {
                        Id = itemAsset.id,
                        Name = itemAsset.itemName ?? "",
                        FriendlyName = itemAsset.FriendlyName ?? "",
                        Description = itemAsset.itemDescription ?? "",
                        Type = itemAsset.type.ToString(),
                        Rarity = itemAsset.rarity.ToString(),
                        Size_X = itemAsset.size_x,
                        Size_Y = itemAsset.size_y,
                        IconBase64 = null, // Icons will be handled by frontend fallback
                    });
                }
            }

            return items.OrderBy(i => i.Name).ToList();
        }

        public List<VehicleAssetInfo> GetAllVehicleAssets()
        {
            var vehicles = new List<VehicleAssetInfo>();
            var vehicleAssets = new List<Asset>();
            Assets.find(vehicleAssets);

            foreach (var asset in vehicleAssets)
            {
                if (asset is VehicleAsset vehicleAsset)
                {
                    vehicles.Add(new VehicleAssetInfo
                    {
                        Id = vehicleAsset.id,
                        Name = vehicleAsset.name ?? vehicleAsset.FriendlyName ?? "",
                        VehicleName = vehicleAsset.vehicleName ?? "",
                        Engine = vehicleAsset.engine.ToString(),
                        Rarity = vehicleAsset.rarity.ToString()
                    });
                }
            }

            return vehicles.OrderBy(v => v.VehicleName).ToList();
        }

        // NEW ADMIN FEATURES

        public void GivePlayerItem(string playerId, ushort itemId, byte amount)
        {
            Rocket.Core.Utils.TaskDispatcher.QueueOnMainThread(() =>
            {
                var client = Provider.clients.Find(p => p.playerID.steamID.ToString() == playerId);
                if (client == null) return;

                var asset = Assets.find(EAssetType.ITEM, itemId) as ItemAsset;
                if (asset == null) return;

                for (int i = 0; i < amount; i++)
                {
                    Item item = new Item(itemId, true);
                    client.player.inventory.forceAddItem(item, true);
                }
            });
        }

        public void SetServerTime(uint time)
        {
            Rocket.Core.Utils.TaskDispatcher.QueueOnMainThread(() =>
            {
                LightingManager.time = time;
            });
        }

        public void TeleportPlayer(string playerId, float? x, float? y, float? z, string? targetPlayerId)
        {
            Rocket.Core.Utils.TaskDispatcher.QueueOnMainThread(() =>
            {
                var client = Provider.clients.Find(p => p.playerID.steamID.ToString() == playerId);
                if (client == null) return;

                if (targetPlayerId != null)
                {
                    // Teleport to another player
                    var targetClient = Provider.clients.Find(p => p.playerID.steamID.ToString() == targetPlayerId);
                    if (targetClient != null)
                    {
                        client.player.teleportToLocation(targetClient.player.transform.position, targetClient.player.transform.rotation.eulerAngles.y);
                    }
                }
                else if (x.HasValue && y.HasValue && z.HasValue)
                {
                    // Teleport to coordinates
                    client.player.teleportToLocation(new UnityEngine.Vector3(x.Value, y.Value, z.Value), client.player.transform.rotation.eulerAngles.y);
                }
            });
        }

        public void BroadcastMessage(string message, string? targetPlayerId)
        {
            Rocket.Core.Utils.TaskDispatcher.QueueOnMainThread(() =>
            {
                if (targetPlayerId != null)
                {
                    // Send to specific player
                    var client = Provider.clients.Find(p => p.playerID.steamID.ToString() == targetPlayerId);
                    if (client != null)
                    {
                        ChatManager.serverSendMessage(message, UnityEngine.Color.yellow, toPlayer: client, mode: EChatMode.SAY, useRichTextFormatting: true);
                    }
                }
                else
                {
                    // Broadcast to all
                    ChatManager.serverSendMessage(message, UnityEngine.Color.yellow, mode: EChatMode.GLOBAL, useRichTextFormatting: true);
                }
            });
        }

        public void HealPlayer(string playerId, bool health, bool food, bool water, bool stamina)
        {
            Rocket.Core.Utils.TaskDispatcher.QueueOnMainThread(() =>
            {
                var client = Provider.clients.Find(p => p.playerID.steamID.ToString() == playerId);
                if (client == null) return;

                if (health)
                {
                    client.player.life.serverModifyHealth(100);
                }
                if (food)
                {
                    client.player.life.serverModifyFood(100);
                }
                if (water)
                {
                    client.player.life.serverModifyWater(100);
                }
                if (stamina)
                {
                    client.player.life.serverModifyStamina(100);
                }
            });
        }

        public void MaximizeSkills(string playerId)
        {
            Rocket.Core.Utils.TaskDispatcher.QueueOnMainThread(() =>
            {
                var client = Provider.clients.Find(p => p.playerID.steamID.ToString() == playerId);
                if (client == null) return;

                // Maximize all skills to max level (7)
                for (byte skillIndex = 0; skillIndex < client.player.skills.skills.Length; skillIndex++)
                {
                    var skillset = client.player.skills.skills[skillIndex];
                    if (skillset != null)
                    {
                        for (byte i = 0; i < skillset.Length; i++)
                        {
                            var skill = skillset[i];
                            if (skill != null && skill.level < skill.GetClampedMaxUnlockableLevel())
                            {
                                client.player.skills.ServerSetSkillLevel(skillIndex, i, skill.GetClampedMaxUnlockableLevel());
                            }
                        }
                    }
                }
            });
        }

        public void SpawnVehicle(string playerId, ushort vehicleId)
        {
            Rocket.Core.Utils.TaskDispatcher.QueueOnMainThread(() =>
            {
                var client = Provider.clients.Find(p => p.playerID.steamID.ToString() == playerId);
                if (client == null) return;

                var asset = Assets.find(EAssetType.VEHICLE, vehicleId) as VehicleAsset;
                if (asset == null) return;

                // Spawn vehicle at player's position with a slight offset to avoid collision
                var spawnPosition = client.player.transform.position + client.player.transform.forward * 5f;
                var spawnRotation = client.player.transform.rotation.eulerAngles.y;

                VehicleManager.spawnVehicleV2(vehicleId, spawnPosition, UnityEngine.Quaternion.Euler(0, spawnRotation, 0));
            });
        }

        public void KickPlayer(string playerId, string reason)
        {
            Rocket.Core.Utils.TaskDispatcher.QueueOnMainThread(() =>
            {
                var client = Provider.clients.Find(p => p.playerID.steamID.ToString() == playerId);
                if (client == null) return;

                Provider.kick(client.playerID.steamID, reason);
            });
        }

        public void BanPlayer(string playerId, string reason, uint duration)
        {
            Rocket.Core.Utils.TaskDispatcher.QueueOnMainThread(() =>
            {
                var client = Provider.clients.Find(p => p.playerID.steamID.ToString() == playerId);
                if (client == null) return;

                Provider.ban(client.playerID.steamID, reason, duration);
            });
        }

        public void DestroyVehicle(uint instanceId)
        {
            Rocket.Core.Utils.TaskDispatcher.QueueOnMainThread(() =>
            {
                var vehicle = VehicleManager.vehicles.Find(v => v.instanceID == instanceId);
                if (vehicle == null) return;

                VehicleManager.askVehicleDestroy(vehicle);
            });
        }

        public void DestroyBarricadeOrStructure(uint instanceId)
        {
            Rocket.Core.Utils.TaskDispatcher.QueueOnMainThread(() =>
            {
                // Try to find and destroy barricade
                if (BarricadeManager.regions != null)
                {
                    foreach (BarricadeRegion region in BarricadeManager.regions)
                    {
                        var barricade = region.drops.Find(b => b.instanceID == instanceId);
                        if (barricade != null)
                        {
                            BarricadeManager.damage(barricade.model, 65535, 1f, false, default(CSteamID), EDamageOrigin.Unknown);
                            return;
                        }
                    }
                }

                // Try to find and destroy structure
                if (StructureManager.regions != null)
                {
                    foreach (StructureRegion region in StructureManager.regions)
                    {
                        var structure = region.drops.Find(s => s.instanceID == instanceId);
                        if (structure != null)
                        {
                            StructureManager.damage(structure.model, UnityEngine.Vector3.zero, 65535, 1f, false, default(CSteamID), EDamageOrigin.Unknown);
                            return;
                        }
                    }
                }
            });
        }

        public void ClearPlayerInventory(string playerId)
        {
            Rocket.Core.Utils.TaskDispatcher.QueueOnMainThread(() =>
            {
                var client = Provider.clients.Find(p => p.playerID.steamID.ToString() == playerId);
                if (client == null) return;

                // Clear all inventory pages (0-6: hands, primary, secondary, clothing slots, area)
                // PlayerInventory.PAGES is typically 8
                for (byte page = 0; page < PlayerInventory.PAGES; page++)
                {
                    var count = client.player.inventory.getItemCount(page);
                    // Remove items from the end to avoid index shifting issues
                    for (byte index = 0; index < count; index++)
                    {
                        client.player.inventory.removeItem(page, 0);
                    }
                }
            });
        }
    }
}

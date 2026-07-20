using Newtonsoft.Json;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Monocle.Api
{
    internal enum RequestType
    {
        Unknown,
        Authenticate,
        Players,
        Structures,
        Barricades,
        Vehicles,
        ServerInfo,
        PlayerScreenshot,
        GameMap,
        KickPlayer,
        BanPlayer,
        DestroyVehicle,
        DestroyItem,
        GivePlayerItem,
        SetServerTime,
        TeleportPlayer,
        BroadcastMessage,
        HealPlayer,
        AllItems,
        MaximizeSkills,
        SpawnVehicle,
        ClearPlayerInventory,
        AllVehicles,
        GetAuditLog,
        GetCombatLog,
        MarkCombatLogReviewed,
        GetPlayerHistory,
        SetPlayerNote,
        GetBalances,
        SetPlayerBalance,
    }

    internal class LoginRequest
    {
        public string? Username { get; set; }
        public string? Password { get; set; }
    }

    internal class PlayerScreenshotRequest
    {
        public string? UserId { get; set; }
    }

    internal class GivePlayerItemRequest
    {
        public string? PlayerId { get; set; }
        public ushort ItemId { get; set; }
        public byte Amount { get; set; }
    }

    internal class SetServerTimeRequest
    {
        public uint Time { get; set; } // 0-1440 (minutes in 24h cycle)
    }

    internal class TeleportPlayerRequest
    {
        public string? PlayerId { get; set; }
        public float? X { get; set; }
        public float? Y { get; set; }
        public float? Z { get; set; }
        public string? TargetPlayerId { get; set; } // If teleporting to another player
    }

    internal class BroadcastMessageRequest
    {
        public string? Message { get; set; }
        public string? TargetPlayerId { get; set; } // null = broadcast to all
    }

    internal class HealPlayerRequest
    {
        public string? PlayerId { get; set; }
        public bool Health { get; set; }
        public bool Food { get; set; }
        public bool Water { get; set; }
        public bool Stamina { get; set; }
    }

    internal class MaximizeSkillsRequest
    {
        public string? PlayerId { get; set; }
    }

    internal class SpawnVehicleRequest
    {
        public string? PlayerId { get; set; }
        public ushort VehicleId { get; set; }
    }

    internal class KickPlayerRequest
    {
        public string? PlayerId { get; set; }
        public string? Reason { get; set; }
    }

    internal class BanPlayerRequest
    {
        public string? PlayerId { get; set; }
        public string? Reason { get; set; }
        public uint Duration { get; set; } // Duration in seconds, 0 = permanent
    }

    internal class DestroyVehicleRequest
    {
        public uint InstanceId { get; set; }
    }

    internal class DestroyItemRequest
    {
        public uint InstanceId { get; set; }
    }

    internal class ClearPlayerInventoryRequest
    {
        public string? PlayerId { get; set; }
    }

    internal class GetAuditLogRequest
    {
        public string? AdminUser { get; set; }     // filter by admin (optional)
        public string? TargetPlayer { get; set; }  // filter by target player (optional)
        public int Limit { get; set; } = 500;
    }

    internal class GetCombatLogRequest
    {
        public string? PlayerId { get; set; }       // filter by player (optional)
        public DateTime? From { get; set; }         // disconnect-time range (optional)
        public DateTime? To { get; set; }
        public int Limit { get; set; } = 500;
    }

    internal class MarkCombatLogReviewedRequest
    {
        public string? Id { get; set; }             // combat log event id
        public string? Note { get; set; }           // staff decision note
    }

    internal class GetPlayerHistoryRequest
    {
        public string? PlayerId { get; set; }
    }

    internal class SetPlayerNoteRequest
    {
        public string? PlayerId { get; set; }
        public string? Notes { get; set; }
    }

    internal class GetBalancesRequest
    {
        public int Limit { get; set; } = 100;
    }

    internal class SetPlayerBalanceRequest
    {
        public string? PlayerId { get; set; }   // SteamID
        public decimal Amount { get; set; }      // absolute new balance
    }

    internal class BaseRequest<T>
    {
        public RequestType? Type { get; set; }

        // We can't know the type data that an user sends until we cast it
        public T? Data { get; set; }
    }
}

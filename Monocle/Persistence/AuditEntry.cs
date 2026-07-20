using System;

namespace Monocle.Persistence
{
    // One record of a powerful/destructive admin action, for the audit trail.
    internal class AuditEntry
    {
        public DateTime Timestamp { get; set; }     // UTC
        public string AdminUser { get; set; }        // who performed it
        public string Action { get; set; }           // RequestType name, e.g. "BanPlayer"
        public string? TargetPlayer { get; set; }    // SteamID/id when the action targets a player
        public string? Params { get; set; }          // raw JSON of the request's data payload

        public AuditEntry() { AdminUser = ""; Action = ""; }

        public AuditEntry(string adminUser, string action, string? targetPlayer, string? @params)
        {
            Timestamp = DateTime.UtcNow;
            AdminUser = adminUser;
            Action = action;
            TargetPlayer = targetPlayer;
            Params = @params;
        }
    }
}

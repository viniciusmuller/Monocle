using Monocle.Persistence;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
using Rocket.Core.Logging;
using System;
using System.Collections.Generic;
using System.Linq;

namespace Monocle.Services
{
    // Records powerful admin actions to the persistent audit log and answers queries.
    internal class AuditLogService
    {
        private readonly AppendOnlyJsonStore<AuditEntry> _store;

        public AuditLogService(MonocleStorage storage)
        {
            _store = storage.AppendOnly<AuditEntry>("audit-log.jsonl");
        }

        // Record an action given the raw request payload. The data object is stored as-is
        // (params), and a best-effort target player is pulled from common id fields.
        public void Record(string adminUser, string action, string rawPayload)
        {
            try
            {
                string? paramsJson = null;
                string? targetPlayer = null;

                var root = JObject.Parse(rawPayload);
                var data = root["data"];
                if (data != null && data.Type != JTokenType.Null)
                {
                    paramsJson = data.ToString(Formatting.None);
                    targetPlayer =
                        (string?)data["playerId"] ??
                        (string?)data["targetPlayerId"] ??
                        (string?)data["userId"];
                }

                _store.Append(new AuditEntry(adminUser, action, targetPlayer, paramsJson));
            }
            catch (Exception ex)
            {
                // Auditing must never break the action itself; log and move on.
                Logger.Log($"Failed to write audit entry for {action} by {adminUser}: {ex.Message}");
            }
        }

        // Newest first, optionally filtered by admin and/or target player.
        public List<AuditEntry> Query(string? adminUser = null, string? targetPlayer = null, int limit = 500)
        {
            IEnumerable<AuditEntry> entries = _store.ReadAll();

            if (!string.IsNullOrEmpty(adminUser))
                entries = entries.Where(e => e.AdminUser == adminUser);
            if (!string.IsNullOrEmpty(targetPlayer))
                entries = entries.Where(e => e.TargetPlayer == targetPlayer);

            return entries.OrderByDescending(e => e.Timestamp).Take(limit).ToList();
        }
    }
}

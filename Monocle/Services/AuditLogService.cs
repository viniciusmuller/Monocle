using Monocle.Persistence;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
using Rocket.Core.Logging;
using System;
using System.Collections.Generic;

namespace Monocle.Services
{
    // Records powerful admin actions to the persistent audit log and answers queries.
    // Backend-agnostic: parsing lives here, storage is delegated to IAuditLogRepository
    // (MySQL or JSON, chosen by PersistenceFactory).
    internal class AuditLogService
    {
        private readonly IAuditLogRepository _repository;

        public AuditLogService(IAuditLogRepository repository)
        {
            _repository = repository;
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

                _repository.Append(new AuditEntry(adminUser, action, targetPlayer, paramsJson));
            }
            catch (Exception ex)
            {
                // Auditing must never break the action itself; log and move on.
                Logger.Log($"Failed to write audit entry for {action} by {adminUser}: {ex.Message}");
            }
        }

        // Newest first, optionally filtered by admin and/or target player.
        public List<AuditEntry> Query(string? adminUser = null, string? targetPlayer = null, int limit = 500)
            => _repository.Query(adminUser, targetPlayer, limit);
    }
}

using System.Collections.Generic;
using System.Linq;

namespace Monocle.Persistence.Json
{
    // JSON-file fallback for the audit log (used when the database is disabled/unreachable).
    internal class JsonAuditLogRepository : IAuditLogRepository
    {
        private readonly AppendOnlyJsonStore<AuditEntry> _store;

        public JsonAuditLogRepository(MonocleStorage storage)
        {
            _store = storage.AppendOnly<AuditEntry>("audit-log.jsonl");
        }

        public void Append(AuditEntry entry) => _store.Append(entry);

        public List<AuditEntry> Query(string? adminUser, string? targetPlayer, int limit)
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

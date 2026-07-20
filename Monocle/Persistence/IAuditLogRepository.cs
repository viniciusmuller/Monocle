using System.Collections.Generic;

namespace Monocle.Persistence
{
    internal interface IAuditLogRepository
    {
        void Append(AuditEntry entry);
        List<AuditEntry> Query(string? adminUser, string? targetPlayer, int limit);
    }
}

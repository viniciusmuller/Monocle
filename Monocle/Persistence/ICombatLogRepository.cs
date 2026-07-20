using System;
using System.Collections.Generic;

namespace Monocle.Persistence
{
    internal interface ICombatLogRepository
    {
        void Add(CombatLogEvent entry);

        // Newest first, optionally filtered by player and/or a disconnect-time range.
        List<CombatLogEvent> Query(string? playerId, DateTime? from, DateTime? to, int limit);

        // Mark a case reviewed and attach a staff decision note. Returns false if not found.
        bool MarkReviewed(string id, string? note);
    }
}

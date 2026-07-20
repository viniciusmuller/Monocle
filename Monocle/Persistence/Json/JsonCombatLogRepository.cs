using System;
using System.Collections.Generic;
using System.Linq;

namespace Monocle.Persistence.Json
{
    internal class JsonCombatLogRepository : ICombatLogRepository
    {
        private readonly AppendOnlyJsonStore<CombatLogEvent> _store;

        public JsonCombatLogRepository(MonocleStorage storage)
        {
            _store = storage.AppendOnly<CombatLogEvent>("combat-log.jsonl");
        }

        public void Add(CombatLogEvent entry) => _store.Append(entry);

        public List<CombatLogEvent> Query(string? playerId, DateTime? from, DateTime? to, int limit)
        {
            IEnumerable<CombatLogEvent> entries = _store.ReadAll();

            if (!string.IsNullOrEmpty(playerId))
                entries = entries.Where(e => e.PlayerId == playerId);
            if (from.HasValue)
                entries = entries.Where(e => e.DisconnectedAt >= from.Value);
            if (to.HasValue)
                entries = entries.Where(e => e.DisconnectedAt <= to.Value);

            return entries.OrderByDescending(e => e.DisconnectedAt).Take(limit).ToList();
        }

        public bool MarkReviewed(string id, string? note)
        {
            var all = _store.ReadAll();
            var found = false;
            foreach (var entry in all)
            {
                if (entry.Id == id)
                {
                    entry.Reviewed = true;
                    entry.StaffNote = note;
                    found = true;
                    break;
                }
            }
            if (found)
                _store.ReplaceAll(all);
            return found;
        }
    }
}

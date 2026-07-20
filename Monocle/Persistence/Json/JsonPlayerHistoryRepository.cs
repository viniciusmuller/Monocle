using System;
using System.Collections.Generic;
using System.Linq;

namespace Monocle.Persistence.Json
{
    internal class JsonPlayerHistoryRepository : IPlayerHistoryRepository
    {
        private const int MaxStoredConnections = 50;
        private readonly KeyedJsonStore<PlayerRecord> _store;

        public JsonPlayerHistoryRepository(MonocleStorage storage)
        {
            _store = storage.Keyed<PlayerRecord>("player-history.json");
        }

        public void RecordConnection(string playerId, string? name, DateTime at)
        {
            _store.Update(playerId, existing =>
            {
                var record = existing ?? new PlayerRecord { PlayerId = playerId, FirstSeen = at };
                record.Name = name ?? record.Name;
                record.FirstSeen ??= at;
                record.LastSeen = at;
                record.Connections++;
                record.RecentConnections.Insert(0, at);
                if (record.RecentConnections.Count > MaxStoredConnections)
                    record.RecentConnections = record.RecentConnections.Take(MaxStoredConnections).ToList();
                return record;
            });
        }

        public void RecordDisconnection(string playerId, long sessionSeconds, DateTime at)
        {
            _store.Update(playerId, existing =>
            {
                var record = existing ?? new PlayerRecord { PlayerId = playerId };
                record.TotalSeconds += Math.Max(0, sessionSeconds);
                record.LastSeen = at;
                return record;
            });
        }

        public void IncrementKick(string playerId)
            => _store.Update(playerId, existing =>
            {
                var record = existing ?? new PlayerRecord { PlayerId = playerId };
                record.KickCount++;
                return record;
            });

        public void IncrementWarn(string playerId)
            => _store.Update(playerId, existing =>
            {
                var record = existing ?? new PlayerRecord { PlayerId = playerId };
                record.WarnCount++;
                return record;
            });

        public void SetNotes(string playerId, string? notes)
            => _store.Update(playerId, existing =>
            {
                var record = existing ?? new PlayerRecord { PlayerId = playerId };
                record.Notes = notes;
                return record;
            });

        public PlayerRecord? Get(string playerId, int recentConnectionsLimit)
        {
            var record = _store.Get(playerId);
            if (record == null)
                return null;
            record.RecentConnections = record.RecentConnections.Take(recentConnectionsLimit).ToList();
            return record;
        }
    }
}

using Monocle.Persistence;
using Rocket.Core.Logging;
using System;
using System.Collections.Generic;

namespace Monocle.Services
{
    // Tracks per-player history: first/last seen, total online time, connection count,
    // kick/warn counts and free-form staff notes. Session length is measured in memory
    // (connect time per player) and committed to the repository on disconnect.
    internal class PlayerHistoryService
    {
        private const int RecentConnectionsLimit = 20;

        private readonly IPlayerHistoryRepository _repository;
        private readonly Dictionary<string, DateTime> _sessionStart = new();
        private readonly object _lock = new();

        public PlayerHistoryService(IPlayerHistoryRepository repository)
        {
            _repository = repository;
        }

        public void OnConnected(string playerId, string? name)
        {
            var now = DateTime.UtcNow;
            lock (_lock) { _sessionStart[playerId] = now; }
            Safe(() => _repository.RecordConnection(playerId, name, now), "record connection");
        }

        public void OnDisconnected(string playerId)
        {
            var now = DateTime.UtcNow;
            long seconds = 0;
            lock (_lock)
            {
                if (_sessionStart.TryGetValue(playerId, out var start))
                {
                    seconds = (long)(now - start).TotalSeconds;
                    _sessionStart.Remove(playerId);
                }
            }
            Safe(() => _repository.RecordDisconnection(playerId, seconds, now), "record disconnection");
        }

        public void RecordKick(string playerId) => Safe(() => _repository.IncrementKick(playerId), "increment kick");
        public void RecordWarn(string playerId) => Safe(() => _repository.IncrementWarn(playerId), "increment warn");
        public void SetNotes(string playerId, string? notes) => Safe(() => _repository.SetNotes(playerId, notes), "set notes");

        public PlayerRecord? Get(string playerId)
        {
            try
            {
                return _repository.Get(playerId, RecentConnectionsLimit);
            }
            catch (Exception ex)
            {
                Logger.LogError($"Player history read failed for {playerId}: {ex.Message}");
                return null;
            }
        }

        // History bookkeeping must never break gameplay; log and continue on failure.
        private static void Safe(Action action, string what)
        {
            try { action(); }
            catch (Exception ex) { Logger.LogError($"Player history: failed to {what}: {ex.Message}"); }
        }
    }
}

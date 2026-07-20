using Monocle.Persistence;
using Rocket.Core.Logging;
using System;
using System.Collections.Generic;

namespace Monocle.Services
{
    // Detects combat logging: a player disconnecting shortly after PvP damage. Because the
    // state lives in an external, persistent service, a combat log seconds before the 6am
    // restart stays visible after the server comes back — the reason the in-game
    // AntiCombatLog plugin was rejected.
    internal class CombatLogService
    {
        private struct PvpInteraction
        {
            public DateTime At;            // UTC of the most recent PvP damage
            public string? OpponentId;
            public string? OpponentName;
        }

        private readonly ICombatLogRepository _repository;
        private readonly int _windowSeconds;
        private readonly Dictionary<string, PvpInteraction> _recentPvp = new();
        private readonly object _lock = new();

        public CombatLogService(ICombatLogRepository repository, int windowSeconds)
        {
            _repository = repository;
            _windowSeconds = windowSeconds;
        }

        public bool Enabled => _windowSeconds > 0;

        // Called whenever a player deals PvP damage to another. Both parties are recorded,
        // since either could be the one who then disconnects.
        public void RegisterPvpDamage(string victimId, string? victimName, string attackerId, string? attackerName)
        {
            if (!Enabled)
                return;

            var now = DateTime.UtcNow;
            lock (_lock)
            {
                _recentPvp[victimId] = new PvpInteraction { At = now, OpponentId = attackerId, OpponentName = attackerName };
                _recentPvp[attackerId] = new PvpInteraction { At = now, OpponentId = victimId, OpponentName = victimName };
            }
        }

        // Called on disconnect. If the player had PvP damage within the window, persist and
        // return a combat-log event (for broadcasting / Discord); otherwise return null.
        public CombatLogEvent? HandleDisconnect(string playerId, string? playerName)
        {
            if (!Enabled)
                return null;

            PvpInteraction interaction;
            lock (_lock)
            {
                if (!_recentPvp.TryGetValue(playerId, out interaction))
                    return null;
                _recentPvp.Remove(playerId);
            }

            var now = DateTime.UtcNow;
            if ((now - interaction.At).TotalSeconds > _windowSeconds)
                return null;

            var entry = new CombatLogEvent
            {
                PlayerId = playerId,
                PlayerName = playerName,
                OpponentId = interaction.OpponentId,
                OpponentName = interaction.OpponentName,
                LastPvpDamageAt = interaction.At,
                DisconnectedAt = now,
            };

            try
            {
                _repository.Add(entry);
            }
            catch (Exception ex)
            {
                Logger.LogError($"Failed to persist combat log for {playerId}: {ex.Message}");
            }

            return entry;
        }

        public List<CombatLogEvent> Query(string? playerId, DateTime? from, DateTime? to, int limit)
            => _repository.Query(playerId, from, to, limit);

        public bool MarkReviewed(string id, string? note)
            => _repository.MarkReviewed(id, note);
    }
}

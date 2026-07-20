using Monocle.Api;
using Monocle.Models;
using System;
using System.Collections.Generic;
using System.Linq;

namespace Monocle.Services
{
    // Flags players carrying the raid combo (a detonator + explosive charges). Detection
    // runs off the players snapshot that the panel already polls, throttled so many
    // connected admins don't rescan repeatedly, and deduplicated per player by a cooldown.
    internal class RaidDetectionService
    {
        private readonly bool _enabled;
        private readonly int _cooldownSeconds;
        private readonly Dictionary<string, DateTime> _lastAlert = new();
        private readonly object _lock = new();
        private DateTime _lastScan = DateTime.MinValue;

        // Don't rescan more than once per second regardless of how many clients poll.
        private const double MinScanIntervalMs = 1000;

        public RaidDetectionService(bool enabled, int cooldownSeconds)
        {
            _enabled = enabled;
            _cooldownSeconds = cooldownSeconds;
        }

        public List<RaidAlertEvent> Scan(IReadOnlyList<PlayerModel> players)
        {
            var alerts = new List<RaidAlertEvent>();
            if (!_enabled)
                return alerts;

            var now = DateTime.UtcNow;
            lock (_lock)
            {
                if ((now - _lastScan).TotalMilliseconds < MinScanIntervalMs)
                    return alerts;
                _lastScan = now;

                foreach (var player in players)
                {
                    var raidItems = GetRaidItems(player);
                    if (raidItems == null)
                    {
                        // No longer carrying the combo: clear so a fresh pickup re-alerts.
                        _lastAlert.Remove(player.Id);
                        continue;
                    }

                    if (_lastAlert.TryGetValue(player.Id, out var last)
                        && (now - last).TotalSeconds < _cooldownSeconds)
                        continue;

                    _lastAlert[player.Id] = now;
                    alerts.Add(new RaidAlertEvent(player, raidItems));
                }
            }
            return alerts;
        }

        // The raid combo is at least one Detonator plus at least one Charge carried on-person.
        private static List<string>? GetRaidItems(PlayerModel player)
        {
            var hasDetonator = player.Items.Any(i => i.Type == ItemType.Detonator);
            var hasCharge = player.Items.Any(i => i.Type == ItemType.Charge);
            if (hasDetonator && hasCharge)
            {
                return player.Items
                    .Where(i => i.Type == ItemType.Detonator || i.Type == ItemType.Charge)
                    .Select(i => i.Name)
                    .Distinct()
                    .ToList();
            }
            return null;
        }
    }
}

using System;

namespace Monocle.Persistence
{
    // A suspected combat log: a player disconnected shortly after PvP damage.
    internal class CombatLogEvent
    {
        public string Id { get; set; }               // GUID, shared by both backends
        public string PlayerId { get; set; }         // who disconnected
        public string? PlayerName { get; set; }
        public string? OpponentId { get; set; }      // last PvP opponent, if known
        public string? OpponentName { get; set; }
        public DateTime LastPvpDamageAt { get; set; } // UTC
        public DateTime DisconnectedAt { get; set; }  // UTC
        public bool Reviewed { get; set; }
        public string? StaffNote { get; set; }

        public CombatLogEvent()
        {
            Id = Guid.NewGuid().ToString();
            PlayerId = "";
        }
    }
}

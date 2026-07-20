using System;
using System.Collections.Generic;

namespace Monocle.Persistence
{
    // Persistent per-player (SteamID) history shown in the player profile.
    internal class PlayerRecord
    {
        public string PlayerId { get; set; } = "";
        public string? Name { get; set; }
        public DateTime? FirstSeen { get; set; }        // UTC
        public DateTime? LastSeen { get; set; }         // UTC
        public long TotalSeconds { get; set; }          // cumulative online time
        public int Connections { get; set; }            // number of joins
        public int KickCount { get; set; }
        public int WarnCount { get; set; }
        public string? Notes { get; set; }              // free-form staff notes

        // Most recent connection timestamps (newest first), capped. Populated on read;
        // in the MySQL backend these come from monocle_player_connections.
        public List<DateTime> RecentConnections { get; set; } = new();
    }
}

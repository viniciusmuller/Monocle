using System;

namespace Monocle.Persistence
{
    internal interface IPlayerHistoryRepository
    {
        // Register a join: create-or-update the record and append a connection timestamp.
        void RecordConnection(string playerId, string? name, DateTime at);

        // Register a leave: add the session length to the total and update last-seen.
        void RecordDisconnection(string playerId, long sessionSeconds, DateTime at);

        void IncrementKick(string playerId);
        void IncrementWarn(string playerId);
        void SetNotes(string playerId, string? notes);

        // Full record including recent connections, or null if the player is unknown.
        PlayerRecord? Get(string playerId, int recentConnectionsLimit);
    }
}

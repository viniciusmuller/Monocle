using MySqlConnector;
using System;
using System.Collections.Generic;

namespace Monocle.Persistence.MySql
{
    internal class MySqlPlayerHistoryRepository : IPlayerHistoryRepository
    {
        private readonly Database _db;

        public MySqlPlayerHistoryRepository(Database db)
        {
            _db = db;
        }

        public void RecordConnection(string playerId, string? name, DateTime at)
        {
            using var connection = _db.Open();

            using (var upsert = new MySqlCommand(
                @"INSERT INTO monocle_player_history
                    (player_id, name, first_seen, last_seen, connections)
                  VALUES (@id, @name, @at, @at, 1)
                  ON DUPLICATE KEY UPDATE
                    name = VALUES(name),
                    last_seen = VALUES(last_seen),
                    connections = connections + 1,
                    first_seen = COALESCE(first_seen, VALUES(first_seen));", connection))
            {
                upsert.Parameters.AddWithValue("@id", playerId);
                upsert.Parameters.AddWithValue("@name", (object?)name ?? DBNull.Value);
                upsert.Parameters.AddWithValue("@at", at);
                upsert.ExecuteNonQuery();
            }

            using (var conn = new MySqlCommand(
                "INSERT INTO monocle_player_connections (player_id, connected_at) VALUES (@id, @at);", connection))
            {
                conn.Parameters.AddWithValue("@id", playerId);
                conn.Parameters.AddWithValue("@at", at);
                conn.ExecuteNonQuery();
            }
        }

        public void RecordDisconnection(string playerId, long sessionSeconds, DateTime at)
        {
            using var connection = _db.Open();
            using var cmd = new MySqlCommand(
                @"UPDATE monocle_player_history
                  SET total_seconds = total_seconds + @secs, last_seen = @at
                  WHERE player_id = @id;", connection);
            cmd.Parameters.AddWithValue("@secs", Math.Max(0, sessionSeconds));
            cmd.Parameters.AddWithValue("@at", at);
            cmd.Parameters.AddWithValue("@id", playerId);
            cmd.ExecuteNonQuery();
        }

        public void IncrementKick(string playerId) => Increment(playerId, "kick_count");
        public void IncrementWarn(string playerId) => Increment(playerId, "warn_count");

        private void Increment(string playerId, string column)
        {
            using var connection = _db.Open();
            // Ensure the row exists, then bump the counter.
            using (var ensure = new MySqlCommand(
                "INSERT IGNORE INTO monocle_player_history (player_id) VALUES (@id);", connection))
            {
                ensure.Parameters.AddWithValue("@id", playerId);
                ensure.ExecuteNonQuery();
            }
            using (var bump = new MySqlCommand(
                $"UPDATE monocle_player_history SET {column} = {column} + 1 WHERE player_id = @id;", connection))
            {
                bump.Parameters.AddWithValue("@id", playerId);
                bump.ExecuteNonQuery();
            }
        }

        public void SetNotes(string playerId, string? notes)
        {
            using var connection = _db.Open();
            using var cmd = new MySqlCommand(
                @"INSERT INTO monocle_player_history (player_id, notes) VALUES (@id, @notes)
                  ON DUPLICATE KEY UPDATE notes = VALUES(notes);", connection);
            cmd.Parameters.AddWithValue("@id", playerId);
            cmd.Parameters.AddWithValue("@notes", (object?)notes ?? DBNull.Value);
            cmd.ExecuteNonQuery();
        }

        public PlayerRecord? Get(string playerId, int recentConnectionsLimit)
        {
            using var connection = _db.Open();

            PlayerRecord? record = null;
            using (var cmd = new MySqlCommand(
                @"SELECT player_id, name, first_seen, last_seen, total_seconds,
                         connections, kick_count, warn_count, notes
                  FROM monocle_player_history WHERE player_id = @id;", connection))
            {
                cmd.Parameters.AddWithValue("@id", playerId);
                using var reader = cmd.ExecuteReader();
                if (reader.Read())
                {
                    record = new PlayerRecord
                    {
                        PlayerId = reader.GetString(0),
                        Name = reader.IsDBNull(1) ? null : reader.GetString(1),
                        FirstSeen = reader.IsDBNull(2) ? (DateTime?)null : reader.GetDateTime(2),
                        LastSeen = reader.IsDBNull(3) ? (DateTime?)null : reader.GetDateTime(3),
                        TotalSeconds = reader.GetInt64(4),
                        Connections = reader.GetInt32(5),
                        KickCount = reader.GetInt32(6),
                        WarnCount = reader.GetInt32(7),
                        Notes = reader.IsDBNull(8) ? null : reader.GetString(8),
                    };
                }
            }

            if (record == null)
                return null;

            using (var cmd = new MySqlCommand(
                @"SELECT connected_at FROM monocle_player_connections
                  WHERE player_id = @id ORDER BY connected_at DESC LIMIT @limit;", connection))
            {
                cmd.Parameters.AddWithValue("@id", playerId);
                cmd.Parameters.AddWithValue("@limit", recentConnectionsLimit);
                using var reader = cmd.ExecuteReader();
                while (reader.Read())
                    record.RecentConnections.Add(reader.GetDateTime(0));
            }

            return record;
        }
    }
}

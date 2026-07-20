using MySqlConnector;
using System;
using System.Collections.Generic;

namespace Monocle.Persistence.MySql
{
    internal class MySqlCombatLogRepository : ICombatLogRepository
    {
        private readonly Database _db;

        public MySqlCombatLogRepository(Database db)
        {
            _db = db;
        }

        public void Add(CombatLogEvent entry)
        {
            using var connection = _db.Open();
            using var cmd = new MySqlCommand(
                @"INSERT INTO monocle_combat_log
                    (id, player_id, player_name, opponent_id, opponent_name,
                     last_pvp_damage_at, disconnected_at, reviewed, staff_note)
                  VALUES
                    (@id, @pid, @pname, @oid, @oname, @lastdmg, @disc, @rev, @note);", connection);
            cmd.Parameters.AddWithValue("@id", entry.Id);
            cmd.Parameters.AddWithValue("@pid", entry.PlayerId);
            cmd.Parameters.AddWithValue("@pname", (object?)entry.PlayerName ?? DBNull.Value);
            cmd.Parameters.AddWithValue("@oid", (object?)entry.OpponentId ?? DBNull.Value);
            cmd.Parameters.AddWithValue("@oname", (object?)entry.OpponentName ?? DBNull.Value);
            cmd.Parameters.AddWithValue("@lastdmg", entry.LastPvpDamageAt);
            cmd.Parameters.AddWithValue("@disc", entry.DisconnectedAt);
            cmd.Parameters.AddWithValue("@rev", entry.Reviewed ? 1 : 0);
            cmd.Parameters.AddWithValue("@note", (object?)entry.StaffNote ?? DBNull.Value);
            cmd.ExecuteNonQuery();
        }

        public List<CombatLogEvent> Query(string? playerId, DateTime? from, DateTime? to, int limit)
        {
            var result = new List<CombatLogEvent>();

            using var connection = _db.Open();
            using var cmd = new MySqlCommand(
                @"SELECT id, player_id, player_name, opponent_id, opponent_name,
                         last_pvp_damage_at, disconnected_at, reviewed, staff_note
                  FROM monocle_combat_log
                  WHERE (@pid IS NULL OR player_id = @pid)
                    AND (@from IS NULL OR disconnected_at >= @from)
                    AND (@to IS NULL OR disconnected_at <= @to)
                  ORDER BY disconnected_at DESC
                  LIMIT @limit;", connection);
            cmd.Parameters.AddWithValue("@pid", string.IsNullOrEmpty(playerId) ? (object)DBNull.Value : playerId!);
            cmd.Parameters.AddWithValue("@from", (object?)from ?? DBNull.Value);
            cmd.Parameters.AddWithValue("@to", (object?)to ?? DBNull.Value);
            cmd.Parameters.AddWithValue("@limit", limit);

            using var reader = cmd.ExecuteReader();
            while (reader.Read())
            {
                result.Add(new CombatLogEvent
                {
                    Id = reader.GetString(0),
                    PlayerId = reader.GetString(1),
                    PlayerName = reader.IsDBNull(2) ? null : reader.GetString(2),
                    OpponentId = reader.IsDBNull(3) ? null : reader.GetString(3),
                    OpponentName = reader.IsDBNull(4) ? null : reader.GetString(4),
                    LastPvpDamageAt = reader.GetDateTime(5),
                    DisconnectedAt = reader.GetDateTime(6),
                    Reviewed = reader.GetInt32(7) != 0,
                    StaffNote = reader.IsDBNull(8) ? null : reader.GetString(8),
                });
            }
            return result;
        }

        public bool MarkReviewed(string id, string? note)
        {
            using var connection = _db.Open();
            using var cmd = new MySqlCommand(
                @"UPDATE monocle_combat_log SET reviewed = 1, staff_note = @note WHERE id = @id;", connection);
            cmd.Parameters.AddWithValue("@note", (object?)note ?? DBNull.Value);
            cmd.Parameters.AddWithValue("@id", id);
            return cmd.ExecuteNonQuery() > 0;
        }
    }
}

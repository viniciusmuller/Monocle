using MySqlConnector;
using System.Collections.Generic;

namespace Monocle.Persistence.MySql
{
    internal class MySqlAuditLogRepository : IAuditLogRepository
    {
        private readonly Database _db;

        public MySqlAuditLogRepository(Database db)
        {
            _db = db;
        }

        public void Append(AuditEntry entry)
        {
            using var connection = _db.Open();
            using var cmd = new MySqlCommand(
                @"INSERT INTO monocle_audit_log (timestamp, admin_user, action, target_player, params)
                  VALUES (@ts, @admin, @action, @target, @params);", connection);
            cmd.Parameters.AddWithValue("@ts", entry.Timestamp);
            cmd.Parameters.AddWithValue("@admin", entry.AdminUser);
            cmd.Parameters.AddWithValue("@action", entry.Action);
            cmd.Parameters.AddWithValue("@target", (object?)entry.TargetPlayer ?? System.DBNull.Value);
            cmd.Parameters.AddWithValue("@params", (object?)entry.Params ?? System.DBNull.Value);
            cmd.ExecuteNonQuery();
        }

        public List<AuditEntry> Query(string? adminUser, string? targetPlayer, int limit)
        {
            var result = new List<AuditEntry>();

            using var connection = _db.Open();
            using var cmd = new MySqlCommand(
                @"SELECT timestamp, admin_user, action, target_player, params
                  FROM monocle_audit_log
                  WHERE (@admin IS NULL OR admin_user = @admin)
                    AND (@target IS NULL OR target_player = @target)
                  ORDER BY timestamp DESC
                  LIMIT @limit;", connection);
            cmd.Parameters.AddWithValue("@admin", string.IsNullOrEmpty(adminUser) ? (object)System.DBNull.Value : adminUser!);
            cmd.Parameters.AddWithValue("@target", string.IsNullOrEmpty(targetPlayer) ? (object)System.DBNull.Value : targetPlayer!);
            cmd.Parameters.AddWithValue("@limit", limit);

            using var reader = cmd.ExecuteReader();
            while (reader.Read())
            {
                result.Add(new AuditEntry
                {
                    Timestamp = reader.GetDateTime(0),
                    AdminUser = reader.GetString(1),
                    Action = reader.GetString(2),
                    TargetPlayer = reader.IsDBNull(3) ? null : reader.GetString(3),
                    Params = reader.IsDBNull(4) ? null : reader.GetString(4),
                });
            }
            return result;
        }
    }
}

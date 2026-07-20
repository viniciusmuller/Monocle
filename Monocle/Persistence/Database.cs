using MySqlConnector;

namespace Monocle.Persistence
{
    // Thin wrapper over a MySQL/MariaDB connection string plus idempotent schema setup.
    // Opening a fresh connection per operation is fine here (MySqlConnector pools them)
    // and keeps things simple across the plugin's many threads.
    internal class Database
    {
        private readonly string _connectionString;

        public Database(string connectionString)
        {
            _connectionString = connectionString;
        }

        public MySqlConnection Open()
        {
            var connection = new MySqlConnection(_connectionString);
            connection.Open();
            return connection;
        }

        // Creates every Monocle table if missing. Called once at startup; throwing here
        // makes the factory fall back to JSON. This is the project's lightweight
        // "migration": additive, idempotent DDL.
        public void EnsureSchema()
        {
            using var connection = Open();

            Execute(connection, @"
                CREATE TABLE IF NOT EXISTS monocle_audit_log (
                    id            BIGINT AUTO_INCREMENT PRIMARY KEY,
                    timestamp     DATETIME NOT NULL,
                    admin_user    VARCHAR(64) NOT NULL,
                    action        VARCHAR(64) NOT NULL,
                    target_player VARCHAR(32) NULL,
                    params        TEXT NULL,
                    INDEX idx_audit_target (target_player),
                    INDEX idx_audit_time (timestamp)
                ) CHARACTER SET utf8mb4;");

            Execute(connection, @"
                CREATE TABLE IF NOT EXISTS monocle_combat_log (
                    id                 BIGINT AUTO_INCREMENT PRIMARY KEY,
                    player_id          VARCHAR(32) NOT NULL,
                    player_name        VARCHAR(64) NULL,
                    opponent_id        VARCHAR(32) NULL,
                    opponent_name      VARCHAR(64) NULL,
                    last_pvp_damage_at DATETIME NOT NULL,
                    disconnected_at    DATETIME NOT NULL,
                    reviewed           TINYINT(1) NOT NULL DEFAULT 0,
                    staff_note         TEXT NULL,
                    INDEX idx_combat_player (player_id),
                    INDEX idx_combat_time (disconnected_at)
                ) CHARACTER SET utf8mb4;");

            Execute(connection, @"
                CREATE TABLE IF NOT EXISTS monocle_player_history (
                    player_id      VARCHAR(32) PRIMARY KEY,
                    name           VARCHAR(64) NULL,
                    first_seen     DATETIME NULL,
                    last_seen      DATETIME NULL,
                    total_seconds  BIGINT NOT NULL DEFAULT 0,
                    connections    INT NOT NULL DEFAULT 0,
                    kick_count     INT NOT NULL DEFAULT 0,
                    warn_count     INT NOT NULL DEFAULT 0,
                    notes          TEXT NULL
                ) CHARACTER SET utf8mb4;");

            Execute(connection, @"
                CREATE TABLE IF NOT EXISTS monocle_player_connections (
                    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
                    player_id   VARCHAR(32) NOT NULL,
                    connected_at DATETIME NOT NULL,
                    INDEX idx_conn_player (player_id)
                ) CHARACTER SET utf8mb4;");
        }

        private static void Execute(MySqlConnection connection, string sql)
        {
            using var cmd = new MySqlCommand(sql, connection);
            cmd.ExecuteNonQuery();
        }
    }
}

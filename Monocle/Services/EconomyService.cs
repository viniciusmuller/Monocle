using Monocle.Config;
using MySqlConnector;
using Rocket.Core.Logging;
using System;
using System.Collections.Generic;
using System.Text.RegularExpressions;

namespace Monocle.Services
{
    internal class BalanceEntry
    {
        public string SteamId { get; set; } = "";
        public decimal Balance { get; set; }
        public string? Name { get; set; } // filled in by the frontend when the player is online
    }

    // Reads and edits the server's existing Uconomy MySQL table. Uconomy ships no admin
    // commands, so adjusting a balance normally means editing MySQL by hand; this exposes
    // it safely (parameterized values, validated identifiers) with an audit trail.
    internal class EconomyService
    {
        private static readonly Regex ValidIdentifier = new("^[A-Za-z0-9_]+$", RegexOptions.Compiled);

        private readonly UconomyConfiguration _config;
        private readonly string _connectionString;
        private readonly string _table;
        private readonly string _idCol;
        private readonly string _balanceCol;

        public bool Enabled => _config.Enabled;

        public EconomyService(UconomyConfiguration config)
        {
            _config = config;
            _connectionString = config.BuildConnectionString();

            // Table/column names come from config and are interpolated into SQL (identifiers
            // can't be parameterized), so validate them strictly to avoid injection.
            _table = SafeIdentifier(config.Table, "uconomy");
            _idCol = SafeIdentifier(config.SteamIdColumn, "steamId");
            _balanceCol = SafeIdentifier(config.BalanceColumn, "balance");
        }

        private static string SafeIdentifier(string value, string fallback)
            => !string.IsNullOrEmpty(value) && ValidIdentifier.IsMatch(value) ? value : fallback;

        public List<BalanceEntry> GetTopBalances(int limit)
        {
            var result = new List<BalanceEntry>();
            if (!Enabled) return result;

            using var connection = new MySqlConnection(_connectionString);
            connection.Open();
            using var cmd = new MySqlCommand(
                $"SELECT `{_idCol}`, `{_balanceCol}` FROM `{_table}` ORDER BY `{_balanceCol}` DESC LIMIT @limit;", connection);
            cmd.Parameters.AddWithValue("@limit", limit);

            using var reader = cmd.ExecuteReader();
            while (reader.Read())
            {
                result.Add(new BalanceEntry
                {
                    SteamId = reader.GetValue(0).ToString(),
                    Balance = reader.GetDecimal(1),
                });
            }
            return result;
        }

        public decimal? GetBalance(string steamId)
        {
            if (!Enabled) return null;

            using var connection = new MySqlConnection(_connectionString);
            connection.Open();
            using var cmd = new MySqlCommand(
                $"SELECT `{_balanceCol}` FROM `{_table}` WHERE `{_idCol}` = @id;", connection);
            cmd.Parameters.AddWithValue("@id", steamId);
            var value = cmd.ExecuteScalar();
            return value == null || value == DBNull.Value ? (decimal?)null : Convert.ToDecimal(value);
        }

        // Sets an absolute balance, creating the row if the player isn't in the table yet.
        // Returns the new balance, or null if disabled/failed.
        public decimal? SetBalance(string steamId, decimal amount)
        {
            if (!Enabled) return null;

            try
            {
                using var connection = new MySqlConnection(_connectionString);
                connection.Open();
                using var cmd = new MySqlCommand(
                    $@"INSERT INTO `{_table}` (`{_idCol}`, `{_balanceCol}`) VALUES (@id, @amount)
                       ON DUPLICATE KEY UPDATE `{_balanceCol}` = @amount;", connection);
                cmd.Parameters.AddWithValue("@id", steamId);
                cmd.Parameters.AddWithValue("@amount", amount);
                cmd.ExecuteNonQuery();
                return amount;
            }
            catch (Exception ex)
            {
                Logger.LogError($"Economy: failed to set balance for {steamId}: {ex.Message}");
                return null;
            }
        }
    }
}

using Monocle.Config;
using Monocle.Persistence.Json;
using Monocle.Persistence.MySql;
using Rocket.Core.Logging;
using System;

namespace Monocle.Persistence
{
    // Decides which persistence backend to use and builds the domain repositories.
    // If the database is enabled and its schema initializes, everything uses MySQL;
    // otherwise it falls back to JSON files so the plugin always works. Because the
    // MySQL path can't be validated at build time, this fallback is the safety net.
    internal class PersistenceFactory
    {
        private readonly bool _useDatabase;
        private readonly Database? _db;
        private readonly MonocleStorage _jsonStorage;

        public PersistenceFactory(MonocleConfiguration config)
        {
            _jsonStorage = new MonocleStorage(config.DataDirectory);

            if (config.Database != null && config.Database.Enabled)
            {
                try
                {
                    _db = new Database(config.Database.BuildConnectionString());
                    _db.EnsureSchema();
                    _useDatabase = true;
                    Logger.Log("Monocle: using MySQL/MariaDB persistence.");
                }
                catch (Exception ex)
                {
                    _useDatabase = false;
                    _db = null;
                    Logger.LogWarning($"Monocle: database init failed ({ex.Message}). Falling back to JSON files.");
                }
            }
            else
            {
                _useDatabase = false;
                Logger.Log("Monocle: database disabled; using JSON file persistence.");
            }
        }

        public IAuditLogRepository AuditLog()
            => _useDatabase ? new MySqlAuditLogRepository(_db!) : new JsonAuditLogRepository(_jsonStorage);

        public ICombatLogRepository CombatLog()
            => _useDatabase ? new MySqlCombatLogRepository(_db!) : new JsonCombatLogRepository(_jsonStorage);

        public IPlayerHistoryRepository PlayerHistory()
            => _useDatabase ? new MySqlPlayerHistoryRepository(_db!) : new JsonPlayerHistoryRepository(_jsonStorage);
    }
}

using Monocle.Api;
using Rocket.API;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Monocle.Config
{
    public class MonocleConfiguration : IRocketPluginConfiguration
    {
        public string BindAddress { get; set; } = null!;
        public int ListenPort { get; set; }
        public List<AuthorizedUser> AuthorizedUsers { get; set; } = null!;
        public int MaxFailedLoginAttempts { get; set; }

        // TLS: when enabled the server listens on wss:// and requires a PKCS#12 (.pfx)
        // certificate. Keep the .pfx and its password out of source control.
        public bool UseSsl { get; set; }
        public string? CertificatePath { get; set; }
        public string? CertificatePassword { get; set; }

        // Lock a client IP out of logging in after MaxFailedLoginAttempts failures,
        // for this many seconds. 0 disables the lockout (attempts are still counted/logged).
        public int LoginLockoutSeconds { get; set; }

        // Force re-authentication after a session has been open this long. 0 = never expire.
        public int SessionTimeoutMinutes { get; set; }

        // Directory where Monocle persists data when the database is disabled (JSON fallback).
        // Relative paths resolve from the Unturned server's working directory. If null/empty
        // it defaults to "Rocket/Plugins/Monocle/data".
        public string? DataDirectory { get; set; }

        // MySQL/MariaDB persistence. When Enabled and reachable, audit log / combat log /
        // player history are stored here; otherwise Monocle falls back to JSON files in
        // DataDirectory so the plugin always loads.
        public MonocleDatabaseConfiguration Database { get; set; } = null!;

        // A disconnect within this many seconds of taking/dealing PvP damage is flagged as a
        // suspected combat log. 0 disables detection.
        public int CombatLogWindowSeconds { get; set; }

        // Raid alert: warn staff when a player carries a detonator + explosive charges.
        public bool RaidDetectionEnabled { get; set; }
        // Don't re-alert for the same player again within this many seconds.
        public int RaidAlertCooldownSeconds { get; set; }

        // Discord webhook notifications. Empty URL disables all of them.
        public string? DiscordWebhookUrl { get; set; }
        public bool DiscordNotifyRaid { get; set; }
        public bool DiscordNotifyCombatLog { get; set; }
        public bool DiscordNotifyServerStatus { get; set; }
        public bool DiscordNotifyAdminActions { get; set; }

        // Economy panel: reads/edits the server's existing Uconomy MySQL table.
        public UconomyConfiguration Uconomy { get; set; } = null!;

        public void LoadDefaults()
        {
            var defaultAdmin = new AuthorizedUser()
            {
                Username = "admin",
                Password = "potato",
                Type = AuthorizedUserType.Administrator
            };

            ListenPort = 55554;
            BindAddress = "127.0.0.1";
            AuthorizedUsers = new List<AuthorizedUser>() { defaultAdmin };
            MaxFailedLoginAttempts = 5;

            UseSsl = false;
            CertificatePath = null;
            CertificatePassword = null;
            LoginLockoutSeconds = 300;
            SessionTimeoutMinutes = 720;
            DataDirectory = null;
            Database = new MonocleDatabaseConfiguration();
            CombatLogWindowSeconds = 15;
            RaidDetectionEnabled = true;
            RaidAlertCooldownSeconds = 60;
            DiscordWebhookUrl = null;
            DiscordNotifyRaid = true;
            DiscordNotifyCombatLog = true;
            DiscordNotifyServerStatus = true;
            DiscordNotifyAdminActions = false;
            Uconomy = new UconomyConfiguration();
        }
    }

    public class AuthorizedUser
    {
        public string? Username { get; set; }
        public string? Password { get; set; } // TODO: Maybe use password hash
        public AuthorizedUserType Type { get; set; }
    }

    public class MonocleDatabaseConfiguration
    {
        public bool Enabled { get; set; } = false;
        public string Host { get; set; } = "127.0.0.1";
        public uint Port { get; set; } = 3306;
        public string Database { get; set; } = "unturned";
        public string User { get; set; } = "";
        public string Password { get; set; } = "";

        public string BuildConnectionString()
        {
            var builder = new MySqlConnector.MySqlConnectionStringBuilder
            {
                Server = Host,
                Port = Port,
                Database = Database,
                UserID = User,
                Password = Password,
            };
            return builder.ConnectionString;
        }
    }

    // Points at the server's existing Uconomy database. Table/column names are
    // configurable because Uconomy setups vary. Defaults match the standard schema.
    public class UconomyConfiguration
    {
        public bool Enabled { get; set; } = false;
        public string Host { get; set; } = "127.0.0.1";
        public uint Port { get; set; } = 3306;
        public string Database { get; set; } = "unturned";
        public string User { get; set; } = "";
        public string Password { get; set; } = "";
        public string Table { get; set; } = "uconomy";
        public string SteamIdColumn { get; set; } = "steamId";
        public string BalanceColumn { get; set; } = "balance";

        public string BuildConnectionString()
        {
            var builder = new MySqlConnector.MySqlConnectionStringBuilder
            {
                Server = Host,
                Port = Port,
                Database = Database,
                UserID = User,
                Password = Password,
            };
            return builder.ConnectionString;
        }
    }
}

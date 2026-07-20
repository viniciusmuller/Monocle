using Monocle.Config;
using Monocle.Persistence;
using Newtonsoft.Json;
using Rocket.Core.Logging;
using System;
using System.Collections.Generic;
using System.Net;
using System.Text;
using System.Threading.Tasks;

namespace Monocle.Services
{
    // Posts formatted messages to a Discord webhook for important events. All sends are
    // fire-and-forget on a background thread and never throw into the caller, so a webhook
    // outage can't affect gameplay or moderation.
    internal class DiscordWebhookService
    {
        private readonly MonocleConfiguration _config;
        private bool Enabled => !string.IsNullOrEmpty(_config.DiscordWebhookUrl);

        public DiscordWebhookService(MonocleConfiguration config)
        {
            _config = config;
            // Discord requires TLS 1.2; ensure it's allowed on .NET Framework.
            ServicePointManager.SecurityProtocol |= SecurityProtocolType.Tls12;
        }

        public void NotifyServerStatus(bool up)
        {
            if (!Enabled || !_config.DiscordNotifyServerStatus)
                return;
            var text = up ? "🟢 **Servidor online** (Monocle carregado)" : "🔴 **Servidor offline** (Monocle descarregado)";
            Send(text);
        }

        public void NotifyRaid(RaidAlertEvent raid)
        {
            if (!Enabled || !_config.DiscordNotifyRaid)
                return;
            var items = string.Join(", ", raid.Items);
            var pos = $"({raid.Position.X:0}, {raid.Position.Y:0}, {raid.Position.Z:0})";
            Send($"🚨 **Possível raid** — {raid.PlayerName} (`{raid.PlayerId}`) carregando: {items}. Posição {pos}.");
        }

        public void NotifyCombatLog(CombatLogEvent combat)
        {
            if (!Enabled || !_config.DiscordNotifyCombatLog)
                return;
            var opponent = combat.OpponentName ?? combat.OpponentId ?? "desconhecido";
            Send($"⚠️ **Combat log suspeito** — {combat.PlayerName} (`{combat.PlayerId}`) desconectou após PvP contra {opponent}.");
        }

        public void NotifyAdminAction(string adminUser, string action, string? targetPlayer)
        {
            if (!Enabled || !_config.DiscordNotifyAdminActions)
                return;
            var target = string.IsNullOrEmpty(targetPlayer) ? "" : $" alvo `{targetPlayer}`";
            Send($"🛠️ **Ação admin** — {adminUser} executou `{action}`{target}.");
        }

        private void Send(string content)
        {
            var url = _config.DiscordWebhookUrl!;
            var payload = JsonConvert.SerializeObject(new Dictionary<string, object> { { "content", content } });

            // Don't block the caller (often the game thread). Errors are logged, never thrown.
            Task.Run(() =>
            {
                try
                {
                    var request = (HttpWebRequest)WebRequest.Create(url);
                    request.Method = "POST";
                    request.ContentType = "application/json";
                    var bytes = Encoding.UTF8.GetBytes(payload);
                    request.ContentLength = bytes.Length;
                    using (var stream = request.GetRequestStream())
                        stream.Write(bytes, 0, bytes.Length);
                    using var response = (HttpWebResponse)request.GetResponse();
                    // Discord returns 204 No Content on success; nothing to read.
                }
                catch (Exception ex)
                {
                    Logger.Log($"Discord webhook failed: {ex.Message}");
                }
            });
        }
    }
}

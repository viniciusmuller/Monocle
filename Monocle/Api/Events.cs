using Monocle.Models;
using Newtonsoft.Json;
using Newtonsoft.Json.Converters;
using Rocket.Unturned.Player;
using SDG.Unturned;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using UnityEngine;

namespace Monocle.Api
{
    abstract class Event { }

    class PlayerDeathEvent : Event
    {
        public PlayerModel? Killer;
        public PlayerModel Dead;
        public string Cause;
        public DateTimeOffset Time;

        public PlayerDeathEvent(PlayerModel dead, PlayerModel? killer, string cause)
        {
            Dead = dead;
            Killer = killer;
            Cause = cause;
            Time = DateTimeOffset.UtcNow;
        }
    }

    class PlayerMessageEvent : Event
    {
        public PlayerModel Author;
        public string Content;
        public string ColorHex;
        public DateTimeOffset Time;

        [JsonConverter(typeof(StringEnumConverter))]
        public ChatMode ChatMode;

        public PlayerMessageEvent(PlayerModel player, Color color, EChatMode chatMode, string message)
        {
            Author = player;
            Content = message;
            ChatMode = chatMode.ToMonocleChatMode();
            ColorHex = ColorUtility.ToHtmlStringRGB(color);
            Time = DateTimeOffset.UtcNow;
        }
    }

    class PlayerJoinOrLeaveEvent : Event
    {
        public PlayerModel Player;
        public DateTimeOffset Time;

        public PlayerJoinOrLeaveEvent(PlayerModel player)
        {
            Player = player;
            Time = DateTimeOffset.UtcNow;
        }
    }

    class RaidAlertEvent : Event
    {
        public string PlayerId;
        public string PlayerName;
        public Position Position;
        public List<string> Items;   // friendly names of the raid items being carried
        public DateTimeOffset Time;

        public RaidAlertEvent(PlayerModel player, List<string> items)
        {
            PlayerId = player.Id;
            PlayerName = player.Name;
            Position = player.Position;
            Items = items;
            Time = DateTimeOffset.UtcNow;
        }
    }
}

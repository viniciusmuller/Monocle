using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Monocle.Models
{
    internal class ServerInfoModel
    {
        public string ServerName { get; set; } = null!;
        public string MonocleVersion { get; set; } = null!;
        public string UnturnedVersion { get; set; } = null!;
        public string MapName { get; set; } = null!;
        public int MaxPlayers { get; set; }
        public int CurrentPlayers { get; set; }
        public int WorldSize { get; set; }
        public int BorderSize { get; set; }
        public int QueueSize { get; set; }
        public int PlayersInQueue { get; set; }
        public TimeModel GameTime { get; set; } = null!;
    }

    public class TimeModel
    {
        public uint Minutes;
        public uint Hours;
    }
}

using System;

namespace Monocle.Models
{
    internal class ItemAssetInfo
    {
        public ushort Id { get; set; }
        public string Name { get; set; } = null!;
        public string FriendlyName { get; set; } = null!;
        public string Description { get; set; } = null!;
        public string Type { get; set; } = null!;
        public string Rarity { get; set; } = null!;
        public byte Size_X { get; set; }
        public byte Size_Y { get; set; }
        public string? IconBase64 { get; set; } // Base64 encoded PNG icon from Unity texture
    }
}

using System;

namespace Monocle.Models
{
    internal class VehicleAssetInfo
    {
        public ushort Id { get; set; }
        public string Name { get; set; } = null!;
        public string VehicleName { get; set; } = null!;
        public string Engine { get; set; } = null!;
        public string Rarity { get; set; } = null!;
    }
}

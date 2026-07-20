using SDG.Unturned;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Monocle.Api
{
    // Values are pinned so that adding roles never remaps existing configuration files.
    // The numeric order is NOT privilege order (Moderator is added last but ranks below
    // Administrator); privilege is defined by Permissions.CapabilityOf, which authorization uses.
    public enum AuthorizedUserType
    {
        Observer = 0,
        Administrator = 1,
        Moderator = 2,
    }

    enum ChatMode
    {
        Global,
        Local,
        Group,
        Say,
        Welcome,
    }

    enum VehicleType
    {
        Car,
        Plane,
        Helicopter,
        Blimp,
        Boat,
        Train,
    }

    enum ItemType
    {
        Hat,
        Pants,
        Shirt,
        Mask,
        Backpack,
        Vest,
        Glasses,
        Gun,
        Sight,
        Tactical,
        Grip,
        Barrel,
        Magazine,
        Food,
        Water,
        Medical,
        Melee,
        Fuel,
        Tool,
        Barricade,
        Storage,
        Beacon,
        Farm,
        Trap,
        Structure,
        Supply,
        Throwable,
        Grower,
        Optic,
        Refill,
        Fisher,
        Cloud,
        Map,
        Key,
        Box,
        ArrestStart,
        ArrestEnd,
        Tank,
        Generator,
        Detonator,
        Charge,
        Library,
        Filter,
        Sentry,
        VehicleRepairTool,
        Tire,
        Compass,
        OilPump
    }

    enum ItemRarity
    {
        Common,
        Uncommon,
        Rare,
        Epic,
        Legendary,
        Mythical
    }

    enum FireMode
    {
        Unknown,
        Safety,
        SemiAuto,
        FullAuto,
        Burst,
    }

    enum SwitchState
    {
        Unknown,
        On,
        Off,
    }
}

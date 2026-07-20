# Building

## .NET Framework version
.NET 4.8

## Libraries
These can be found inside the game's folder, you just need to add them as
references into the Visual Studio Project.

- UnityEngine.CoreModule          - Unturned\Unturned_Data\Managed
- UnityEngine                     - Unturned\Unturned_Data\Managed
- Assembly-CSharp                 - Unturned\Unturned_Data\Managed
- com.rlabrecque.steamworks.net   - Unturned\Unturned_Data\Managed
- Rocket.API                      - Unturned\Extras\Rocket.Unturned
- Rocket.Core                     - Unturned\Extras\Rocket.Unturned
- Rocket.Unturned                 - Unturned\Extras\Rocket.Unturned
- SDG.NetTransport                - Unturned\Unturned_Data\Managed

# Running
- Build the project using Visual Studio (or `dotnet build`)
- Copy the generated `bin/Debug/net480/Monocle.dll` to the `Servers/YourServer/Rocket/Plugins` folder.
- Copy these from `bin/Debug/net480/` to `Servers/YourServer/Rocket/Libraries`:
  - `Fleck.dll`
  - `Newtonsoft.Json.dll`
  - `MySqlConnector.dll` (only if you enable the database backend)
  - any dependency DLLs emitted alongside them (e.g. `System.Buffers.dll`, `System.Memory.dll`,
    `System.Threading.Tasks.Extensions.dll`) — copy the whole set if a load-time
    `FileNotFoundException` about a dependency appears.


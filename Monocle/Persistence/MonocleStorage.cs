using System.IO;

namespace Monocle.Persistence
{
    // Owns the on-disk data directory and constructs the per-domain stores. Domain
    // repositories (audit log, combat log, player history) are built on top of these.
    internal class MonocleStorage
    {
        public string DataDirectory { get; }

        public MonocleStorage(string? configuredDirectory)
        {
            DataDirectory = string.IsNullOrEmpty(configuredDirectory)
                ? Path.Combine("Rocket", "Plugins", "Monocle", "data")
                : configuredDirectory!;

            Directory.CreateDirectory(DataDirectory);
        }

        // File under the data directory.
        public string PathFor(string fileName) => Path.Combine(DataDirectory, fileName);

        public AppendOnlyJsonStore<T> AppendOnly<T>(string fileName)
            => new(PathFor(fileName));

        public KeyedJsonStore<TValue> Keyed<TValue>(string fileName)
            => new(PathFor(fileName));
    }
}

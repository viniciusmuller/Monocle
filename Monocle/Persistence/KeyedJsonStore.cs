using Newtonsoft.Json;
using System.Collections.Generic;
using System.IO;

namespace Monocle.Persistence
{
    // A persisted dictionary (keyed records with read-modify-write), stored as a single
    // JSON document. Used for per-player records (history/notes) keyed by SteamID.
    // Thread-safe; loads/saves the whole document, which is fine for a small player base.
    internal class KeyedJsonStore<TValue>
    {
        private readonly string _filePath;
        private readonly object _lock = new();

        public KeyedJsonStore(string filePath)
        {
            _filePath = filePath;
            var dir = Path.GetDirectoryName(_filePath);
            if (!string.IsNullOrEmpty(dir))
                Directory.CreateDirectory(dir);
        }

        public Dictionary<string, TValue> ReadAll()
        {
            lock (_lock)
            {
                return ReadAllUnlocked();
            }
        }

        public TValue? Get(string key)
        {
            lock (_lock)
            {
                var all = ReadAllUnlocked();
                return all.TryGetValue(key, out var value) ? value : default;
            }
        }

        // Load the record for key, let the caller mutate/create it, and persist the result.
        // The whole operation holds the lock so concurrent updates don't clobber each other.
        public TValue Update(string key, System.Func<TValue?, TValue> mutator)
        {
            lock (_lock)
            {
                var all = ReadAllUnlocked();
                all.TryGetValue(key, out var existing);
                var updated = mutator(existing);
                all[key] = updated;
                SaveUnlocked(all);
                return updated;
            }
        }

        private Dictionary<string, TValue> ReadAllUnlocked()
        {
            if (!File.Exists(_filePath))
                return new Dictionary<string, TValue>();

            var json = File.ReadAllText(_filePath);
            if (string.IsNullOrWhiteSpace(json))
                return new Dictionary<string, TValue>();

            return JsonConvert.DeserializeObject<Dictionary<string, TValue>>(json)
                   ?? new Dictionary<string, TValue>();
        }

        private void SaveUnlocked(Dictionary<string, TValue> data)
        {
            var tmp = _filePath + ".tmp";
            File.WriteAllText(tmp, JsonConvert.SerializeObject(data, Formatting.Indented));
            if (File.Exists(_filePath))
                File.Delete(_filePath);
            File.Move(tmp, _filePath);
        }
    }
}

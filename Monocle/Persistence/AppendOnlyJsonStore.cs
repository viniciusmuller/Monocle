using Newtonsoft.Json;
using System;
using System.Collections.Generic;
using System.IO;

namespace Monocle.Persistence
{
    // A simple append-only log persisted as JSON Lines (one JSON object per line).
    // Survives plugin reloads and server restarts, which is the whole point for the
    // combat-log and audit features. Not a database: reads load the whole file, so this
    // is meant for modest volumes (moderation events on a small server), not high-rate data.
    //
    // Thread-safe: Fleck callbacks and Unturned game-thread events can write concurrently.
    internal class AppendOnlyJsonStore<T>
    {
        private readonly string _filePath;
        private readonly object _lock = new();

        public AppendOnlyJsonStore(string filePath)
        {
            _filePath = filePath;
            var dir = Path.GetDirectoryName(_filePath);
            if (!string.IsNullOrEmpty(dir))
                Directory.CreateDirectory(dir);
        }

        public void Append(T entry)
        {
            // Serialize without indentation so each record is exactly one line.
            var line = JsonConvert.SerializeObject(entry, Formatting.None);
            lock (_lock)
            {
                File.AppendAllText(_filePath, line + Environment.NewLine);
            }
        }

        public List<T> ReadAll()
        {
            lock (_lock)
            {
                var result = new List<T>();
                if (!File.Exists(_filePath))
                    return result;

                foreach (var line in File.ReadAllLines(_filePath))
                {
                    if (string.IsNullOrWhiteSpace(line))
                        continue;
                    try
                    {
                        var item = JsonConvert.DeserializeObject<T>(line);
                        if (item != null)
                            result.Add(item);
                    }
                    catch (JsonException)
                    {
                        // Skip a corrupt/partial line rather than failing the whole read.
                    }
                }
                return result;
            }
        }

        // Rewrites the whole file. Used when an entry is updated in place (e.g. marking a
        // combat-log case as reviewed). O(n) — fine at these volumes.
        public void ReplaceAll(IEnumerable<T> entries)
        {
            lock (_lock)
            {
                var tmp = _filePath + ".tmp";
                using (var writer = new StreamWriter(tmp, false))
                {
                    foreach (var entry in entries)
                        writer.WriteLine(JsonConvert.SerializeObject(entry, Formatting.None));
                }
                // Atomic-ish replace so a crash mid-write can't truncate the real file.
                if (File.Exists(_filePath))
                    File.Delete(_filePath);
                File.Move(tmp, _filePath);
            }
        }
    }
}

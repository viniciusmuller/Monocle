using System;
using System.Collections.Generic;

namespace Monocle.Services
{
    // Tracks failed login attempts per client IP and locks an IP out after too many
    // failures. In-memory only: a plugin reload clears the counters, which is acceptable
    // for a brute-force speed bump on a small admin panel.
    internal class LoginAttemptTracker
    {
        private class Entry
        {
            public int FailedCount;
            public DateTime? LockedUntil;
        }

        private readonly Dictionary<string, Entry> _entries = new();
        private readonly int _maxAttempts;
        private readonly int _lockoutSeconds;

        public LoginAttemptTracker(int maxAttempts, int lockoutSeconds)
        {
            _maxAttempts = maxAttempts;
            _lockoutSeconds = lockoutSeconds;
        }

        public bool IsLockedOut(string ip)
        {
            if (string.IsNullOrEmpty(ip) || !_entries.TryGetValue(ip, out var entry))
                return false;

            if (entry.LockedUntil == null)
                return false;

            if (DateTime.UtcNow < entry.LockedUntil.Value)
                return true;

            // Lockout window elapsed: reset so the client can try again.
            _entries.Remove(ip);
            return false;
        }

        public void RegisterFailure(string ip)
        {
            if (string.IsNullOrEmpty(ip))
                return;

            if (!_entries.TryGetValue(ip, out var entry))
            {
                entry = new Entry();
                _entries[ip] = entry;
            }

            entry.FailedCount++;
            if (_maxAttempts > 0 && entry.FailedCount >= _maxAttempts && _lockoutSeconds > 0)
            {
                entry.LockedUntil = DateTime.UtcNow.AddSeconds(_lockoutSeconds);
            }
        }

        public void RegisterSuccess(string ip)
        {
            if (!string.IsNullOrEmpty(ip))
                _entries.Remove(ip);
        }
    }
}

using Fleck;
using Monocle.Config;
using System;

namespace Monocle.Services
{
    // A single authenticated WebSocket connection. Replaces the old
    // (IWebSocketConnection, AuthorizedUser) tuple so we can also track when the
    // session started and enforce an expiry.
    internal class UserSession
    {
        public IWebSocketConnection Connection { get; }
        public AuthorizedUser User { get; }
        public DateTime LoginTime { get; }

        public UserSession(IWebSocketConnection connection, AuthorizedUser user)
        {
            Connection = connection;
            User = user;
            LoginTime = DateTime.UtcNow;
        }

        // A timeout of 0 (or less) means sessions never expire.
        public bool IsExpired(int timeoutMinutes)
            => timeoutMinutes > 0 && DateTime.UtcNow - LoginTime > TimeSpan.FromMinutes(timeoutMinutes);
    }
}

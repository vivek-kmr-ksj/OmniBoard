CREATE TABLE request_limits(key TEXT PRIMARY KEY, hits INTEGER NOT NULL, expires INTEGER NOT NULL);
CREATE INDEX request_limits_expiry ON request_limits(expires);
CREATE TABLE security_events(id INTEGER PRIMARY KEY, event TEXT NOT NULL, created INTEGER NOT NULL);
CREATE TABLE signup_challenges(nonce TEXT PRIMARY KEY, peer TEXT NOT NULL, expires INTEGER NOT NULL);
CREATE INDEX signup_challenges_expiry ON signup_challenges(expires);
PRAGMA user_version=6;

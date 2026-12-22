CREATE TABLE signup_codes (
 id TEXT PRIMARY KEY,
 email TEXT NOT NULL,
 name TEXT NOT NULL,
 password_hash TEXT NOT NULL,
 digest TEXT NOT NULL,
 created INTEGER NOT NULL,
 expires INTEGER NOT NULL,
 tries INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX signup_codes_email_created ON signup_codes(email,created);
CREATE TABLE login_notice_attempts (
 id TEXT PRIMARY KEY,
 user TEXT NOT NULL REFERENCES users ON DELETE CASCADE,
 created INTEGER NOT NULL
);
CREATE INDEX login_notice_user_created ON login_notice_attempts(user,created);
PRAGMA user_version=7;

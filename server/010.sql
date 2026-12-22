CREATE TABLE blocked_institutions(institution TEXT PRIMARY KEY REFERENCES institutions(id) ON DELETE CASCADE);
ALTER TABLE signup_codes ADD COLUMN phone TEXT;
ALTER TABLE signup_codes ADD COLUMN sms_digest TEXT;
ALTER TABLE users ADD COLUMN verified_phone TEXT;
CREATE UNIQUE INDEX verified_phone_unique ON users(verified_phone);
PRAGMA user_version=10;

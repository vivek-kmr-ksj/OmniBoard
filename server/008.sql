ALTER TABLE users ADD COLUMN account_status TEXT NOT NULL DEFAULT 'active'
 CHECK(account_status IN ('active','suspended','removed'));
PRAGMA user_version=8;

CREATE TABLE removed_accounts (
 id TEXT PRIMARY KEY,
 name TEXT NOT NULL,
 email TEXT NOT NULL,
 role TEXT NOT NULL,
 removed_at INTEGER NOT NULL
);
CREATE INDEX removed_accounts_email ON removed_accounts(email);

INSERT INTO removed_accounts(id,name,email,role,removed_at)
 SELECT id,name,email,role,COALESCE(
  (SELECT max(created) FROM admin_log WHERE subject=users.id AND action='remove'),
  unixepoch()*1000
 )
 FROM users WHERE account_status='removed';
-- Existing removals were reversible. Keep their stored workspace during the
-- upgrade while releasing the email address and keeping the account disabled.
UPDATE users SET email='removed-account:'||id WHERE account_status='removed';

CREATE INDEX users_status_name ON users(account_status,lower(name),id);
PRAGMA user_version=9;

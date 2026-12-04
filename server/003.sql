CREATE TABLE institutions(id TEXT PRIMARY KEY,name TEXT NOT NULL UNIQUE);
ALTER TABLE users ADD COLUMN institution_id TEXT REFERENCES institutions ON DELETE SET NULL;
CREATE INDEX users_institution ON users(institution_id);
CREATE TABLE admin_log(id INTEGER PRIMARY KEY,actor TEXT,action TEXT NOT NULL,subject TEXT,created INTEGER NOT NULL);
PRAGMA user_version=3;

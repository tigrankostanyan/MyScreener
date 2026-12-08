-- Least-privilege MySQL account for the API. Run ONCE as a DB administrator:
--   mysql -u root -p < scripts/create-app-db-user.sql
-- Replace <DB_NAME> and <STRONG_RANDOM_PASSWORD> (>= 32 chars, e.g. `openssl rand -base64 36`).
-- Then set DB_USERNAME=mgdrive_app / DB_PASSWORD in apps/server/.env and rotate the old root password.
CREATE USER IF NOT EXISTS 'mgdrive_app'@'127.0.0.1' IDENTIFIED BY '<STRONG_RANDOM_PASSWORD>';
CREATE USER IF NOT EXISTS 'mgdrive_app'@'localhost' IDENTIFIED BY '<STRONG_RANDOM_PASSWORD>';

-- Runtime + admin import/export (needs DROP/CREATE/ALTER for dump restore, LOCK for mysqldump).
-- No GRANT OPTION, FILE, SUPER, PROCESS, CREATE USER, or access to other schemas.
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, DROP, INDEX, REFERENCES,
      LOCK TABLES, CREATE ROUTINE, ALTER ROUTINE, EXECUTE, TRIGGER, SHOW VIEW, CREATE VIEW
  ON `<DB_NAME>`.* TO 'mgdrive_app'@'127.0.0.1';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, DROP, INDEX, REFERENCES,
      LOCK TABLES, CREATE ROUTINE, ALTER ROUTINE, EXECUTE, TRIGGER, SHOW VIEW, CREATE VIEW
  ON `<DB_NAME>`.* TO 'mgdrive_app'@'localhost';
FLUSH PRIVILEGES;

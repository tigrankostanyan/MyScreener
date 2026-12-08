-- Least-privilege MySQL application user for MyScreener.
-- Run as MySQL root once before starting the backend:
--   mysql -u root -p < apps/server/scripts/create-app-db-user.sql

CREATE DATABASE IF NOT EXISTS `myscreener`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'myscreener_app'@'localhost' IDENTIFIED BY 'CHANGE_ME_STRONG_PASSWORD';
CREATE USER IF NOT EXISTS 'myscreener_app'@'127.0.0.1' IDENTIFIED BY 'CHANGE_ME_STRONG_PASSWORD';

GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES
  ON `myscreener`.* TO 'myscreener_app'@'localhost';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES
  ON `myscreener`.* TO 'myscreener_app'@'127.0.0.1';

FLUSH PRIVILEGES;

-- Schema Beam, etapele 10 și 11
-- Rulează automat la prima pornire a containerului de MariaDB
-- (montat în /docker-entrypoint-initdb.d prin docker-compose.yml)
-- Tabela entității este "jocuri"; a doua tabelă este "platforme".

-- Fără această linie, diacriticele se pot salva greșit
SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS beam
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE beam;

DROP TABLE IF EXISTS jocuri;
DROP TABLE IF EXISTS platforme;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nume VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  parola_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE platforme (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nume VARCHAR(50) NOT NULL UNIQUE
);

-- gen: ENUM, aceleași valori ca în backend/src/validation.js și frontend/src/constants.js
CREATE TABLE jocuri (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  platforma_id INT UNSIGNED NULL,
  titlu VARCHAR(100) NOT NULL,
  instalat BOOLEAN NOT NULL DEFAULT FALSE,
  gen ENUM('actiune', 'rpg', 'strategie', 'indie') NOT NULL DEFAULT 'actiune',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_jocuri_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_jocuri_platforma
    FOREIGN KEY (platforma_id) REFERENCES platforme (id) ON DELETE SET NULL,
  INDEX idx_jocuri_user (user_id)
);

-- Date inițiale
INSERT INTO platforme (nume) VALUES ('PC'), ('PlayStation'), ('Xbox'), ('Nintendo Switch');

-- Utilizatori demo, parola pentru amândoi: parola123 (hash bcrypt, cost 10)
INSERT INTO users (id, nume, email, parola_hash) VALUES
  (1, 'Ana Demo', 'ana@beam.local',
   '$2b$10$HFA5AEE1YiIQ3gqqta6b9.yxY9arLAxWj9EVfMuje3PeDMuipcoEC'),
  (2, 'Bogdan Demo', 'bogdan@beam.local',
   '$2b$10$HFA5AEE1YiIQ3gqqta6b9.yxY9arLAxWj9EVfMuje3PeDMuipcoEC');

-- Jocuri diferite pentru fiecare utilizator, ca separarea datelor să se vadă
INSERT INTO jocuri (user_id, platforma_id, titlu, instalat, gen) VALUES
  (1, 1, 'The Witcher 3: Wild Hunt', TRUE, 'rpg'),
  (1, 1, 'Counter-Strike 2', FALSE, 'actiune'),
  (1, 4, 'Stardew Valley', TRUE, 'indie'),
  (2, 2, 'Elden Ring', FALSE, 'actiune'),
  (2, NULL, 'Baldur''s Gate 3', TRUE, 'rpg');

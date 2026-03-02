CREATE DATABASE FarmManagerDB;
GO
USE FarmManagerDB;
GO

-- Création de la table fields (champs)
CREATE TABLE fields (
    id INT IDENTITY(1,1) PRIMARY KEY,
    name NVARCHAR(100) NOT NULL,
    size_ha FLOAT NOT NULL,
    location NVARCHAR(255)
);
GO

-- Création de la table crops (cultures)
CREATE TABLE crops (
    id INT IDENTITY(1,1) PRIMARY KEY,
    field_id INT NOT NULL,
    crop_type NVARCHAR(100) NOT NULL,
    planting_date DATE NOT NULL,
    harvest_date DATE NOT NULL,
    expected_yield FLOAT NOT NULL,
    actual_yield FLOAT,
    FOREIGN KEY (field_id) REFERENCES fields(id) ON DELETE CASCADE
);
GO

CREATE TABLE users (
    id INT IDENTITY(1,1) PRIMARY KEY,
    username NVARCHAR(50) UNIQUE NOT NULL,
    email NVARCHAR(100) UNIQUE NOT NULL,
    password NVARCHAR(255) NOT NULL,
    role NVARCHAR(20) DEFAULT 'user',
    created_at DATETIME DEFAULT GETDATE()
);

INSERT INTO users (username, email, password, role, created_at)
VALUES ('admin', 'admin@example.com', '$2b$10$5fzjF.oM7.9YDGEeHTqXAumf6.PVYWe1mv0ru4Trk2cMmRLG2d4Ue', 'user', GETDATE());
SELECT * FROM users;
delete  FROM users WHERE username = 'admin';

-- Données de test pour fields
INSERT INTO fields (name, size_ha, location)
VALUES
('Champ Nord', 5.2, 'Zone A'),
('Parcelle Est', 3.8, 'Zone B'),
('Champ Sud', 7.5, 'Zone C');
GO

-- Données de test pour crops
INSERT INTO crops (field_id, crop_type, planting_date, harvest_date, expected_yield, actual_yield)
VALUES
(1, 'Blé', '2025-03-01', '2025-06-15', 4.2, 4.0),
(2, 'Maïs', '2025-04-10', '2025-07-20', 3.6, NULL),
(1, 'Tomate', '2025-05-01', '2025-08-10', 2.1, 2.5);
GO
select * from fields;
select * from crops

ALTER TABLE crops
ALTER COLUMN expected_yield DECIMAL(10,2);

ALTER TABLE fields
ALTER COLUMN size_ha DECIMAL(10,2);
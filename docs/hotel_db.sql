-- Base de données Hotel Booking (MySQL / MariaDB - XAMPP)
-- Import : phpMyAdmin > Importer > choisir ce fichier > Exécuter

CREATE DATABASE IF NOT EXISTS hotel_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE hotel_db;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS payment, reservation_extra, reservation, room, guest, extra, room_type, hotel;
SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE hotel (
  id BIGINT NOT NULL AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL,
  city VARCHAR(255) NOT NULL,
  address VARCHAR(255) NOT NULL,
  stars INT NOT NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB;

CREATE TABLE room_type (
  id BIGINT NOT NULL AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL UNIQUE,
  description VARCHAR(255),
  base_price DECIMAL(38,2) NOT NULL,
  capacity INT NOT NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB;

CREATE TABLE room (
  id BIGINT NOT NULL AUTO_INCREMENT,
  number VARCHAR(255) NOT NULL,
  floor INT NOT NULL,
  status ENUM('ACTIVE','MAINTENANCE'),
  hotel_id BIGINT NOT NULL,
  room_type_id BIGINT NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_room_hotel_number (hotel_id, number),
  CONSTRAINT fk_room_hotel FOREIGN KEY (hotel_id) REFERENCES hotel (id),
  CONSTRAINT fk_room_type FOREIGN KEY (room_type_id) REFERENCES room_type (id)
) ENGINE=InnoDB;

CREATE TABLE guest (
  id BIGINT NOT NULL AUTO_INCREMENT,
  first_name VARCHAR(255) NOT NULL,
  last_name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  phone VARCHAR(255),
  PRIMARY KEY (id)
) ENGINE=InnoDB;

CREATE TABLE extra (
  id BIGINT NOT NULL AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL UNIQUE,
  price DECIMAL(38,2) NOT NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB;

CREATE TABLE reservation (
  id BIGINT NOT NULL AUTO_INCREMENT,
  check_in DATE NOT NULL,
  check_out DATE NOT NULL,
  status ENUM('PENDING','CONFIRMED','CHECKED_IN','CHECKED_OUT','CANCELLED'),
  total_price DECIMAL(38,2),
  guest_id BIGINT NOT NULL,
  room_id BIGINT NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT fk_reservation_guest FOREIGN KEY (guest_id) REFERENCES guest (id),
  CONSTRAINT fk_reservation_room FOREIGN KEY (room_id) REFERENCES room (id)
) ENGINE=InnoDB;

CREATE TABLE reservation_extra (
  reservation_id BIGINT NOT NULL,
  extra_id BIGINT NOT NULL,
  PRIMARY KEY (reservation_id, extra_id),
  CONSTRAINT fk_re_reservation FOREIGN KEY (reservation_id) REFERENCES reservation (id),
  CONSTRAINT fk_re_extra FOREIGN KEY (extra_id) REFERENCES extra (id)
) ENGINE=InnoDB;

CREATE TABLE payment (
  id BIGINT NOT NULL AUTO_INCREMENT,
  amount DECIMAL(38,2) NOT NULL,
  method ENUM('CASH','CARD','TRANSFER') NOT NULL,
  payment_date DATETIME(6),
  reservation_id BIGINT NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT fk_payment_reservation FOREIGN KEY (reservation_id) REFERENCES reservation (id)
) ENGINE=InnoDB;

-- Données de départ (les mêmes que DataInitializer.java)
INSERT INTO hotel (id, name, city, address, stars) VALUES
 (1, 'Hotel Medina', 'Tunis', '12 Rue de la Kasbah', 4),
 (2, 'Sousse Beach', 'Sousse', 'Boulevard du 14 Janvier', 5);

INSERT INTO room_type (id, name, description, base_price, capacity) VALUES
 (1, 'Single', '1 bed, city view', 90.00, 1),
 (2, 'Double', 'Queen bed', 140.00, 2),
 (3, 'Suite', 'Living room + sea view', 260.00, 4);

INSERT INTO room (id, number, floor, status, hotel_id, room_type_id) VALUES
 (1, '101', 1, 'ACTIVE', 1, 1),
 (2, '102', 1, 'ACTIVE', 1, 2),
 (3, '201', 2, 'ACTIVE', 1, 3),
 (4, '101', 1, 'ACTIVE', 2, 2),
 (5, '301', 3, 'MAINTENANCE', 2, 3);

INSERT INTO guest (id, first_name, last_name, email, phone) VALUES
 (1, 'Sami', 'Ben Ali', 'sami.benali@example.com', '+21620111222'),
 (2, 'Leila', 'Trabelsi', 'leila.trabelsi@example.com', '+21650333444');

INSERT INTO extra (id, name, price) VALUES
 (1, 'Breakfast', 15.00),
 (2, 'Airport transfer', 35.00),
 (3, 'Spa access', 50.00);

-- MariaDB / MySQL schema for CellSim Desk
-- Table: RESPONDER & SMS_LOGS

CREATE DATABASE IF NOT EXISTS cellsim_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE cellsim_db;

CREATE TABLE IF NOT EXISTS RESPONDER (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  label VARCHAR(100) NULL,
  imsi VARCHAR(15) NOT NULL,
  msisdn VARCHAR(15) NOT NULL,
  subscriber_state VARCHAR(64) NOT NULL DEFAULT 'assumedIdle',
  ps_subscriber_state VARCHAR(64) NOT NULL DEFAULT 'attachedReachableForPaging',
  eps_subscriber_state VARCHAR(64) NOT NULL DEFAULT 'ecmConnected',
  `5g_subscriber_state` VARCHAR(64) NOT NULL DEFAULT '5GMM-REGISTERED',
  rat ENUM('2G', '3G', '4G', '5G') NOT NULL DEFAULT '4G',
  age_of_location INT UNSIGNED NOT NULL DEFAULT 0,
  ps_aol INT UNSIGNED NOT NULL DEFAULT 0,
  eps_aol INT UNSIGNED NOT NULL DEFAULT 0,
  mcc VARCHAR(3) NOT NULL,
  mnc VARCHAR(3) NOT NULL,
  lac INT UNSIGNED NOT NULL DEFAULT 0,
  ci INT UNSIGNED NOT NULL DEFAULT 0,
  gnbid VARCHAR(16) NOT NULL DEFAULT '',
  tai VARCHAR(32) NOT NULL DEFAULT '',
  lai VARCHAR(32) NOT NULL DEFAULT '',
  gnb_length TINYINT UNSIGNED NOT NULL DEFAULT 24,
  longitude DECIMAL(10, 6) NOT NULL DEFAULT 0.000000,
  latitude DECIMAL(9, 6) NOT NULL DEFAULT 0.000000,
  type_of_shape VARCHAR(64) NOT NULL DEFAULT 'Ellipsoid Point with Uncertainty Circle',
  uncertainty_code TINYINT UNSIGNED NOT NULL DEFAULT 15,
  power_on TINYINT(1) NOT NULL DEFAULT 1,
  airplane_mode TINYINT(1) NOT NULL DEFAULT 0,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_responder_imsi (imsi),
  KEY idx_responder_msisdn (msisdn),
  KEY idx_responder_rat (rat)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS SMS_LOGS (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  responder_id INT UNSIGNED NOT NULL,
  sender_msisdn VARCHAR(15) NOT NULL,
  recipient_msisdn VARCHAR(15) NOT NULL,
  body TEXT NOT NULL,
  rat_used ENUM('2G', '3G', '4G', '5G') NOT NULL,
  status ENUM('delivered', 'queued', 'failed') NOT NULL DEFAULT 'delivered',
  sent_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_sms_responder (responder_id),
  CONSTRAINT fk_sms_responder FOREIGN KEY (responder_id)
    REFERENCES RESPONDER (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO RESPONDER (
  label, imsi, msisdn,
  subscriber_state, ps_subscriber_state, eps_subscriber_state, `5g_subscriber_state`,
  rat, age_of_location, ps_aol, eps_aol,
  mcc, mnc, lac, ci, gnbid, tai, lai, gnb_length,
  longitude, latitude, type_of_shape, uncertainty_code,
  power_on, airplane_mode
) VALUES
  ('Jakarta Central · Lab 01', '510100123456701', '628119001001',
   'assumedIdle', 'attachedReachableForPaging', 'ecmConnected', '5GMM-REGISTERED',
   '5G', 2, 1, 1,
   '510', '10', 1204, 45210, '0042A8', '510-10-0102', '510-10-1204', 24,
   106.827153, -6.175110, 'Ellipsoid Point with Uncertainty Circle', 12, 1, 0),
  ('Surabaya Harbor · Lab 02', '510010987654302', '628159002002',
   'assumedIdle', 'pdpContextActive', 'ecmConnected', '5GMM-DEREGISTERED',
   '4G', 6, 4, 2,
   '510', '01', 2140, 88104, '001F30', '510-01-0214', '510-01-2140', 22,
   112.752088, -7.257472, 'Ellipsoid Point with Uncertainty Ellipse', 22, 1, 0),
  ('Bandung North · Lab 03', '510110445566703', '628179003003',
   'camelBusy', 'attachedReachableForPaging', 'emmDeregistered', '5GMM-DEREGISTERED',
   '3G', 14, 9, 48,
   '510', '11', 3012, 19402, '000000', '510-11-0000', '510-11-3012', 24,
   107.619123, -6.917464, 'Ellipsoid Point', 30, 1, 0),
  ('Denpasar Field · Lab 04', '510890778899104', '628969004004',
   'assumedIdle', 'detached', 'emmDeregistered', '5GMM-DEREGISTERED',
   '2G', 28, 120, 180,
   '510', '89', 4105, 6214, '000000', '510-89-0000', '510-89-4105', 22,
   115.212629, -8.670458, 'Ellipsoid Point with Uncertainty Circle', 45, 1, 0),
  ('Medan Hub · Lab 05', '510100554433205', '628129005005',
   'netDetNotReachable', 'detached', 'emmDeregistered', '5GMM-DEREGISTERED',
   '4G', 95, 95, 95,
   '510', '10', 5201, 31022, '002B11', '510-10-0520', '510-10-5201', 26,
   98.672223, 3.595196, 'Polygon', 18, 0, 0),
  ('Singapore Roam · Lab 06', '525010112233406', '6598765432',
   'assumedIdle', 'connected', 'ecmConnected', 'CM-CONNECTED',
   '5G', 1, 1, 1,
   '525', '01', 804, 71209, '009C40', '525-01-0080', '525-01-0804', 28,
   103.819836, 1.352083, 'Ellipsoid Arc', 8, 1, 0);

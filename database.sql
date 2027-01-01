CREATE DATABASE IF NOT EXISTS `thegymbros`;

USE `thegymbros`;

CREATE TABLE IF NOT EXISTS `users` (
  `id` VARCHAR(64) NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `username` VARCHAR(60) NOT NULL,
  `email` VARCHAR(120) NOT NULL,
  `password` VARCHAR(255) NOT NULL,
  `role` ENUM('client', 'trainer') NOT NULL DEFAULT 'client',
  `goal` VARCHAR(32) NOT NULL DEFAULT 'fat-loss',
  `experience_level` VARCHAR(32) DEFAULT NULL,
  `age` INT DEFAULT NULL,
  `weight` DECIMAL(5, 2) DEFAULT NULL,
  `bio` TEXT,
  `avatar_url` VARCHAR(255) DEFAULT '',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_users_username` (`username`),
  UNIQUE KEY `uniq_users_email` (`email`)
);

CREATE TABLE IF NOT EXISTS `plans` (
  `id` VARCHAR(64) NOT NULL,
  `category` VARCHAR(32) NOT NULL DEFAULT 'Workout',
  `target_client_id` VARCHAR(64) NOT NULL,
  `target_client_name` VARCHAR(120) NOT NULL,
  `title` VARCHAR(200) NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
);

CREATE TABLE IF NOT EXISTS `plan_exercises` (
  `id` VARCHAR(80) NOT NULL,
  `plan_id` VARCHAR(64) NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `completed` TINYINT(1) NOT NULL DEFAULT 0,
  `sort_order` INT NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_exercises_plan` (`plan_id`),
  CONSTRAINT `fk_exercises_plan`
    FOREIGN KEY (`plan_id`) REFERENCES `plans` (`id`)
    ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS `comments` (
  `id` VARCHAR(80) NOT NULL,
  `target_type` ENUM('plan', 'post') NOT NULL,
  `target_id` VARCHAR(64) NOT NULL,
  `author_id` VARCHAR(64) NOT NULL,
  `author_name` VARCHAR(120) DEFAULT '',
  `author_role` VARCHAR(32) DEFAULT 'client',
  `text` TEXT NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_comments_target` (`target_type`, `target_id`)
);

INSERT IGNORE INTO `users`
  (`id`, `name`, `username`, `email`, `password`, `role`, `goal`, `experience_level`, `age`, `weight`, `bio`, `avatar_url`)
VALUES
  ('trainer-amjad', 'Aliff Amjad bin Jefri', '@amjad', 'amjad@thegymbros.com', '$2y$10$ueWDI3Te8voCIvt2TvDqA.sly9YQsUAFqPC2nPWZ.KorjKkwCN/K2', 'trainer', 'muscle', NULL, NULL, NULL, 'Personal Trainer & Fitness Consultant based in Sentul.', 'images/trainer-alex.jpg'),
  ('client-jordan', 'Jordan Lee', '@jordanlee', 'jordan@example.com', '$2y$10$2UYT8LkpNZ/C.rZsw9RPreKQ1CBhqHb3Szmu3jplsj8nJ/WMuwmkC', 'client', 'muscle', 'intermediate', 25, 74.00, 'Working on squat depth, bench press consistency, and progressive overload.', 'images/trainee-jordan.jpg'),
  ('client-sara', 'Sara Chen', '@sarachen', 'sara@example.com', '$2y$10$2UYT8LkpNZ/C.rZsw9RPreKQ1CBhqHb3Szmu3jplsj8nJ/WMuwmkC', 'client', 'fat-loss', 'beginner', 23, 58.00, 'Dialing in a steady calorie deficit, 130g daily protein target, and 9,000 steps.', 'images/trainee-sara.jpg'),
  ('client-leo', 'Leo Vance', '@leovance', 'leo@example.com', '$2y$10$2UYT8LkpNZ/C.rZsw9RPreKQ1CBhqHb3Szmu3jplsj8nJ/WMuwmkC', 'client', 'endurance', 'advanced', 28, 71.00, 'Building Zone 2 mileage for a 10K alongside lower-body strength work.', 'images/trainee-leo.jpg');

INSERT IGNORE INTO `plans`
  (`id`, `category`, `target_client_id`, `target_client_name`, `title`)
VALUES
  ('plan-seed-1', 'Workout', 'client-jordan', 'Jordan Lee', 'Lower Body Strength & Squat Progression'),
  ('plan-seed-2', 'Diet', 'client-sara', 'Sara Chen', 'High-Protein Lunch & Step Target Plan');

INSERT IGNORE INTO `plan_exercises`
  (`id`, `plan_id`, `name`, `completed`, `sort_order`)
VALUES
  ('plan-seed-1-ex-1', 'plan-seed-1', 'Warm up with 2 light squat sets', 0, 1),
  ('plan-seed-1-ex-2', 'plan-seed-1', 'Barbell Back Squat — 4 × 8 reps', 0, 2),
  ('plan-seed-1-ex-3', 'plan-seed-1', 'Romanian Deadlift — 3 × 10 reps', 0, 3),
  ('plan-seed-1-ex-4', 'plan-seed-1', 'Walking Lunges — 3 × 12 per leg', 0, 4),
  ('plan-seed-2-ex-1', 'plan-seed-2', '35g+ protein per main meal', 0, 1),
  ('plan-seed-2-ex-2', 'plan-seed-2', 'Afternoon fruit or Greek yogurt snack', 0, 2),
  ('plan-seed-2-ex-3', 'plan-seed-2', '20-minute evening walk (9,000 daily steps)', 0, 3);

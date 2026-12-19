CREATE TABLE `player_progress` (
  `player_id` text PRIMARY KEY NOT NULL,
  `revision` integer NOT NULL,
  `progress` text NOT NULL,
  `updated_at` integer NOT NULL
);

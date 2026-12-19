CREATE TABLE `pages_sessions` (
  `credential_hash` text PRIMARY KEY NOT NULL,
  `player_id` text NOT NULL,
  `challenge` text,
  `expires_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `pages_expiry` ON `pages_sessions` (`expires_at`);

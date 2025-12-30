CREATE TABLE `comments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`post_id` int NOT NULL,
	`content` text NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `comments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `likes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`post_id` int NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `likes_id` PRIMARY KEY(`id`),
	CONSTRAINT `unique_user_post_like` UNIQUE(`user_id`,`post_id`)
);
--> statement-breakpoint
CREATE TABLE `nearby_matches` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`nearby_user_id` int NOT NULL,
	`distance_range` varchar(20) NOT NULL,
	`geohash_intersection` varchar(6),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`expires_at` timestamp NOT NULL,
	CONSTRAINT `nearby_matches_id` PRIMARY KEY(`id`),
	CONSTRAINT `unique_user_nearby` UNIQUE(`user_id`,`nearby_user_id`)
);
--> statement-breakpoint
CREATE TABLE `posts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`content` text NOT NULL,
	`media_urls` text,
	`location_visibility` enum('hidden','area_only','distance') DEFAULT 'hidden',
	`geohash` varchar(7),
	`area_name` varchar(255),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`likes_count` int NOT NULL DEFAULT 0,
	`comments_count` int NOT NULL DEFAULT 0,
	CONSTRAINT `posts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `user_locations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`encrypted_latitude` text NOT NULL,
	`encrypted_longitude` text NOT NULL,
	`accuracy` float,
	`geohash_6` varchar(6) NOT NULL,
	`geohash_7` varchar(7) NOT NULL,
	`area_name` varchar(255),
	`updated_at` timestamp NOT NULL DEFAULT (now()),
	`expires_at` timestamp NOT NULL,
	CONSTRAINT `user_locations_id` PRIMARY KEY(`id`),
	CONSTRAINT `unique_user_location` UNIQUE(`user_id`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` int AUTO_INCREMENT NOT NULL,
	`openId` varchar(64) NOT NULL,
	`username` varchar(50) NOT NULL,
	`email` varchar(320),
	`display_name` varchar(100),
	`bio` text,
	`avatar_url` varchar(500),
	`role` enum('user','admin') NOT NULL DEFAULT 'user',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`is_active` boolean NOT NULL DEFAULT true,
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_openId_unique` UNIQUE(`openId`),
	CONSTRAINT `users_username_unique` UNIQUE(`username`)
);
--> statement-breakpoint
ALTER TABLE `comments` ADD CONSTRAINT `comments_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `comments` ADD CONSTRAINT `comments_post_id_posts_id_fk` FOREIGN KEY (`post_id`) REFERENCES `posts`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `likes` ADD CONSTRAINT `likes_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `likes` ADD CONSTRAINT `likes_post_id_posts_id_fk` FOREIGN KEY (`post_id`) REFERENCES `posts`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `nearby_matches` ADD CONSTRAINT `nearby_matches_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `nearby_matches` ADD CONSTRAINT `nearby_matches_nearby_user_id_users_id_fk` FOREIGN KEY (`nearby_user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `posts` ADD CONSTRAINT `posts_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `user_locations` ADD CONSTRAINT `user_locations_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `idx_comment_post_id` ON `comments` (`post_id`);--> statement-breakpoint
CREATE INDEX `idx_comment_created_at` ON `comments` (`created_at`);--> statement-breakpoint
CREATE INDEX `idx_like_post_id` ON `likes` (`post_id`);--> statement-breakpoint
CREATE INDEX `idx_nearby_user_id` ON `nearby_matches` (`user_id`);--> statement-breakpoint
CREATE INDEX `idx_nearby_expires_at` ON `nearby_matches` (`expires_at`);--> statement-breakpoint
CREATE INDEX `idx_user_id` ON `posts` (`user_id`);--> statement-breakpoint
CREATE INDEX `idx_geohash` ON `posts` (`geohash`);--> statement-breakpoint
CREATE INDEX `idx_created_at` ON `posts` (`created_at`);--> statement-breakpoint
CREATE INDEX `idx_geohash_6` ON `user_locations` (`geohash_6`);--> statement-breakpoint
CREATE INDEX `idx_geohash_7` ON `user_locations` (`geohash_7`);--> statement-breakpoint
CREATE INDEX `idx_expires_at` ON `user_locations` (`expires_at`);
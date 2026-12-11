CREATE TABLE `app_meta` (
	`name` varchar(64) NOT NULL,
	`value` varchar(255) NOT NULL,
	CONSTRAINT `app_meta_name` PRIMARY KEY(`name`)
);
--> statement-breakpoint
CREATE TABLE `installations` (
	`id` varchar(64) NOT NULL,
	`version` varchar(32) NOT NULL,
	`invoices_range` varchar(16) NOT NULL,
	`clients_range` varchar(16) NOT NULL,
	`first_seen_at` timestamp(3) NOT NULL DEFAULT (now()),
	`last_seen_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `installations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `installations_last_seen_idx` ON `installations` (`last_seen_at`);
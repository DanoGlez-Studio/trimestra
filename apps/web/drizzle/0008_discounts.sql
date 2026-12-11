ALTER TABLE `subscriptions` ADD `discount_percent` decimal(5,2);--> statement-breakpoint
ALTER TABLE `subscriptions` ADD `discount_cents` int;--> statement-breakpoint
ALTER TABLE `subscriptions` ADD `discount_duration` enum('once','repeating','forever');--> statement-breakpoint
ALTER TABLE `subscriptions` ADD `discount_ends_at` timestamp(3);--> statement-breakpoint
ALTER TABLE `subscriptions` ADD `promo_code` varchar(64);
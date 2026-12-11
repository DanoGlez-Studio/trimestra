CREATE TABLE `subscriptions` (
	`workspace_id` varchar(64) NOT NULL,
	`stripe_customer_id` varchar(255) NOT NULL,
	`stripe_subscription_id` varchar(255),
	`plan_id` enum('autonomo','pro','gestoria'),
	`cycle` enum('month','year'),
	`status` varchar(32),
	`trial_ends_at` timestamp(3),
	`current_period_end` timestamp(3),
	`cancel_at_period_end` boolean NOT NULL DEFAULT false,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	`updated_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `subscriptions_workspace_id` PRIMARY KEY(`workspace_id`),
	CONSTRAINT `subscriptions_stripe_customer_id_unique` UNIQUE(`stripe_customer_id`),
	CONSTRAINT `subscriptions_stripe_subscription_id_unique` UNIQUE(`stripe_subscription_id`)
);
--> statement-breakpoint
ALTER TABLE `subscriptions` ADD CONSTRAINT `subscriptions_workspace_id_workspaces_id_fk` FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON DELETE cascade ON UPDATE no action;
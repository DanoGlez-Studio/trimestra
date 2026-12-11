CREATE TABLE `premium_grants` (
	`workspace_id` varchar(64) NOT NULL,
	`ends_at` timestamp(3),
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	`updated_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `premium_grants_workspace_id` PRIMARY KEY(`workspace_id`)
);
--> statement-breakpoint
ALTER TABLE `premium_grants` ADD CONSTRAINT `premium_grants_workspace_id_workspaces_id_fk` FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON DELETE cascade ON UPDATE no action;
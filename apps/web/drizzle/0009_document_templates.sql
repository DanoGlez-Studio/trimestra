CREATE TABLE `document_templates` (
	`workspace_id` varchar(64) NOT NULL,
	`logo` mediumtext,
	`invoice` json NOT NULL,
	`quote` json NOT NULL,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	`updated_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `document_templates_workspace_id` PRIMARY KEY(`workspace_id`)
);
--> statement-breakpoint
ALTER TABLE `document_templates` ADD CONSTRAINT `document_templates_workspace_id_workspaces_id_fk` FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON DELETE cascade ON UPDATE no action;
CREATE TABLE `contract_files` (
	`contract_id` varchar(64) NOT NULL,
	`workspace_id` varchar(64) NOT NULL,
	`filename` varchar(255) NOT NULL,
	`mime_type` varchar(64) NOT NULL,
	`size` int NOT NULL,
	`data` mediumblob NOT NULL,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `contract_files_contract_id` PRIMARY KEY(`contract_id`)
);
--> statement-breakpoint
CREATE TABLE `contract_templates` (
	`id` varchar(64) NOT NULL,
	`workspace_id` varchar(64) NOT NULL,
	`name` varchar(120) NOT NULL,
	`heading` varchar(200) NOT NULL,
	`body` mediumtext NOT NULL,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	`updated_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `contract_templates_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `contracts` (
	`id` varchar(64) NOT NULL,
	`workspace_id` varchar(64) NOT NULL,
	`client_id` varchar(64) NOT NULL,
	`template_name` varchar(120) NOT NULL,
	`heading` varchar(200) NOT NULL,
	`body` mediumtext NOT NULL,
	`field_values` json NOT NULL,
	`date` date NOT NULL,
	`status` enum('draft','sent','signed') NOT NULL DEFAULT 'draft',
	`sent_at` timestamp(3),
	`signed_at` timestamp(3),
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	`updated_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `contracts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `contract_files` ADD CONSTRAINT `contract_files_contract_id_contracts_id_fk` FOREIGN KEY (`contract_id`) REFERENCES `contracts`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `contract_files` ADD CONSTRAINT `contract_files_workspace_id_workspaces_id_fk` FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `contract_templates` ADD CONSTRAINT `contract_templates_workspace_id_workspaces_id_fk` FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `contracts` ADD CONSTRAINT `contracts_workspace_id_workspaces_id_fk` FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `contracts` ADD CONSTRAINT `contracts_client_id_clients_id_fk` FOREIGN KEY (`client_id`) REFERENCES `clients`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `contract_templates_workspace_idx` ON `contract_templates` (`workspace_id`);--> statement-breakpoint
CREATE INDEX `contracts_workspace_idx` ON `contracts` (`workspace_id`,`date`);
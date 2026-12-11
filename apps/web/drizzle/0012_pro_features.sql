CREATE TABLE `expense_receipts` (
	`id` varchar(64) NOT NULL,
	`workspace_id` varchar(64) NOT NULL,
	`expense_id` varchar(64),
	`filename` varchar(255) NOT NULL,
	`mime_type` varchar(64) NOT NULL,
	`size` int NOT NULL,
	`data` mediumblob NOT NULL,
	`read_at` timestamp(3),
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `expense_receipts_id` PRIMARY KEY(`id`),
	CONSTRAINT `receipts_expense_unique` UNIQUE(`expense_id`)
);
--> statement-breakpoint
CREATE TABLE `invoice_reminders` (
	`invoice_id` varchar(64) NOT NULL,
	`kind` enum('before','after') NOT NULL,
	`sent_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `invoice_reminders_invoice_id_kind_pk` PRIMARY KEY(`invoice_id`,`kind`)
);
--> statement-breakpoint
CREATE TABLE `portal_links` (
	`id` varchar(64) NOT NULL,
	`workspace_id` varchar(64) NOT NULL,
	`client_id` varchar(64) NOT NULL,
	`token_hash` varchar(64) NOT NULL,
	`expires_at` timestamp(3) NOT NULL,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `portal_links_id` PRIMARY KEY(`id`),
	CONSTRAINT `portal_links_token_hash_unique` UNIQUE(`token_hash`)
);
--> statement-breakpoint
CREATE TABLE `portal_sessions` (
	`id` varchar(64) NOT NULL,
	`workspace_id` varchar(64) NOT NULL,
	`client_id` varchar(64) NOT NULL,
	`token_hash` varchar(64) NOT NULL,
	`expires_at` timestamp(3) NOT NULL,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `portal_sessions_id` PRIMARY KEY(`id`),
	CONSTRAINT `portal_sessions_token_hash_unique` UNIQUE(`token_hash`)
);
--> statement-breakpoint
CREATE TABLE `recurring_invoices` (
	`id` varchar(64) NOT NULL,
	`workspace_id` varchar(64) NOT NULL,
	`client_id` varchar(64) NOT NULL,
	`lines` json NOT NULL,
	`tax_rate_id` varchar(64) NOT NULL,
	`irpf_percent` decimal(5,2) NOT NULL DEFAULT 0,
	`payment_method` varchar(255) NOT NULL DEFAULT '',
	`notes` text,
	`due_days` int,
	`frequency` enum('monthly','quarterly','yearly') NOT NULL,
	`day_of_month` int NOT NULL,
	`next_date` date NOT NULL,
	`end_date` date,
	`mode` enum('draft','issue','send') NOT NULL DEFAULT 'draft',
	`active` boolean NOT NULL DEFAULT true,
	`last_invoice_id` varchar(64),
	`last_error` varchar(255),
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	`updated_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `recurring_invoices_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `workspace_invitations` (
	`id` varchar(64) NOT NULL,
	`workspace_id` varchar(64) NOT NULL,
	`email` varchar(255) NOT NULL,
	`role` enum('editor','viewer') NOT NULL,
	`token_hash` varchar(64) NOT NULL,
	`expires_at` timestamp(3) NOT NULL,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `workspace_invitations_id` PRIMARY KEY(`id`),
	CONSTRAINT `workspace_invitations_token_hash_unique` UNIQUE(`token_hash`)
);
--> statement-breakpoint
ALTER TABLE `quotes` ADD `responded_at` timestamp(3);--> statement-breakpoint
ALTER TABLE `quotes` ADD `responded_by` varchar(255);--> statement-breakpoint
ALTER TABLE `quotes` ADD `client_comment` text;--> statement-breakpoint
ALTER TABLE `workspaces` ADD `reminders_since` date;--> statement-breakpoint
ALTER TABLE `workspaces` ADD `reminder_days_before` int DEFAULT 3 NOT NULL;--> statement-breakpoint
ALTER TABLE `workspaces` ADD `reminder_days_after` int DEFAULT 7 NOT NULL;--> statement-breakpoint
ALTER TABLE `expense_receipts` ADD CONSTRAINT `expense_receipts_workspace_id_workspaces_id_fk` FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `expense_receipts` ADD CONSTRAINT `expense_receipts_expense_id_expenses_id_fk` FOREIGN KEY (`expense_id`) REFERENCES `expenses`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `invoice_reminders` ADD CONSTRAINT `invoice_reminders_invoice_id_invoices_id_fk` FOREIGN KEY (`invoice_id`) REFERENCES `invoices`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `portal_links` ADD CONSTRAINT `portal_links_workspace_id_workspaces_id_fk` FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `portal_links` ADD CONSTRAINT `portal_links_client_id_clients_id_fk` FOREIGN KEY (`client_id`) REFERENCES `clients`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `portal_sessions` ADD CONSTRAINT `portal_sessions_workspace_id_workspaces_id_fk` FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `portal_sessions` ADD CONSTRAINT `portal_sessions_client_id_clients_id_fk` FOREIGN KEY (`client_id`) REFERENCES `clients`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `recurring_invoices` ADD CONSTRAINT `recurring_invoices_workspace_id_workspaces_id_fk` FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `recurring_invoices` ADD CONSTRAINT `recurring_invoices_client_id_clients_id_fk` FOREIGN KEY (`client_id`) REFERENCES `clients`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `workspace_invitations` ADD CONSTRAINT `workspace_invitations_workspace_id_workspaces_id_fk` FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `receipts_workspace_idx` ON `expense_receipts` (`workspace_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `portal_links_client_idx` ON `portal_links` (`client_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `portal_sessions_client_idx` ON `portal_sessions` (`client_id`);--> statement-breakpoint
CREATE INDEX `recurring_due_idx` ON `recurring_invoices` (`active`,`next_date`);--> statement-breakpoint
CREATE INDEX `recurring_workspace_idx` ON `recurring_invoices` (`workspace_id`);--> statement-breakpoint
CREATE INDEX `invitations_workspace_idx` ON `workspace_invitations` (`workspace_id`);
CREATE TABLE `agent_tokens` (
	`id` varchar(64) NOT NULL,
	`workspace_id` varchar(64) NOT NULL,
	`user_id` varchar(64) NOT NULL,
	`name` varchar(80) NOT NULL,
	`token_hash` varchar(64) NOT NULL,
	`hint` varchar(8) NOT NULL,
	`scope` enum('read','write') NOT NULL,
	`expires_at` timestamp(3) NOT NULL,
	`last_used_at` timestamp(3),
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `agent_tokens_id` PRIMARY KEY(`id`),
	CONSTRAINT `agent_tokens_token_hash_unique` UNIQUE(`token_hash`)
);
--> statement-breakpoint
ALTER TABLE `agent_tokens` ADD CONSTRAINT `agent_tokens_workspace_id_workspaces_id_fk` FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `agent_tokens` ADD CONSTRAINT `agent_tokens_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `agent_tokens_user_idx` ON `agent_tokens` (`user_id`,`workspace_id`);--> statement-breakpoint
CREATE INDEX `agent_tokens_workspace_idx` ON `agent_tokens` (`workspace_id`);
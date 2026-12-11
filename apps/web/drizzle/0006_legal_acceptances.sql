CREATE TABLE `legal_acceptances` (
	`user_id` varchar(64) NOT NULL,
	`version` varchar(32) NOT NULL,
	`accepted_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `legal_acceptances_user_id_version_pk` PRIMARY KEY(`user_id`,`version`)
);
--> statement-breakpoint
ALTER TABLE `legal_acceptances` ADD CONSTRAINT `legal_acceptances_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE cascade ON UPDATE no action;
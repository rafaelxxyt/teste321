CREATE TABLE `quiz_sessions` (
	`id` varchar(64) NOT NULL,
	`userId` varchar(64) NOT NULL,
	`mode` enum('quiz','flashcards','summary') NOT NULL,
	`currentQuestion` int NOT NULL DEFAULT 1,
	`totalScore` int NOT NULL DEFAULT 0,
	`isCompleted` int NOT NULL DEFAULT 0,
	`createdAt` timestamp DEFAULT (now()),
	`updatedAt` timestamp DEFAULT (now()),
	CONSTRAINT `quiz_sessions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `user_answers` (
	`id` varchar(64) NOT NULL,
	`sessionId` varchar(64) NOT NULL,
	`questionId` int NOT NULL,
	`questionType` enum('multiple_choice','matching') NOT NULL,
	`userAnswer` json NOT NULL,
	`isCorrect` int NOT NULL DEFAULT 0,
	`createdAt` timestamp DEFAULT (now()),
	CONSTRAINT `user_answers_id` PRIMARY KEY(`id`)
);

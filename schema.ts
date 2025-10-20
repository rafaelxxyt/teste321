import { int, json, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  id: varchar("id", { length: 64 }).primaryKey(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// Quiz tables
export const quizSessions = mysqlTable("quiz_sessions", {
  id: varchar("id", { length: 64 }).primaryKey(),
  userId: varchar("userId", { length: 64 }).notNull(),
  mode: mysqlEnum("mode", ["quiz", "flashcards", "summary"]).notNull(),
  currentQuestion: int("currentQuestion").default(1).notNull(),
  totalScore: int("totalScore").default(0).notNull(),
  isCompleted: int("isCompleted").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
});

export type QuizSession = typeof quizSessions.$inferSelect;
export type InsertQuizSession = typeof quizSessions.$inferInsert;

export const userAnswers = mysqlTable("user_answers", {
  id: varchar("id", { length: 64 }).primaryKey(),
  sessionId: varchar("sessionId", { length: 64 }).notNull(),
  questionId: int("questionId").notNull(),
  questionType: mysqlEnum("questionType", ["multiple_choice", "matching"]).notNull(),
  userAnswer: json("userAnswer").notNull(), // For multiple choice: {answer: 'a'}, For matching: {1: 'C', 2: 'D', ...}
  isCorrect: int("isCorrect").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow(),
});

export type UserAnswer = typeof userAnswers.$inferSelect;
export type InsertUserAnswer = typeof userAnswers.$inferInsert;

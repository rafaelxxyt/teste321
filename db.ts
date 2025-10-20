import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, quizSessions, userAnswers } from "../drizzle/schema";
import { ENV } from './_core/env';
import { v4 as uuidv4 } from "uuid";

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.id) {
    throw new Error("User ID is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      id: user.id,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role === undefined) {
      if (user.id === ENV.ownerId) {
        user.role = 'admin';
        values.role = 'admin';
        updateSet.role = 'admin';
      }
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUser(id: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// Quiz-related queries
export async function createQuizSession(userId: string, mode: "quiz" | "flashcards" | "summary") {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const sessionId = uuidv4();
  await db.insert(quizSessions).values({
    id: sessionId,
    userId,
    mode,
    currentQuestion: 1,
    totalScore: 0,
    isCompleted: 0,
  });

  return sessionId;
}

export async function getQuizSession(sessionId: string) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(quizSessions).where(eq(quizSessions.id, sessionId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateQuizSession(sessionId: string, data: { currentQuestion?: number; totalScore?: number; isCompleted?: number }) {
  const db = await getDb();
  if (!db) return;

  await db.update(quizSessions).set({ ...data, updatedAt: new Date() }).where(eq(quizSessions.id, sessionId));
}

export async function saveUserAnswer(sessionId: string, questionId: number, questionType: "multiple_choice" | "matching", userAnswer: any, isCorrect: boolean) {
  const db = await getDb();
  if (!db) return;

  const answerId = uuidv4();
  await db.insert(userAnswers).values({
    id: answerId,
    sessionId,
    questionId,
    questionType,
    userAnswer,
    isCorrect: isCorrect ? 1 : 0,
  });
}

export async function getUserAnswers(sessionId: string) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(userAnswers).where(eq(userAnswers.sessionId, sessionId));
}

export async function getSessionStats(sessionId: string) {
  const db = await getDb();
  if (!db) return { total: 0, correct: 0, percentage: 0 };

  const answers = await db.select().from(userAnswers).where(eq(userAnswers.sessionId, sessionId));
  const correct = answers.filter((a) => a.isCorrect === 1).length;
  const total = answers.length;
  const percentage = total > 0 ? Math.round((correct / total) * 100) : 0;

  return { total, correct, percentage };
}


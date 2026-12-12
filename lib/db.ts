import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

import type { BodyPhoto, Meal } from "./types";

export const DATA_DIR = process.env.DATA_DIR ?? path.join(process.cwd(), "data");
export const UPLOADS_DIR = path.join(DATA_DIR, "uploads");

const globalForDb = globalThis as unknown as { __gymDb?: DatabaseSync };

function createDb(): DatabaseSync {
  mkdirSync(UPLOADS_DIR, { recursive: true });

  const db = new DatabaseSync(path.join(DATA_DIR, "gym.db"));
  db.exec("PRAGMA journal_mode = WAL");
  db.exec(`
    CREATE TABLE IF NOT EXISTS meals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      type TEXT NOT NULL,
      image TEXT NOT NULL,
      note TEXT,
      created_at TEXT NOT NULL,
      UNIQUE (date, type)
    );

    CREATE TABLE IF NOT EXISTS body_photos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      week_start TEXT NOT NULL,
      week_key TEXT NOT NULL,
      weight REAL,
      pose TEXT,
      note TEXT,
      image TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_meals_date ON meals (date);
    CREATE INDEX IF NOT EXISTS idx_body_week ON body_photos (week_key);
  `);

  return db;
}

export function getDb(): DatabaseSync {
  if (!globalForDb.__gymDb) {
    globalForDb.__gymDb = createDb();
  }
  return globalForDb.__gymDb;
}

function rows<T>(result: Record<string, unknown>[]): T[] {
  return result as unknown as T[];
}

function row<T>(result: Record<string, unknown> | undefined): T | undefined {
  return result as unknown as T | undefined;
}

/* ------------------------------- meals ------------------------------- */

export function getMealsByDate(date: string): Meal[] {
  return rows<Meal>(
    getDb().prepare("SELECT * FROM meals WHERE date = ?").all(date),
  ).sort((a, b) => a.type.localeCompare(b.type));
}

export function getMeal(date: string, type: string): Meal | undefined {
  return row<Meal>(
    getDb().prepare("SELECT * FROM meals WHERE date = ? AND type = ?").get(date, type),
  );
}

export function upsertMeal(input: {
  date: string;
  type: string;
  image: string;
  note: string | null;
}): Meal {
  const db = getDb();
  db.prepare(
    `INSERT INTO meals (date, type, image, note, created_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (date, type) DO UPDATE SET
       image = excluded.image,
       note = excluded.note,
       created_at = excluded.created_at`,
  ).run(input.date, input.type, input.image, input.note, new Date().toISOString());

  return row<Meal>(
    db.prepare("SELECT * FROM meals WHERE date = ? AND type = ?").get(input.date, input.type),
  ) as Meal;
}

export function updateMealNote(id: number, note: string | null): Meal | undefined {
  const db = getDb();
  const existing = row<Meal>(db.prepare("SELECT * FROM meals WHERE id = ?").get(id));
  if (!existing) return undefined;

  db.prepare("UPDATE meals SET note = ? WHERE id = ?").run(note, id);
  return row<Meal>(db.prepare("SELECT * FROM meals WHERE id = ?").get(id));
}

export function deleteMeal(id: number): Meal | undefined {
  const db = getDb();
  const existing = row<Meal>(db.prepare("SELECT * FROM meals WHERE id = ?").get(id));
  if (existing) {
    db.prepare("DELETE FROM meals WHERE id = ?").run(id);
  }
  return existing;
}

/** One row per day that has at least one meal, newest first. */
export function getDailyMealCounts(limit = 60): { date: string; count: number }[] {
  return rows<{ date: string; count: number }>(
    getDb()
      .prepare("SELECT date, COUNT(*) AS count FROM meals GROUP BY date ORDER BY date DESC LIMIT ?")
      .all(limit),
  );
}

export function getTotals(): { meals: number; bodyPhotos: number; trackedDays: number } {
  const db = getDb();
  const meals = row<{ n: number }>(db.prepare("SELECT COUNT(*) AS n FROM meals").get());
  const bodyPhotos = row<{ n: number }>(
    db.prepare("SELECT COUNT(*) AS n FROM body_photos").get(),
  );
  const trackedDays = row<{ n: number }>(
    db.prepare("SELECT COUNT(DISTINCT date) AS n FROM meals").get(),
  );
  return {
    meals: meals?.n ?? 0,
    bodyPhotos: bodyPhotos?.n ?? 0,
    trackedDays: trackedDays?.n ?? 0,
  };
}

/* ----------------------------- body photos ---------------------------- */

export function getBodyPhotos(): BodyPhoto[] {
  return rows<BodyPhoto>(
    getDb()
      .prepare("SELECT * FROM body_photos ORDER BY week_start DESC, date DESC, id DESC")
      .all(),
  );
}

export function insertBodyPhoto(input: {
  date: string;
  week_start: string;
  week_key: string;
  weight: number | null;
  pose: string | null;
  note: string | null;
  image: string;
}): BodyPhoto {
  const db = getDb();
  const result = db
    .prepare(
      `INSERT INTO body_photos (date, week_start, week_key, weight, pose, note, image, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      input.date,
      input.week_start,
      input.week_key,
      input.weight,
      input.pose,
      input.note,
      input.image,
      new Date().toISOString(),
    );

  return row<BodyPhoto>(
    db.prepare("SELECT * FROM body_photos WHERE id = ?").get(Number(result.lastInsertRowid)),
  ) as BodyPhoto;
}

export function updateBodyPhotoNote(id: number, note: string | null): BodyPhoto | undefined {
  const db = getDb();
  const existing = row<BodyPhoto>(db.prepare("SELECT * FROM body_photos WHERE id = ?").get(id));
  if (!existing) return undefined;

  db.prepare("UPDATE body_photos SET note = ? WHERE id = ?").run(note, id);
  return row<BodyPhoto>(db.prepare("SELECT * FROM body_photos WHERE id = ?").get(id));
}

export function deleteBodyPhoto(id: number): BodyPhoto | undefined {
  const db = getDb();
  const existing = row<BodyPhoto>(db.prepare("SELECT * FROM body_photos WHERE id = ?").get(id));
  if (existing) {
    db.prepare("DELETE FROM body_photos WHERE id = ?").run(id);
  }
  return existing;
}

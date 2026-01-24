import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const dbPath = process.env.DATABASE_URL || './desvende.db';

let db: Database.Database;

export function getDb(): Database.Database {
  if (!db) {
    db = new Database(dbPath);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');

    // Initialize schema if needed
    const schemaPath = path.join(process.cwd(), 'lib/db/schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf-8');
    db.exec(schema);
  }
  return db;
}

export function closeDb(): void {
  if (db) {
    db.close();
    db = null as any;
  }
}

// Types for database queries
export interface User {
  id: number;
  github_id: string;
  username: string;
  created_at: string;
  updated_at: string;
}

export interface DailyWord {
  id: number;
  word_date: string;
  word: string;
  created_at: string;
}

export interface GameResult {
  id: number;
  user_id: number;
  game_date: string;
  guesses: string; // JSON array stored as string
  result: 'win' | 'loss';
  attempts_used: number | null;
  created_at: string;
}

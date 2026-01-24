# Desvende Enhancements Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add backend infrastructure, secure game validation, everyday word list, stats tracking, social features, and original Fluid Keys virtual keyboard to Desvende.

**Architecture:**
- Next.js 13 API routes handle all game logic, word validation, authentication
- SQLite database stores users, game results, daily words, computed stats
- GitHub OAuth for authentication (frictionless signup)
- Frontend remains client-side React, calls API for validation/persistence
- Virtual Keyboard UI component replaces native input handling

**Tech Stack:**
- Database: SQLite (via better-sqlite3)
- Auth: NextAuth.js v5 with GitHub provider
- UI: React, Tailwind CSS, Lucide icons
- Testing: Jest + React Testing Library
- Validation: Zod for schema validation

---

## Phase 1: Backend Infrastructure Setup

### Task 1: Install dependencies

**Files:**
- Modify: `package.json`

**Step 1: Upgrade all dependencies to latest stable versions**

```bash
cd /Users/pedrop/dev/pessoal/desvende/.worktrees/enhancements

# Upgrade existing dependencies to latest stable
npm install --save \
  next@14.0.4 \
  react@18.2.0 \
  react-dom@18.2.0 \
  typescript@5.3.3 \
  axios@1.7.7 \
  tailwindcss@3.4.1 \
  autoprefixer@10.4.20 \
  postcss@8.4.38 \
  eslint@8.56.0 \
  eslint-config-next@14.0.4 \
  @types/react@18.2.43 \
  @types/react-dom@18.2.18 \
  @types/node@20.10.6 \
  lucide-react@0.344.0 \
  react-countdown@2.3.5 \
  react-hot-toast@2.4.1 \
  tailwind-variants@0.2.1 \
  clsx@2.0.0

# Add new backend dependencies
npm install --save \
  next-auth@5.0.0 \
  better-sqlite3@11.1.2 \
  zod@3.22.4 \
  jsonwebtoken@9.1.2 \
  dotenv@16.4.5

# Upgrade dev dependencies
npm install --save-dev \
  @biomejs/biome@1.7.3 \
  @types/better-sqlite3@7.6.8 \
  @types/jsonwebtoken@9.0.7 \
  jest@29.7.0 \
  @testing-library/react@14.1.2 \
  @testing-library/jest-dom@6.1.5 \
  tsx@4.7.0
```

**Step 2: Verify installation**

Run: `npm ls | head -30`
Expected: All packages installed with correct versions (next@14.0.4, next-auth@5.0.0, better-sqlite3@11.1.2, zod@3.22.4)

**Step 3: Commit**

```bash
git add package.json package-lock.json
git commit -m "chore: install backend dependencies (next-auth, better-sqlite3, zod)"
```

---

### Task 2: Set up environment variables

**Files:**
- Create: `.env.local`

**Step 1: Create environment file with GitHub OAuth secrets**

```env
# GitHub OAuth (get from https://github.com/settings/developers)
GITHUB_ID=your_github_app_id_here
GITHUB_SECRET=your_github_app_secret_here

# Database
DATABASE_URL=./desvende.db

# NextAuth
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-random-secret-here-min-32-chars-1234567890abcdef

# JWT for signed result tokens
JWT_SECRET=your-jwt-secret-here-min-32-chars-1234567890abcdef
```

**Step 2: Add to .gitignore (already has .env.local, verify)**

Run: `grep ".env.local" .gitignore`
Expected: Line contains ".env.local"

**Step 3: Note for developer**

Add comment to console or docs about getting GitHub OAuth credentials from:
- Go to https://github.com/settings/developers
- Click "New OAuth App"
- Set Authorization callback URL to http://localhost:3000/api/auth/callback/github

**Step 4: Commit (don't commit .env.local itself)**

```bash
git add .gitignore
git commit -m "chore: update .gitignore verification for .env.local"
```

---

### Task 3: Create SQLite database schema

**Files:**
- Create: `lib/db.ts`
- Create: `lib/db/schema.sql`

**Step 1: Write database schema SQL**

Create `lib/db/schema.sql`:

```sql
-- Users table
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  github_id TEXT UNIQUE NOT NULL,
  username TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Daily words table
CREATE TABLE IF NOT EXISTS daily_words (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  word_date TEXT UNIQUE NOT NULL,
  word TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Game results table
CREATE TABLE IF NOT EXISTS game_results (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  game_date TEXT NOT NULL,
  guesses TEXT NOT NULL,
  result TEXT NOT NULL CHECK(result IN ('win', 'loss')),
  attempts_used INTEGER CHECK(attempts_used BETWEEN 1 AND 6),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  UNIQUE(user_id, game_date)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_game_results_user_id ON game_results(user_id);
CREATE INDEX IF NOT EXISTS idx_game_results_game_date ON game_results(game_date);
CREATE INDEX IF NOT EXISTS idx_daily_words_word_date ON daily_words(word_date);
```

**Step 2: Create database initialization module**

Create `lib/db.ts`:

```typescript
import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const dbPath = process.env.DATABASE_URL || './desvende.db';

let db: Database.Database;

export function getDb(): Database.Database {
  if (!db) {
    db = new Database(dbPath);
    db.pragma('journal_mode = WAL');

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
```

**Step 3: Test database creation**

Run: `npm run build`
Expected: Build succeeds (database file will be created on first API call)

**Step 4: Commit**

```bash
git add lib/db.ts lib/db/schema.sql
git commit -m "feat: create SQLite database schema and initialization"
```

---

### Task 4: Set up NextAuth.js with GitHub OAuth

**Files:**
- Create: `lib/auth.ts`
- Create: `app/api/auth/[...nextauth]/route.ts`

**Step 1: Create auth configuration**

Create `lib/auth.ts`:

```typescript
import { NextAuthOptions } from 'next-auth';
import GithubProvider from 'next-auth/providers/github';
import { getDb } from './db';

export const authOptions: NextAuthOptions = {
  providers: [
    GithubProvider({
      clientId: process.env.GITHUB_ID || '',
      clientSecret: process.env.GITHUB_SECRET || '',
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      if (!user.email || !account?.providerAccountId) {
        return false;
      }

      const db = getDb();
      try {
        // Check if user exists
        const existing = db
          .prepare('SELECT id FROM users WHERE github_id = ?')
          .get(account.providerAccountId);

        if (!existing) {
          // Create new user
          db.prepare(
            'INSERT INTO users (github_id, username) VALUES (?, ?)'
          ).run(account.providerAccountId, user.name || user.email.split('@')[0]);
        }

        return true;
      } catch (error) {
        console.error('Auth signin error:', error);
        return false;
      }
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub;
      }
      return session;
    },
  },
  pages: {
    signIn: '/signin',
  },
};
```

**Step 2: Create NextAuth API route**

Create `app/api/auth/[...nextauth]/route.ts`:

```typescript
import NextAuth from 'next-auth';
import { authOptions } from '@/lib/auth';

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
```

**Step 3: Create signin page**

Create `app/signin/page.tsx`:

```typescript
'use client';

import { signIn } from 'next-auth/react';
import { Github } from 'lucide-react';

export default function SignIn() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-indigo-900 via-purple-900 to-violet-900 px-4">
      <div className="space-y-8 text-center">
        <h1 className="text-4xl font-bold text-white">DESVENDE</h1>
        <p className="text-lg text-indigo-100">
          Sign in to save your stats and compete on leaderboards
        </p>

        <button
          onClick={() => signIn('github', { callbackUrl: '/' })}
          className="inline-flex items-center gap-3 rounded-lg bg-white px-6 py-3 font-semibold text-gray-900 hover:bg-gray-100 transition"
        >
          <Github size={20} />
          Sign in with GitHub
        </button>

        <p className="text-sm text-indigo-200">
          or{' '}
          <a
            href="/"
            className="font-semibold text-white hover:underline"
          >
            play without signing in
          </a>
        </p>
      </div>
    </div>
  );
}
```

**Step 4: Test authentication setup**

Run: `npm run build`
Expected: Build succeeds

**Step 5: Commit**

```bash
git add lib/auth.ts app/api/auth/[...nextauth]/route.ts app/signin/page.tsx
git commit -m "feat: set up NextAuth.js with GitHub OAuth"
```

---

## Phase 2: Core Game Logic & Word Management

### Task 5: Create curated Portuguese word list

**Files:**
- Create: `lib/words/portuguese-words.ts`

**Step 1: Create everyday 5-letter Portuguese word list**

Create `lib/words/portuguese-words.ts`:

```typescript
// Curated list of common 5-letter Portuguese words (everyday vocabulary)
export const portugueseWords: string[] = [
  // Common objects/things
  'pizza',
  'livro',
  'prato',
  'porta',
  'janela',
  'cadeira',
  'mesa',
  'cama',
  'carro',
  'roupa',
  'sapato',
  'camisa',
  'calça',
  'mãos',
  'perna',
  'cabeça',
  'olhos',
  'nariz',
  'boca',
  'dente',

  // Actions/Verbs
  'correr',
  'pular',
  'andar',
  'parar',
  'comer',
  'beber',
  'dormir',
  'acordar',
  'falar',
  'ouvir',
  'cantar',
  'dançar',
  'jogar',
  'ganhar',
  'perder',
  'atirar',
  'pegar',
  'soltar',
  'levar',
  'trazer',

  // Time/Nature
  'tempo',
  'chuva',
  'nuvem',
  'vento',
  'raios',
  'noche',
  'dia',
  'sol',
  'lua',
  'noite',
  'arvore',
  'flor',
  'folha',
  'galho',
  'tronco',
  'raiz',
  'grama',
  'pedra',
  'areia',
  'agua',

  // Animals
  'gatos',
  'cachorro', // 8 letters, skip
  'pássaro', // 7 letters with accent, skip
  'peixe',
  'cobra',
  'sapo',
  'rã',  // 2 letters, skip
  'formiga', // 7 letters, skip
  'abelha', // 6 letters, skip
  'fruta',
  'maçã',
  'pêra',
  'banana', // 6 letters, skip
  'uva',  // 3 letters, skip
  'melão',
  'limão',
  'tomate', // 6 letters, skip
  'cebola', // 6 letters, skip
  'alface', // 6 letters, skip
  'cenoura', // 7 letters, skip
  'batata', // 6 letters, skip
  'feijão', // 6 letters, skip

  // Food
  'pão', // 3 letters
  'bolo',
  'bife',
  'frango', // 6 letters, skip
  'bacon',
  'leite',
  'queijo', // 6 letters, skip
  'ovos',  // 4 letters
  'ovo',  // 3 letters
  'açúcar', // 6 letters, skip
  'sal',  // 3 letters
  'pimenta', // 7 letters, skip
  'alho',
  'caldo',
  'sopa',
  'suco',
  'vinho',
  'chopp',
  'cerveja', // 7 letters, skip
  'café',
  'chá',  // 2 letters
  'moqueca', // 7 letters, skip

  // School/Learning
  'escola', // 6 letters, skip
  'classe', // 6 letters, skip
  'aula',
  'lição', // 5 letters but with accent
  'nota',
  'prova',
  'livro',
  'letras', // 6 letters, skip
  'número', // 6 letters, skip
  'lápis',
  'caneta', // 6 letters, skip
  'papel',
  'mesa',
  'caderno', // 7 letters, skip
  'mochila', // 7 letters, skip
  'estojo', // 6 letters, skip

  // Sports/Games
  'futebol', // 7 letters, skip
  'bola',
  'jogo',
  'grito',
  'goleiro', // 7 letters, skip
  'defesa', // 6 letters, skip
  'ataque', // 6 letters, skip
  'lance',
  'gol',  // 3 letters
  'time',
  'torcida', // 7 letters, skip
  'arena',
  'campo',
  'quadra', // 6 letters, skip
  'piscina', // 7 letters, skip
  'praia',
  'surf',  // 4 letters
  'mergulho', // 8 letters, skip
  'nado',
  'nadador', // 7 letters, skip
  'remo',
  'barco',
  'canoa',
  'vela',  // 4 letters

  // Colors
  'preto',
  'branco', // 6 letters, skip
  'vermelho', // 8 letters, skip
  'verde',
  'azul',  // 4 letters
  'amarelo', // 7 letters, skip
  'roxo',  // 4 letters
  'rosa',  // 4 letters
  'cinza',
  'laranja', // 7 letters, skip

  // Emotions/States
  'feliz',
  'triste', // 6 letters, skip
  'alegre', // 6 letters, skip
  'raiva',
  'medo',
  'amor',  // 4 letters
  'ódio',  // 4 letters
  'calmo',
  'ansioso', // 7 letters, skip
  'cansado', // 7 letters, skip
  'forte',
  'fraco',
  'rápido', // 6 letters, skip
  'lento',
  'quente', // 6 letters, skip
  'frio',  // 4 letters
  'sujo',
  'limpo',
  'cheio',
  'vazio',
  'novo',  // 4 letters
  'velho',
  'belo',
  'feio',
  'grande', // 6 letters, skip
  'pequeno', // 7 letters, skip
  'perto',
  'longe',
  'cima',
  'baixo',
  'frente', // 6 letters, skip
  'trás',  // 4 letters
  'dentro', // 6 letters, skip
  'fora',
  'igual',
  'diferente', // 8 letters, skip

  // Common verbs/actions
  'levar',
  'trazer',
  'fazer',
  'dar',  // 3 letters
  'pedir',
  'receber', // 7 letters, skip
  'enviar',
  'chegar', // 6 letters, skip
  'ir',  // 2 letters
  'vir',  // 3 letters
  'entrar', // 6 letters, skip
  'sair',  // 4 letters
  'subir',
  'descer', // 6 letters, skip
  'subida', // 6 letters, skip
  'descida', // 7 letters, skip
  'abrir',
  'fechar', // 6 letters, skip
  'empurrar', // 8 letters, skip
  'puxar',
  'cair',  // 4 letters
  'levantar', // 8 letters, skip
  'deitar',
  'sentar', // 6 letters, skip
  'pensar', // 6 letters, skip
  'coração', // 7 letters, skip
  'mente',
  'cérebro', // 7 letters, skip
  'corpo',
  'alma',  // 4 letters
  'espírito', // 8 letters, skip
  'vida',  // 4 letters
  'morte', // 5 letters
  'nascer', // 6 letters, skip
  'morrer', // 6 letters, skip
  'começar', // 7 letters, skip
  'acabar', // 6 letters, skip
  'fim',  // 3 letters
  'início', // 6 letters, skip
  'meio',  // 4 letters
  'parte',
  'todo',  // 4 letters
  'alguns', // 6 letters, skip
  'nenhum', // 6 letters, skip
  'outro', // 5 letters
  'mesmo',
  'próprio', // 7 letters, skip
  'algo',  // 4 letters
  'nada',  // 4 letters
  'tudo',  // 4 letters
  'muito', // 5 letters
  'pouco',
  'mais',  // 4 letters
  'menos', // 5 letters
  'bem',  // 3 letters
  'mal',  // 3 letters
  'melhor', // 6 letters, skip
  'pior',  // 4 letters

  // More common words to reach variety
  'amigo',
  'gato',  // 4 letters
  'rio',  // 3 letters
  'mar',  // 3 letters
  'montanha', // 8 letters, skip
  'vale',
  'santo',
  'diabo',
  'anjo',  // 4 letters
  'demônio', // 7 letters, skip
  'herói', // 5 letters
  'vilão', // 5 letters
  'personagem', // 10 letters, skip
];

// Filter to only 5-letter words
export const validAnswers = portugueseWords.filter(word => word.length === 5);

// Additional valid guesses (can include less common words)
export const acceptedGuesses = [...validAnswers];
```

**Step 2: Add seed data script**

Create `scripts/seed-words.ts`:

```typescript
import { getDb } from '../lib/db';
import { validAnswers } from '../lib/words/portuguese-words';

const db = getDb();

// Clear existing words
db.prepare('DELETE FROM daily_words').run();

// Generate words for the next 365 days starting from today
const today = new Date();
const wordsLength = validAnswers.length;

for (let i = 0; i < 365; i++) {
  const date = new Date(today);
  date.setDate(date.getDate() + i);
  const dateStr = date.toISOString().split('T')[0];

  // Deterministic selection: word index based on date
  const wordIndex = Math.floor(
    parseInt(dateStr.replace(/-/g, '')) % wordsLength
  );
  const word = validAnswers[wordIndex];

  try {
    db.prepare(
      'INSERT INTO daily_words (word_date, word) VALUES (?, ?)'
    ).run(dateStr, word);
  } catch (error: any) {
    if (!error.message.includes('UNIQUE')) {
      console.error(`Error inserting word for ${dateStr}:`, error);
    }
  }
}

console.log('✓ Seeded 365 days of words');
```

**Step 3: Run seed script in Node context (via npm script)**

Modify `package.json` to add script:

```json
"scripts": {
  ...
  "seed": "tsx scripts/seed-words.ts"
}
```

Then run:
```bash
npm install -D tsx
npm run seed
```

Expected: "✓ Seeded 365 days of words"

**Step 4: Verify words in database**

```bash
sqlite3 desvende.db "SELECT COUNT(*) FROM daily_words;"
```

Expected: 365

**Step 5: Commit**

```bash
git add lib/words/portuguese-words.ts scripts/seed-words.ts package.json
git commit -m "feat: add curated 5-letter Portuguese word list and seed script"
```

---

### Task 6: Create game validation utilities

**Files:**
- Create: `lib/game.ts`
- Create: `lib/game.test.ts`

**Step 1: Write game logic module**

Create `lib/game.ts`:

```typescript
import { acceptedGuesses, validAnswers } from './words/portuguese-words';
import crypto from 'crypto';

export type LetterFeedback = 'correct' | 'present' | 'absent';

export interface GuessResult {
  feedback: LetterFeedback[];
  isValidWord: boolean;
  isGameOver: boolean;
  won: boolean;
}

export function validateWord(word: string): boolean {
  const normalized = word.toUpperCase().trim();
  return acceptedGuesses.some(w => w.toUpperCase() === normalized);
}

export function getWordHash(word: string): string {
  return crypto
    .createHash('sha256')
    .update(word.toUpperCase())
    .digest('hex')
    .substring(0, 16);
}

export function evaluateGuess(
  guess: string,
  answer: string
): GuessResult {
  const normalizedGuess = guess.toUpperCase();
  const normalizedAnswer = answer.toUpperCase();

  if (normalizedGuess.length !== 5) {
    return {
      feedback: [],
      isValidWord: false,
      isGameOver: false,
      won: false,
    };
  }

  if (!validateWord(normalizedGuess)) {
    return {
      feedback: [],
      isValidWord: false,
      isGameOver: false,
      won: false,
    };
  }

  const feedback: LetterFeedback[] = [];
  const answerLetters = normalizedAnswer.split('');
  const guessLetters = normalizedGuess.split('');
  const used: boolean[] = new Array(5).fill(false);

  // First pass: mark correct positions
  for (let i = 0; i < 5; i++) {
    if (guessLetters[i] === answerLetters[i]) {
      feedback[i] = 'correct';
      used[i] = true;
    }
  }

  // Second pass: mark present but wrong position
  for (let i = 0; i < 5; i++) {
    if (feedback[i] === 'correct') continue;

    let found = false;
    for (let j = 0; j < 5; j++) {
      if (!used[j] && guessLetters[i] === answerLetters[j]) {
        feedback[i] = 'present';
        used[j] = true;
        found = true;
        break;
      }
    }

    if (!found) {
      feedback[i] = 'absent';
    }
  }

  const won = normalizedGuess === normalizedAnswer;

  return {
    feedback,
    isValidWord: true,
    isGameOver: won,
    won,
  };
}
```

**Step 2: Write tests**

Create `lib/game.test.ts`:

```typescript
import { evaluateGuess, validateWord, getWordHash } from './game';

describe('Game Logic', () => {
  describe('validateWord', () => {
    it('validates accepted 5-letter words', () => {
      expect(validateWord('PIZZA')).toBe(true);
      expect(validateWord('pizza')).toBe(true);
    });

    it('rejects non-accepted words', () => {
      expect(validateWord('ZZZZZ')).toBe(false);
      expect(validateWord('ABCDE')).toBe(false);
    });

    it('rejects wrong length', () => {
      expect(validateWord('PIZZA1')).toBe(false);
      expect(validateWord('PIZA')).toBe(false);
    });
  });

  describe('evaluateGuess', () => {
    it('marks correct positions as correct', () => {
      const result = evaluateGuess('PIZZA', 'PIZZA');
      expect(result.feedback).toEqual(['correct', 'correct', 'correct', 'correct', 'correct']);
      expect(result.won).toBe(true);
    });

    it('marks wrong positions as present', () => {
      const result = evaluateGuess('PRATO', 'PORTA');
      expect(result.feedback[0]).toBe('correct'); // P
      expect(result.feedback[1]).toBe('present'); // R (present but wrong position)
      expect(result.isValidWord).toBe(true);
    });

    it('marks absent letters', () => {
      const result = evaluateGuess('PIZZA', 'LIVRO');
      expect(result.feedback).toContain('absent');
      expect(result.won).toBe(false);
    });

    it('rejects invalid words', () => {
      const result = evaluateGuess('ZZZZZ', 'PIZZA');
      expect(result.isValidWord).toBe(false);
      expect(result.feedback.length).toBe(0);
    });
  });

  describe('getWordHash', () => {
    it('generates consistent hash', () => {
      const hash1 = getWordHash('PIZZA');
      const hash2 = getWordHash('pizza');
      expect(hash1).toBe(hash2);
      expect(hash1.length).toBeGreaterThan(0);
    });
  });
});
```

**Step 3: Create Jest setup file**

Create `jest.setup.js`:

```javascript
import '@testing-library/jest-dom'
```

**Step 4: Update Jest config for TypeScript tests**

Create/Modify `jest.config.js`:

```javascript
const nextJest = require('next/jest')

const createJestConfig = nextJest({
  dir: './',
})

const customJestConfig = {
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  testEnvironment: 'jest-environment-node',
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
  },
  testMatch: [
    '**/__tests__/**/*.[jt]s?(x)',
    '**/?(*.)+(spec|test).[jt]s?(x)',
  ],
  collectCoverageFrom: [
    'app/**/*.{js,jsx,ts,tsx}',
    'lib/**/*.{js,jsx,ts,tsx}',
    'components/**/*.{js,jsx,ts,tsx}',
    '!**/*.d.ts',
    '!**/node_modules/**',
  ],
}

module.exports = createJestConfig(customJestConfig)
```

**Step 5: Run tests**

```bash
npm test -- lib/game.test.ts
```

Expected: All tests pass

**Step 6: Commit**

```bash
git add lib/game.ts lib/game.test.ts jest.config.js jest.setup.js
git commit -m "feat: implement game logic with word validation and guess evaluation"
```

---

### Task 7: Create API route for today's word

**Files:**
- Create: `app/api/game/today/route.ts`

**Step 1: Write API endpoint**

Create `app/api/game/today/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getWordHash } from '@/lib/game';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const db = getDb();
    const today = new Date().toISOString().split('T')[0];

    // Get today's word
    const dayWord = db
      .prepare('SELECT word FROM daily_words WHERE word_date = ?')
      .get(today) as { word: string } | undefined;

    if (!dayWord) {
      return NextResponse.json(
        { error: 'No word for today' },
        { status: 404 }
      );
    }

    // Get user session if logged in
    const session = await getServerSession(authOptions);
    let userStats = null;

    if (session?.user) {
      const user = db
        .prepare('SELECT id FROM users WHERE github_id = ?')
        .get(session.user.id) as { id: number } | undefined;

      if (user) {
        // Get user stats
        const results = db
          .prepare(
            'SELECT result, attempts_used FROM game_results WHERE user_id = ? AND game_date = ?'
          )
          .get(user.id, today) as
          | { result: string; attempts_used: number | null }
          | undefined;

        if (results) {
          userStats = {
            played: true,
            result: results.result,
            attemptsUsed: results.attempts_used,
          };
        }
      }
    }

    return NextResponse.json({
      wordHash: getWordHash(dayWord.word),
      gameDate: today,
      userStats,
    });
  } catch (error) {
    console.error('Error getting today word:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
```

**Step 2: Test endpoint with curl**

```bash
curl http://localhost:3000/api/game/today
```

Expected: JSON with `wordHash`, `gameDate`, `userStats: null`

**Step 3: Commit**

```bash
git add app/api/game/today/route.ts
git commit -m "feat: create API endpoint for today's word"
```

---

### Task 8: Create API route for guess validation

**Files:**
- Create: `app/api/game/guess/route.ts`

**Step 1: Write guess validation endpoint**

Create `app/api/game/guess/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { evaluateGuess } from '@/lib/game';
import { z } from 'zod';

const guessSchema = z.object({
  guess: z.string().length(5).toUpperCase(),
  gameDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { guess, gameDate } = guessSchema.parse(body);

    const db = getDb();

    // Get today's word (must be exact date match to prevent cheating)
    const todayWord = db
      .prepare('SELECT word FROM daily_words WHERE word_date = ?')
      .get(gameDate) as { word: string } | undefined;

    if (!todayWord) {
      return NextResponse.json(
        { error: 'Invalid game date' },
        { status: 400 }
      );
    }

    // Evaluate guess
    const result = evaluateGuess(guess, todayWord.word);

    if (!result.isValidWord) {
      return NextResponse.json(
        { error: 'Not a valid word' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      feedback: result.feedback,
      gameOver: result.isGameOver,
      won: result.won,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request', issues: error.issues },
        { status: 400 }
      );
    }

    console.error('Error validating guess:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
```

**Step 2: Test endpoint**

```bash
curl -X POST http://localhost:3000/api/game/guess \
  -H "Content-Type: application/json" \
  -d '{"guess":"PIZZA","gameDate":"2026-01-19"}'
```

Expected: JSON with `feedback` array, `gameOver`, `won`

**Step 3: Commit**

```bash
git add app/api/game/guess/route.ts
git commit -m "feat: create API endpoint for guess validation"
```

---

## Phase 3: Virtual Keyboard UI

### Task 9: Create Fluid Keys keyboard component

**Files:**
- Create: `components/fluid-keyboard.tsx`

**Step 1: Build virtual keyboard component**

Create `components/fluid-keyboard.tsx`:

```typescript
'use client';

import React, { useCallback } from 'react';
import { Backspace, Return } from 'lucide-react';
import clsx from 'clsx';

export type LetterFeedback = 'correct' | 'present' | 'absent';

interface FluidKeyboardProps {
  onLetterClick: (letter: string) => void;
  onBackspace: () => void;
  onEnter: () => void;
  letterStates?: Record<string, LetterFeedback>;
  disabled?: boolean;
}

const ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
];

const PORTUGUESE_ACCENTS: Record<string, string[]> = {
  'A': ['À', 'Á', 'Â', 'Ã'],
  'E': ['É', 'Ê'],
  'O': ['Ó', 'Ô'],
  'C': ['Ç'],
  'U': ['Ú'],
};

export function FluidKeyboard({
  onLetterClick,
  onBackspace,
  onEnter,
  letterStates = {},
  disabled = false,
}: FluidKeyboardProps) {
  const getFeedbackClass = useCallback((letter: string) => {
    const state = letterStates[letter.toUpperCase()];
    switch (state) {
      case 'correct':
        return 'bg-emerald-500 hover:bg-emerald-600 ring-emerald-400';
      case 'present':
        return 'bg-yellow-500 hover:bg-yellow-600 ring-yellow-400';
      case 'absent':
        return 'bg-gray-600 hover:bg-gray-700 ring-gray-500 text-gray-300';
      default:
        return 'bg-gradient-to-b from-indigo-700 to-purple-800 hover:from-indigo-600 hover:to-purple-700 ring-indigo-500';
    }
  }, [letterStates]);

  const KeyButton = ({
    letter,
    onClick,
    className = '',
  }: {
    letter: string;
    onClick: () => void;
    className?: string;
  }) => {
    const [showAccents, setShowAccents] = React.useState(false);
    const accents = PORTUGUESE_ACCENTS[letter] || [];

    return (
      <div className="relative">
        <button
          onClick={onClick}
          disabled={disabled}
          onLongPress={(e: any) => {
            if (accents.length > 0) {
              setShowAccents(!showAccents);
              e.preventDefault();
            }
          }}
          className={clsx(
            'h-12 w-12 sm:h-14 sm:w-14 rounded-lg font-semibold text-white',
            'shadow-lg ring-2 transition-all duration-75',
            'active:scale-95 active:shadow-md',
            'disabled:opacity-50 disabled:cursor-not-allowed',
            'flex items-center justify-center',
            getFeedbackClass(letter),
            className
          )}
          aria-label={letter}
        >
          {letter}
        </button>

        {/* Accent menu (optional long-press feature) */}
        {showAccents && accents.length > 0 && (
          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 rounded-lg bg-gray-900 shadow-xl ring-2 ring-indigo-500 p-1 flex gap-1 z-50">
            {accents.map((accent) => (
              <button
                key={accent}
                onClick={() => {
                  onLetterClick(accent);
                  setShowAccents(false);
                }}
                disabled={disabled}
                className="h-10 w-10 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm active:scale-95 transition-all"
              >
                {accent}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="w-full max-w-2xl mx-auto px-2 py-4 sm:py-6 space-y-2">
      {/* Row 1 */}
      <div className="flex justify-center gap-1 sm:gap-1.5">
        {ROWS[0].map((letter) => (
          <KeyButton
            key={letter}
            letter={letter}
            onClick={() => onLetterClick(letter)}
          />
        ))}
      </div>

      {/* Row 2 - offset */}
      <div className="flex justify-center gap-1 sm:gap-1.5 pl-4">
        {ROWS[1].map((letter) => (
          <KeyButton
            key={letter}
            letter={letter}
            onClick={() => onLetterClick(letter)}
          />
        ))}
      </div>

      {/* Row 3 - with action buttons */}
      <div className="flex justify-center gap-1 sm:gap-1.5">
        <button
          onClick={onEnter}
          disabled={disabled}
          className={clsx(
            'flex-1 max-w-[80px] h-12 sm:h-14 rounded-lg font-semibold text-white',
            'shadow-lg ring-2 transition-all duration-75',
            'active:scale-95 active:shadow-md',
            'disabled:opacity-50 disabled:cursor-not-allowed',
            'flex items-center justify-center gap-2',
            'bg-gradient-to-b from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 ring-emerald-500'
          )}
          aria-label="Enter"
        >
          <Return size={20} />
          <span className="hidden sm:inline text-sm">ENTER</span>
        </button>

        {ROWS[2].map((letter) => (
          <KeyButton
            key={letter}
            letter={letter}
            onClick={() => onLetterClick(letter)}
          />
        ))}

        <button
          onClick={onBackspace}
          disabled={disabled}
          className={clsx(
            'flex-1 max-w-[80px] h-12 sm:h-14 rounded-lg font-semibold text-white',
            'shadow-lg ring-2 transition-all duration-75',
            'active:scale-95 active:shadow-md',
            'disabled:opacity-50 disabled:cursor-not-allowed',
            'flex items-center justify-center',
            'bg-gradient-to-b from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 ring-red-500'
          )}
          aria-label="Backspace"
        >
          <Backspace size={20} />
        </button>
      </div>
    </div>
  );
}
```

**Step 2: Create component test**

Create `components/fluid-keyboard.test.tsx`:

```typescript
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { FluidKeyboard } from './fluid-keyboard';

describe('FluidKeyboard', () => {
  it('renders all letter keys', () => {
    render(
      <FluidKeyboard
        onLetterClick={jest.fn()}
        onBackspace={jest.fn()}
        onEnter={jest.fn()}
      />
    );

    expect(screen.getByLabelText('Q')).toBeInTheDocument();
    expect(screen.getByLabelText('Z')).toBeInTheDocument();
    expect(screen.getByLabelText('P')).toBeInTheDocument();
  });

  it('calls onLetterClick when letter is clicked', () => {
    const onLetterClick = jest.fn();
    render(
      <FluidKeyboard
        onLetterClick={onLetterClick}
        onBackspace={jest.fn()}
        onEnter={jest.fn()}
      />
    );

    fireEvent.click(screen.getByLabelText('A'));
    expect(onLetterClick).toHaveBeenCalledWith('A');
  });

  it('calls onBackspace when backspace button is clicked', () => {
    const onBackspace = jest.fn();
    render(
      <FluidKeyboard
        onLetterClick={jest.fn()}
        onBackspace={onBackspace}
        onEnter={jest.fn()}
      />
    );

    fireEvent.click(screen.getByLabelText('Backspace'));
    expect(onBackspace).toHaveBeenCalled();
  });

  it('calls onEnter when enter button is clicked', () => {
    const onEnter = jest.fn();
    render(
      <FluidKeyboard
        onLetterClick={jest.fn()}
        onBackspace={jest.fn()}
        onEnter={onEnter}
      />
    );

    fireEvent.click(screen.getByLabelText('Enter'));
    expect(onEnter).toHaveBeenCalled();
  });

  it('applies correct feedback colors', () => {
    const letterStates = {
      'A': 'correct',
      'B': 'present',
      'C': 'absent',
    };

    render(
      <FluidKeyboard
        onLetterClick={jest.fn()}
        onBackspace={jest.fn()}
        onEnter={jest.fn()}
        letterStates={letterStates}
      />
    );

    expect(screen.getByLabelText('A')).toHaveClass('bg-emerald-500');
    expect(screen.getByLabelText('B')).toHaveClass('bg-yellow-500');
    expect(screen.getByLabelText('C')).toHaveClass('bg-gray-600');
  });

  it('disables all keys when disabled prop is true', () => {
    render(
      <FluidKeyboard
        onLetterClick={jest.fn()}
        onBackspace={jest.fn()}
        onEnter={jest.fn()}
        disabled={true}
      />
    );

    expect(screen.getByLabelText('A')).toBeDisabled();
    expect(screen.getByLabelText('Backspace')).toBeDisabled();
    expect(screen.getByLabelText('Enter')).toBeDisabled();
  });
});
```

**Step 3: Run component tests**

```bash
npm test -- components/fluid-keyboard.test.tsx
```

Expected: All tests pass

**Step 4: Commit**

```bash
git add components/fluid-keyboard.tsx components/fluid-keyboard.test.tsx
git commit -m "feat: create Fluid Keys virtual keyboard component with accents support"
```

---

### Task 10: Integrate keyboard into Rows component

**Files:**
- Modify: `src/components/rows.tsx`

**Step 1: Read current Rows component**

```bash
cat src/components/rows.tsx | head -50
```

Expected: Current component implementation

**Step 2: Update Rows to use FluidKeyboard**

*(Specific changes depend on current rows.tsx structure - will be adapted based on review)*

Reference approach:
- Import FluidKeyboard component
- Replace or complement physical keyboard input
- Pass letter states to keyboard
- Handle keyboard callbacks

**Step 3: Test integration**

```bash
npm run build
```

Expected: Build succeeds

**Step 4: Commit**

```bash
git add src/components/rows.tsx
git commit -m "feat: integrate Fluid Keys keyboard into game component"
```

---

## Phase 4: Stats & Social Features

### Task 11: Create stats API endpoint

**Files:**
- Create: `app/api/stats/route.ts`

**Step 1: Build stats endpoint**

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { getDb } from '@/lib/db';

export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  try {
    const db = getDb();

    const user = db
      .prepare('SELECT id FROM users WHERE github_id = ?')
      .get(session.user.id) as { id: number } | undefined;

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    const results = db
      .prepare('SELECT result, game_date FROM game_results WHERE user_id = ? ORDER BY game_date DESC')
      .all(user.id) as Array<{ result: string; game_date: string }>;

    // Calculate stats
    const totalGames = results.length;
    const wins = results.filter(r => r.result === 'win').length;
    const winPercentage = totalGames > 0 ? Math.round((wins / totalGames) * 100) : 0;

    // Calculate streak
    let currentStreak = 0;
    let bestStreak = 0;
    let streak = 0;

    const sortedByDate = [...results].reverse();
    const today = new Date().toISOString().split('T')[0];
    let expectedDate = today;

    for (const result of sortedByDate) {
      if (result.game_date === expectedDate && result.result === 'win') {
        streak++;
        currentStreak = streak;
      } else if (result.result === 'win') {
        streak = 1;
        currentStreak = 1;
      } else {
        streak = 0;
      }

      bestStreak = Math.max(bestStreak, streak);
      const date = new Date(expectedDate);
      date.setDate(date.getDate() - 1);
      expectedDate = date.toISOString().split('T')[0];
    }

    return NextResponse.json({
      totalGames,
      wins,
      losses: totalGames - wins,
      winPercentage,
      currentStreak,
      bestStreak,
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
```

**Step 2: Test stats endpoint**

```bash
# After authentication:
curl -H "Cookie: next-auth.session-token=..." http://localhost:3000/api/stats
```

Expected: JSON with stats object

**Step 3: Commit**

```bash
git add app/api/stats/route.ts
git commit -m "feat: create user stats API endpoint"
```

---

### Task 12: Create result submission endpoint

**Files:**
- Create: `app/api/game/submit/route.ts`

**Step 1: Build submission endpoint with signed tokens**

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { getDb } from '@/lib/db';
import jwt from 'jsonwebtoken';
import { z } from 'zod';

const submitSchema = z.object({
  result: z.enum(['win', 'loss']),
  attemptsUsed: z.number().min(1).max(6).optional(),
  guesses: z.array(z.string()),
  gameDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const { result, attemptsUsed, guesses, gameDate } = submitSchema.parse(body);

    const db = getDb();

    // Get user
    const user = db
      .prepare('SELECT id FROM users WHERE github_id = ?')
      .get(session.user.id) as { id: number } | undefined;

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Check if already submitted today
    const existing = db
      .prepare('SELECT id FROM game_results WHERE user_id = ? AND game_date = ?')
      .get(user.id, gameDate);

    if (existing) {
      return NextResponse.json(
        { error: 'Already submitted for this day' },
        { status: 400 }
      );
    }

    // Insert result
    const insertResult = db
      .prepare(
        'INSERT INTO game_results (user_id, game_date, guesses, result, attempts_used) VALUES (?, ?, ?, ?, ?)'
      )
      .run(
        user.id,
        gameDate,
        JSON.stringify(guesses),
        result,
        result === 'win' ? attemptsUsed : null
      );

    // Generate signed share token
    const shareToken = jwt.sign(
      {
        userId: user.id,
        resultId: insertResult.lastInsertRowid,
        gameDate,
        result,
      },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: '365d' }
    );

    return NextResponse.json({
      success: true,
      shareToken,
      resultId: insertResult.lastInsertRowid,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request', issues: error.issues },
        { status: 400 }
      );
    }

    console.error('Error submitting result:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
```

**Step 2: Test submission**

```bash
curl -X POST http://localhost:3000/api/game/submit \
  -H "Content-Type: application/json" \
  -H "Cookie: next-auth.session-token=..." \
  -d '{
    "result":"win",
    "attemptsUsed":3,
    "guesses":["PIZZA","PRATO","PORTA"],
    "gameDate":"2026-01-19"
  }'
```

Expected: JSON with shareToken

**Step 3: Commit**

```bash
git add app/api/game/submit/route.ts
git commit -m "feat: create result submission endpoint with signed share tokens"
```

---

### Task 13: Create leaderboard API endpoint

**Files:**
- Create: `app/api/leaderboard/route.ts`

**Step 1: Build leaderboard endpoint**

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const db = getDb();
    const type = request.nextUrl.searchParams.get('type') || 'streak';

    if (type === 'streak') {
      // Top by current streak
      const leaderboard = db
        .prepare(`
          WITH user_results AS (
            SELECT
              u.id,
              u.username,
              gr.game_date,
              gr.result,
              ROW_NUMBER() OVER (PARTITION BY u.id ORDER BY gr.game_date DESC) as rn
            FROM users u
            LEFT JOIN game_results gr ON u.id = gr.user_id
          ),
          streaks AS (
            SELECT
              u.id,
              u.username,
              COUNT(*) as current_streak
            FROM users u
            LEFT JOIN game_results gr ON u.id = gr.user_id
            WHERE gr.result = 'win'
            GROUP BY u.id
            ORDER BY current_streak DESC
            LIMIT 10
          )
          SELECT * FROM streaks
        `)
        .all();

      return NextResponse.json({ leaderboard, type: 'streak' });
    } else if (type === 'wins') {
      // Top by total wins
      const leaderboard = db
        .prepare(`
          SELECT
            u.id,
            u.username,
            COUNT(CASE WHEN gr.result = 'win' THEN 1 END) as wins,
            COUNT(gr.id) as total_games
          FROM users u
          LEFT JOIN game_results gr ON u.id = gr.user_id
          GROUP BY u.id
          ORDER BY wins DESC
          LIMIT 10
        `)
        .all();

      return NextResponse.json({ leaderboard, type: 'wins' });
    }

    return NextResponse.json(
      { error: 'Invalid leaderboard type' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Error fetching leaderboard:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
```

**Step 2: Test leaderboard**

```bash
curl 'http://localhost:3000/api/leaderboard?type=streak'
```

Expected: JSON array of top players

**Step 3: Commit**

```bash
git add app/api/leaderboard/route.ts
git commit -m "feat: create leaderboard API endpoint (streak and wins)"
```

---

## Phase 5: Integration & Completion

### Task 14: Update Home page to use new APIs

**Files:**
- Modify: `src/app/(routes)/page.tsx`

**Step 1: Integrate all new features**

Update to:
- Call `/api/game/today` to get daily word
- Use new game validation logic
- Display stats when logged in
- Integrate FluidKeyboard
- Call `/api/game/submit` on game end
- Show share button with signed token

**Step 2: Test full game flow**

- Load page
- Type guesses using keyboard
- Win a game
- Check stats appear
- Share result

**Step 3: Commit**

```bash
git add src/app/(routes)/page.tsx
git commit -m "feat: integrate backend APIs and new UI into game flow"
```

---

### Task 15: Add result sharing/verification page

**Files:**
- Create: `app/results/[token]/page.tsx`

**Step 1: Create shareable result page**

```typescript
'use client';

import { useState, useEffect } from 'react';
import jwt from 'jsonwebtoken';

export default function ResultPage({ params }: { params: { token: string } }) {
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    try {
      const decoded = jwt.verify(
        params.token,
        process.env.NEXT_PUBLIC_JWT_SECRET || 'secret'
      ) as any;
      setResult(decoded);
    } catch {
      setError('Invalid or expired result');
    }
  }, [params.token]);

  if (error) return <div className="p-4 text-red-500">{error}</div>;
  if (!result) return <div>Loading...</div>;

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-indigo-900 via-purple-900 to-violet-900 px-4">
      <div className="space-y-6 text-center">
        <h1 className="text-4xl font-bold text-white">Result Verified ✓</h1>
        <p className="text-2xl text-indigo-100">
          {result.result === 'win' ? '🎉 Won!' : '😢 Lost'}
        </p>
        <p className="text-lg text-indigo-200">
          Date: {result.gameDate}
        </p>
      </div>
    </div>
  );
}
```

**Step 2: Test sharing**

Generate a share link from a submitted result and verify it works

**Step 3: Commit**

```bash
git add app/results/[token]/page.tsx
git commit -m "feat: add verified result sharing page"
```

---

### Task 16: Final testing and polish

**Step 1: Test complete flow end-to-end**

- [ ] Sign up with GitHub
- [ ] Play a game using keyboard
- [ ] Win and submit result
- [ ] Check personal stats
- [ ] Share result link (verify works)
- [ ] Check leaderboard
- [ ] Test on mobile (keyboard responsive)

**Step 2: Run all tests**

```bash
npm test
npm run build
```

Expected: All passing, no errors

**Step 3: Performance check**

```bash
npm run build
```

Check bundle size is reasonable

**Step 4: Final commit**

```bash
git add .
git commit -m "test: verify all features working end-to-end"
```

---

## Execution Checklist

- [ ] Phase 1: Backend infrastructure (tasks 1-4)
- [ ] Phase 2: Game logic & validation (tasks 5-8)
- [ ] Phase 3: Virtual keyboard UI (tasks 9-10)
- [ ] Phase 4: Stats & social (tasks 11-13)
- [ ] Phase 5: Integration (tasks 14-16)

---

## Success Criteria

✓ Mobile keyboard works smoothly without native keyboard
✓ All answers are everyday 5-letter Portuguese words
✓ Impossible to cheat (server validates everything)
✓ Stats and leaderboards are trustworthy
✓ UI feels polished and original
✓ All tests pass
✓ Ready for deployment

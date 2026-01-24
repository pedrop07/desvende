# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Desvende is a Brazilian Portuguese Wordle clone - a daily word guessing game where players have 6 attempts to discover a 5-letter Portuguese word.

## Commands

```bash
npm run dev      # Start development server (port 3000)
npm run build    # Production build
npm run lint     # ESLint check
```

## Architecture

**Stack:** Next.js 13.4 (App Router) + React 18 + TypeScript + Tailwind CSS + SQLite

### Directory Structure

```
src/
├── app/                # Next.js App Router
│   ├── api/auth/       # NextAuth.js API routes
│   ├── signin/         # Sign-in page
│   └── (routes)/       # Main game page
├── components/         # React components (rows.tsx is core game logic)
├── constants/          # Word lists (possible answers, accepted words)
├── types/              # TypeScript interfaces
└── utils/              # Helpers (word generation, validation, accents)

lib/                    # Backend utilities
├── auth.ts             # NextAuth configuration
├── db.ts               # SQLite connection
└── db/schema.sql       # Database schema

constants/              # Root-level word lists
```

### Authentication

- GitHub OAuth via NextAuth.js v4
- Database user ID stored in JWT token (not GitHub ID)
- Sign-in callback uses `INSERT OR IGNORE` to handle race conditions

### Database (SQLite)

Three tables: `users`, `daily_words`, `game_results`
- WAL mode enabled
- Foreign keys enforced
- Indexed on user_id, game_date, word_date

### Game Logic

- Daily word is deterministic based on date hash (see `generateAnswer.ts`)
- Letter states: correct (green), present (yellow), absent (gray)
- Portuguese accent normalization via `removeAccents()`
- Two word lists: `possible-answers.ts` (daily pool) and `accepted-answers.ts` (valid inputs)

## Code Style

**Formatter (Biome):**
- Tab indentation, 120-char line width, double quotes

**TypeScript:**
- `any` type is forbidden - use proper types or `unknown`
- Path alias: `@/*` → `./src/*`

**Commits:**
- Format: `type: description` (feat, fix, chore, docs, refactor)
- Include `Co-Authored-By` when AI-assisted

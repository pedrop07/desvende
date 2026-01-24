# Client-Side Stats System Design

## Overview

Remove all backend infrastructure (database, authentication) and implement a client-side statistics system with a modern, sleek UI.

## What's Being Removed

### Files to Delete
- `lib/` directory (auth.ts, db.ts, db/schema.sql)
- `src/app/api/` directory (NextAuth routes)
- `src/app/signin/` directory (sign-in page)
- `src/types/next-auth.d.ts`
- `src/components/result.tsx` (functionality merged into stats modal)

### Dependencies to Remove
- `next-auth`
- `better-sqlite3`
- `@types/better-sqlite3`

## Client-Side Stats System

### Data Model

```typescript
// localStorage key: @desvende:stats
interface GameStats {
  gamesPlayed: number;
  gamesWon: number;
  currentStreak: number;
  maxStreak: number;
  lastPlayedDate: string; // ISO date "YYYY-MM-DD"
}
```

### Streak Logic
- **Win**: Streak continues if last played was yesterday, otherwise starts at 1
- **Loss**: Streak resets to 0
- **Skip a day**: Streak resets on next play

### Stats Update Flow
1. Game ends (win or loss)
2. Load stats from localStorage
3. Calculate new streak based on `lastPlayedDate`
4. Update all stats
5. Save to localStorage
6. Display stats modal

## UI Design

### Stats Modal (Dark & Sleek)
- **Glassmorphism**: `backdrop-blur-xl bg-white/10` with subtle border
- **Gradient accent**: Purple to blue on top edge
- **Animation**: Smooth fade + scale on open/close
- **Layout**: 2x2 grid for stats
  - Games Played | Win %
  - Current Streak | Max Streak
- **Typography**: Large gradient numbers, muted gray labels
- **Celebration**: Confetti animation on wins (canvas-confetti)
- **Countdown**: "Next word in" timer at bottom
- **Game result**: Win/loss message at top, answer revealed on loss

### Header Changes
- Stats icon button (chart/trophy)
- Opens modal on click
- Subtle pulse animation when stats update

## Implementation

### New Files
- `src/components/stats-modal.tsx` - Glassmorphism modal with stats display
- `src/utils/stats.ts` - Stats logic (load, save, update, streak calculation)
- `src/types/stats.ts` - TypeScript interfaces

### Files to Modify
- `src/components/rows.tsx` - Trigger stats update on game end
- `src/components/header.tsx` - Add stats button
- `src/app/(routes)/page.tsx` - Manage modal state
- `src/app/layout.tsx` - Remove auth wrappers
- `package.json` - Update dependencies

### Dependencies to Add
- `canvas-confetti` - Confetti animation for wins

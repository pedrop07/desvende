# Desvende Enhancements Design
**Date:** 2026-01-19
**Status:** Approved

## Overview
Design for comprehensive UX, social features, and security enhancements to Desvende (Portuguese Wordle). Includes backend architecture, simplified word lists, mobile optimization, and anti-cheat measures.

---

## 1. Architecture Overview

### Frontend (Client)
- Game UI remains in React components
- Calls Next.js API routes to validate guesses, submit results, fetch leaderboards
- localStorage caches today's word (for offline play, not trusted for leaderboards)

### Backend (Next.js API Routes)
- `GET /api/game/today` - Returns today's word (hashed for client validation), user stats if logged in
- `POST /api/game/guess` - Validates guess, checks against actual answer, returns feedback
- `POST /api/game/submit` - Records final result (win/loss) to database
- `GET /api/stats` - User's personal stats (streak, wins, games played)
- `GET /api/leaderboard` - Top players by streak or wins
- `POST /api/auth/login` - GitHub OAuth authentication

### Database
- Simple, secure storage of users, game results, daily words
- SQLite or PostgreSQL (scalable option)

---

## 2. Database Schema

### Users Table
```
- id (primary key)
- github_id (unique identifier from OAuth)
- username (display name)
- created_at
- updated_at
```

### Game Results Table
```
- id (primary key)
- user_id (foreign key to Users)
- game_date (YYYY-MM-DD, which day they played)
- guesses (JSON array of 6 guesses - what user typed)
- result (win/loss)
- attempts_used (1-6, or null if loss)
- created_at
```

### Daily Words Table
```
- id (primary key)
- word_date (YYYY-MM-DD)
- word (5-letter everyday Portuguese word)
- created_at
```

### Computed User Stats
- Current streak (consecutive days won)
- Total wins
- Total games played
- Win percentage
- Best streak (all-time)

---

## 3. Word List & Authentication

### Everyday Portuguese 5-Letter Words
- **Strictly 5 letters** (critical for game mechanics)
- ~300-500 common, everyday words curated for Brazilian Portuguese speakers
- Examples: "pizza," "carro," "livro," "escola," "amigo," "tempo," "prato," "água"
- Source from Portuguese frequency dictionaries, filter for "everyday" vocabulary
- Store in database, rotate through year-round

### Authentication
- **GitHub OAuth** for quick, frictionless onboarding
- No passwords needed, prevents duplicate accounts
- Users can play anonymously, but stats/leaderboards require login
- Optional: email fallback if needed

---

## 4. Game Flow & Security

### Game Flow with Server Validation

1. **Player opens game:**
   - Client calls `GET /api/game/today`
   - Server returns: `{ wordHash, gameDate, userStats (if logged in) }`
   - Client caches wordHash locally for offline play

2. **Player guesses a word:**
   - Client validates: is it 5 letters? (instant feedback)
   - Client calls `POST /api/game/guess` with `{ guess, gameDate }`
   - Server validates: is it a real Portuguese word? Does it match today's answer?
   - Server returns: `{ feedback: [green, yellow, red, ...], gameOver: false/true }`
   - Client displays colored feedback

3. **Player wins or loses:**
   - Client calls `POST /api/game/submit` with `{ result, attempts, guesses, gameDate }`
   - Server validates: hasn't user already submitted today? Are guesses real words?
   - Server stores result to database, computes updated stats
   - Server returns: `{ stats, shareToken }` (token proves result is real)

4. **Player shares result:**
   - Client generates shareable link: `desvende.com/results/{shareToken}`
   - Others view emoji-block grid with verification that result is authentic

### Anti-Cheat Measures
- Server rejects duplicate submissions per user per day
- Guesses validated as real Portuguese words (server-side list check)
- Submit validation prevents fake high scores
- Leaderboards built from verified database results only
- Signed tokens prevent result tampering

---

## 5. Mobile UX Enhancements

### Layout
- Responsive grid: scales game board to fit 90% of screen width
- Portrait-first design (scales gracefully to tablet/desktop)
- Single column layout on mobile: header → game board → keyboard
- High contrast colors work in sunlight

### Touch Interactions
- Tap letters to input (in addition to keyboard)
- Swipe left to delete (alternative to backspace)
- Tap Enter zone to submit guess
- Haptic feedback on valid/invalid guesses (vibration on supported devices)
- Larger touch targets (minimum 44px for accessibility)

### Keyboard Handling
- Native mobile keyboard optional (can disable autocorrect)
- Virtual on-screen keyboard always visible
- Works offline with cached word

---

## 6. Original Virtual Keyboard UI - "Fluid Keys"

### Design Approach
Modern, flowing aesthetic distinct from Wordle:
- **Portuguese ABNT2 keyboard layout** (natural for Brazilian users)
- Slightly curved rows flowing inward (not rigid grid)
- Soft shadows and subtle 3D depth effects
- Subtle spacing increase toward edges

### Visual Styling
- **Keys:** Gradient background (dark indigo to deep purple) matching app theme
- **Letters:** Crisp white text, larger font for legibility
- **Hover state:** Key glows with violet accent color, lifts up slightly
- **Active state:** Key shows feedback color (green/yellow/red based on guess)
- **Special keys (Backspace, Enter):** Slightly wider, distinct styling

### Interactions
- **Tap feedback:** Key compresses briefly with haptic pulse on mobile
- **Letter status:** Used letters fade or change color (green = correct, yellow = wrong, gray = not in word)
- **Enter key:** Expands on final letter typed
- **Transitions:** Smooth animations between all states

### Mobile Features
- Sticky positioning at bottom (visible while scrolling)
- Won't hide behind native mobile keyboard
- Touchable area: minimum 44px per key
- Accented letter support: long-press for variants (ã, é, ç)

---

## 7. Social Features (Incremental)

### Phase 1: Stats Tracking
- Personal daily streak counter
- Win/loss history per user
- Win percentage display
- Best streak all-time

### Phase 2: Result Sharing
- Emoji-block grid (like traditional Wordle)
- Shareable link with verified result token
- Copy-to-clipboard functionality

### Phase 3: Leaderboards
- Top 10 by current streak
- Top 10 by all-time streak
- Top 10 by win percentage
- Computed server-side only (can't be manipulated)

---

## Implementation Priority

1. **Backend setup:** Database schema, API routes, GitHub OAuth
2. **Word list:** Curated 5-letter everyday Portuguese words
3. **Server validation:** Secure game logic
4. **Virtual keyboard:** "Fluid Keys" UI component
5. **Stats tracking:** Personal stats APIs
6. **Result sharing:** Signed tokens for verification
7. **Leaderboards:** Computed stats views

---

## Success Criteria

- ✓ Mobile keyboard works smoothly (no native keyboard needed)
- ✓ All answers are everyday 5-letter Portuguese words
- ✓ Impossible to cheat (server validates everything)
- ✓ Stats and leaderboards are trustworthy
- ✓ UI feels original and polished, not a copy
- ✓ Social sharing drives repeat engagement

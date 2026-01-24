# Mobile Keyboard & Animations Design

## Overview

Add virtual keyboard for mobile, improve animations for better UX, make responsive, and add localStorage security.

## Virtual Keyboard

### Layout (QWERTY Brazilian)
```
Row 1: Q W E R T Y U I O P
Row 2: A S D F G H J K L ⌫
Row 3: Z X C V B N M [ENTER]
```

### Key States
- `unused` - Default gray/neutral
- `correct` - Green (letter in correct position)
- `present` - Yellow (letter exists but wrong position)
- `absent` - Dark gray (letter not in word)

Priority: `correct` > `present` > `absent`

## Animations

### Letter Tiles
- **Pop-in** - Typing scales tile (0.9 → 1.1 → 1.0)
- **Flip reveal** - On submit, tiles flip sequentially (100ms delay each)
- **Shake** - Invalid word triggers horizontal shake
- **Bounce** - Winning row bounces sequentially

### Keyboard
- **Press feedback** - Key scales to 0.95 on tap
- **Color transition** - 300ms smooth transition on state change

### Active Row
- Subtle glow/pulse effect

## Responsiveness

### Mobile (< 640px)
- Letter tiles: 48px × 48px
- Keyboard fixed at bottom
- Header: text-2xl
- Prevent zoom on double-tap

### Desktop (≥ 640px)
- Physical keyboard works
- Virtual keyboard visible
- Tiles: 56px × 56px (slightly smaller than original 77px for balance)

## LocalStorage Security

### Data Integrity
- SHA-256 hash stored with data
- Verified on load

### Validation Rules
- `gamesWon <= gamesPlayed`
- `currentStreak <= gamesPlayed`
- `maxStreak <= gamesPlayed`
- Attempts: exactly 5 uppercase letters, valid words only, max 6

### On Tampering
- Reset to safe defaults

## Files

### New
- `src/components/keyboard.tsx`

### Modified
- `src/components/rows.tsx` - Animations, letter states, responsive
- `src/components/header.tsx` - Responsive sizing
- `src/app/(routes)/page.tsx` - Layout, letter states
- `src/utils/stats.ts` - Integrity checks
- `src/app/globals.css` - Animation keyframes

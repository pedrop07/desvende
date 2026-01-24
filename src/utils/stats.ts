import type { GameStats } from "@/types/stats";

const STATS_KEY = "@desvende:stats";

// Simple hash function for integrity check
function simpleHash(data: string): string {
	let hash = 0;
	for (let i = 0; i < data.length; i++) {
		const char = data.charCodeAt(i);
		hash = (hash << 5) - hash + char;
		hash = hash & hash;
	}
	return Math.abs(hash).toString(36);
}

interface StoredStats extends GameStats {
	hash?: string;
}

function createStatsHash(stats: GameStats): string {
	const data = `${stats.gamesPlayed}:${stats.gamesWon}:${stats.currentStreak}:${stats.maxStreak}:${stats.lastPlayedDate}:desvende_stats_salt`;
	return simpleHash(data);
}

function validateStats(stats: StoredStats): boolean {
	// Check hash if present
	if (stats.hash) {
		const expectedHash = createStatsHash(stats);
		if (stats.hash !== expectedHash) {
			return false;
		}
	}

	// Validate types
	if (typeof stats.gamesPlayed !== "number" || stats.gamesPlayed < 0) return false;
	if (typeof stats.gamesWon !== "number" || stats.gamesWon < 0) return false;
	if (typeof stats.currentStreak !== "number" || stats.currentStreak < 0) return false;
	if (typeof stats.maxStreak !== "number" || stats.maxStreak < 0) return false;
	if (typeof stats.lastPlayedDate !== "string") return false;

	// Validate logical constraints
	if (stats.gamesWon > stats.gamesPlayed) return false;
	if (stats.currentStreak > stats.gamesPlayed) return false;
	if (stats.maxStreak > stats.gamesPlayed) return false;
	if (stats.currentStreak > stats.maxStreak) return false;

	// Validate date format if present
	if (stats.lastPlayedDate && !/^\d{4}-\d{2}-\d{2}$/.test(stats.lastPlayedDate)) {
		return false;
	}

	return true;
}

const getDefaultStats = (): GameStats => ({
	gamesPlayed: 0,
	gamesWon: 0,
	currentStreak: 0,
	maxStreak: 0,
	lastPlayedDate: "",
});

export const loadStats = (): GameStats => {
	if (typeof window === "undefined") return getDefaultStats();

	const stored = localStorage.getItem(STATS_KEY);
	if (!stored) return getDefaultStats();

	try {
		const parsed = JSON.parse(stored) as StoredStats;

		// Validate integrity
		if (!validateStats(parsed)) {
			localStorage.removeItem(STATS_KEY);
			return getDefaultStats();
		}

		return {
			gamesPlayed: parsed.gamesPlayed ?? 0,
			gamesWon: parsed.gamesWon ?? 0,
			currentStreak: parsed.currentStreak ?? 0,
			maxStreak: parsed.maxStreak ?? 0,
			lastPlayedDate: parsed.lastPlayedDate ?? "",
		};
	} catch {
		localStorage.removeItem(STATS_KEY);
		return getDefaultStats();
	}
};

export const saveStats = (stats: GameStats): void => {
	if (typeof window === "undefined") return;

	const storedStats: StoredStats = {
		...stats,
		hash: createStatsHash(stats),
	};

	localStorage.setItem(STATS_KEY, JSON.stringify(storedStats));
};

const getTodayDate = (): string => {
	return new Date().toISOString().split("T")[0];
};

const getYesterdayDate = (): string => {
	const yesterday = new Date();
	yesterday.setDate(yesterday.getDate() - 1);
	return yesterday.toISOString().split("T")[0];
};

export const updateStats = (won: boolean): GameStats => {
	const stats = loadStats();
	const today = getTodayDate();
	const yesterday = getYesterdayDate();

	// Already played today - don't update
	if (stats.lastPlayedDate === today) {
		return stats;
	}

	// Calculate new streak
	let newStreak: number;
	if (won) {
		if (stats.lastPlayedDate === yesterday) {
			// Consecutive day - continue streak
			newStreak = stats.currentStreak + 1;
		} else {
			// Skipped day(s) - start fresh
			newStreak = 1;
		}
	} else {
		// Lost - reset streak
		newStreak = 0;
	}

	const newStats: GameStats = {
		gamesPlayed: stats.gamesPlayed + 1,
		gamesWon: stats.gamesWon + (won ? 1 : 0),
		currentStreak: newStreak,
		maxStreak: Math.max(stats.maxStreak, newStreak),
		lastPlayedDate: today,
	};

	saveStats(newStats);
	return newStats;
};

export const getWinPercentage = (stats: GameStats): number => {
	if (stats.gamesPlayed === 0) return 0;
	return Math.round((stats.gamesWon / stats.gamesPlayed) * 100);
};

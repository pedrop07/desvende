import type { GameStats } from "@/types/stats";

const STATS_KEY = "@desvende:stats";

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
		const parsed = JSON.parse(stored) as GameStats;
		return {
			gamesPlayed: parsed.gamesPlayed ?? 0,
			gamesWon: parsed.gamesWon ?? 0,
			currentStreak: parsed.currentStreak ?? 0,
			maxStreak: parsed.maxStreak ?? 0,
			lastPlayedDate: parsed.lastPlayedDate ?? "",
		};
	} catch {
		return getDefaultStats();
	}
};

export const saveStats = (stats: GameStats): void => {
	if (typeof window === "undefined") return;
	localStorage.setItem(STATS_KEY, JSON.stringify(stats));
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

"use client";

import { Header } from "@/components/header";
import { Rows } from "@/components/rows";
import { StatsModal } from "@/components/stats-modal";
import { updateStats } from "@/utils/stats";
import { generateAnswer } from "@/utils/generateAnswer";
import { useCallback, useState } from "react";

export default function Home() {
	const answer = generateAnswer();
	const answerString = answer;
	const answerArray = answer?.split("");

	const [showStats, setShowStats] = useState(false);
	const [gameResult, setGameResult] = useState<{
		isFinished: boolean;
		isCorrect: boolean;
		answer: string;
	} | undefined>(undefined);

	const handleGameEnd = useCallback((isCorrect: boolean) => {
		updateStats(isCorrect);
		setGameResult({
			isFinished: true,
			isCorrect,
			answer: answerString,
		});
		setShowStats(true);
	}, [answerString]);

	const handleStatsClick = () => {
		setShowStats(true);
	};

	const handleCloseStats = () => {
		setShowStats(false);
	};

	return (
		<div>
			<Header onStatsClick={handleStatsClick} />
			<Rows answerArray={answerArray} answerString={answerString} onGameEnd={handleGameEnd} />
			<StatsModal isOpen={showStats} onClose={handleCloseStats} gameResult={gameResult} />
		</div>
	);
}

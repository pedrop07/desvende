"use client";

import { Header } from "@/components/header";
import { Keyboard } from "@/components/keyboard";
import { Rows } from "@/components/rows";
import { StatsModal } from "@/components/stats-modal";
import type { LetterStates } from "@/types/keyboard";
import { generateAnswer } from "@/utils/generateAnswer";
import { updateStats } from "@/utils/stats";
import { useCallback, useRef, useState } from "react";

export default function Home() {
	const answer = generateAnswer();
	const answerString = answer;
	const answerArray = answer?.split("");

	const [showStats, setShowStats] = useState(false);
	const [letterStates, setLetterStates] = useState<LetterStates>({});
	const [isGameFinished, setIsGameFinished] = useState(false);
	const [gameResult, setGameResult] = useState<
		| {
				isFinished: boolean;
				isCorrect: boolean;
				answer: string;
		  }
		| undefined
	>(undefined);

	const keyboardInputHandler = useRef<((key: string) => void) | null>(null);

	const handleGameEnd = useCallback(
		(isCorrect: boolean) => {
			updateStats(isCorrect);
			setIsGameFinished(true);
			setGameResult({
				isFinished: true,
				isCorrect,
				answer: answerString,
			});
			setShowStats(true);
		},
		[answerString],
	);

	const handleStatsClick = () => {
		setShowStats(true);
	};

	const handleCloseStats = () => {
		setShowStats(false);
	};

	const handleLetterStatesChange = useCallback((states: LetterStates) => {
		setLetterStates(states);
	}, []);

	const handleKeyboardInputRegister = useCallback((handler: (key: string) => void) => {
		keyboardInputHandler.current = handler;
	}, []);

	const handleKeyPress = useCallback((key: string) => {
		if (keyboardInputHandler.current) {
			keyboardInputHandler.current(key);
		}
	}, []);

	return (
		<div className="min-h-screen flex flex-col">
			<Header onStatsClick={handleStatsClick} />

			<main className="flex-1 flex flex-col justify-between pb-2">
				<div className="flex-1 flex items-start justify-center">
					<Rows
						answerArray={answerArray}
						answerString={answerString}
						onGameEnd={handleGameEnd}
						onLetterStatesChange={handleLetterStatesChange}
						onKeyboardInput={handleKeyboardInputRegister}
					/>
				</div>

				<Keyboard letterStates={letterStates} onKeyPress={handleKeyPress} disabled={isGameFinished} />
			</main>

			<StatsModal isOpen={showStats} onClose={handleCloseStats} gameResult={gameResult} />
		</div>
	);
}

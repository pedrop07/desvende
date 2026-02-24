"use client";

import { Header } from "@/components/header";
import { Keyboard } from "@/components/keyboard";
import { Rows } from "@/components/rows";
import { StatsModal } from "@/components/stats-modal";
import type { LetterStates } from "@/types/keyboard";
import { generateAnswer } from "@/utils/generateAnswer";
import { updateStats } from "@/utils/stats";
import { removeAccents } from "@/utils/removeAccents";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

export default function Home() {
	// Memoize answer computation to prevent recreating on every render
	const { answerString, answerArray } = useMemo(() => {
		const answer = generateAnswer();
		return {
			answerString: answer,
			answerArray: answer.split(""),
		};
	}, []);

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

	// Check if game was already finished on page load
	useEffect(() => {
		const localStorageAttempts = localStorage.getItem("@desvende:attempts");
		if (!localStorageAttempts) return;

		try {
			const data = JSON.parse(localStorageAttempts) as { attempts: string[]; expires: number };

			// Check if data is expired
			if (Date.now() >= data.expires) return;

			const { attempts } = data;
			if (!Array.isArray(attempts) || attempts.length !== 6) return;

			const normalizedAnswer = removeAccents(answerString);
			const isCorrect = attempts.includes(normalizedAnswer);
			const hasFinished = attempts.every((attempt) => attempt.length === 5);

			if (isCorrect || hasFinished) {
				setIsGameFinished(true);
				setGameResult({
					isFinished: true,
					isCorrect,
					answer: answerString,
				});
				setShowStats(true);
			}
		} catch {
			// Invalid data, ignore
		}
	}, [answerString]);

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
		<div className="min-h-screen flex flex-col bg-green-500">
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

"use client";

import { ROWS } from "@/constants/rows";
import type { LetterStates } from "@/types/keyboard";
import type { Row } from "@/types/types";
import { isNotAcceptedWord } from "@/utils/isNotAcceptedWord";
import { removeAccents } from "@/utils/removeAccents";
import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { acceptedAnswers } from "../../constants/accepted-answers";

function containsNonStringValue(array: string[]) {
	for (let i = 0; i < array.length; i++) {
		if (typeof array[i] !== "string") {
			return true;
		}
	}
	return false;
}

function containsEmptyValues(array: string[]) {
	let hasEmptyValue = false;

	array.forEach((value, index) => {
		if (value === "" && array[index + 1] && index !== array.length) hasEmptyValue = true;
	});

	return hasEmptyValue;
}

interface LocalStorageData {
	attempts: string[];
	expires: number;
	hash?: string;
}

interface RowProps {
	answerArray: string[];
	answerString: string;
	onGameEnd: (isCorrect: boolean) => void;
	onLetterStatesChange: (states: LetterStates) => void;
	onKeyboardInput?: (handler: (key: string) => void) => void;
}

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

function createStorageHash(attempts: string[], expires: number): string {
	return simpleHash(`${attempts.join(",")}:${expires}:desvende_salt_2024`);
}

function validateStorageData(data: LocalStorageData): boolean {
	// Check hash integrity
	const expectedHash = createStorageHash(data.attempts, data.expires);
	if (data.hash && data.hash !== expectedHash) {
		return false;
	}

	// Validate attempts structure
	if (!Array.isArray(data.attempts) || data.attempts.length !== 6) {
		return false;
	}

	// Validate each attempt
	for (const attempt of data.attempts) {
		if (typeof attempt !== "string") return false;
		if (attempt !== "" && attempt.length !== 5) return false;
		if (attempt !== "" && !/^[A-Z]+$/.test(attempt)) return false;
		if (attempt !== "" && isNotAcceptedWord(attempt)) return false;
	}

	// Check for invalid empty patterns
	if (containsNonStringValue(data.attempts) || containsEmptyValues(data.attempts)) {
		return false;
	}

	// Check expiration
	if (typeof data.expires !== "number" || Date.now() >= data.expires) {
		return false;
	}

	return true;
}

export function Rows({ answerArray, answerString, onGameEnd, onLetterStatesChange, onKeyboardInput }: RowProps) {
	const [rows, setRows] = useState(ROWS);
	const [activeRowId, setActiveRowId] = useState(0);
	const [isFinished, setIsFinished] = useState(false);
	const [hasCalledOnGameEnd, setHasCalledOnGameEnd] = useState(false);
	const [letterStates, setLetterStates] = useState<LetterStates>({});
	const [animatingRow, setAnimatingRow] = useState<number | null>(null);
	const [shakingRow, setShakingRow] = useState<number | null>(null);
	const [winningRow, setWinningRow] = useState<number | null>(null);
	const [poppingLetter, setPoppingLetter] = useState<{ row: number; letter: number } | null>(null);
	const rowRefs = useRef<(HTMLDivElement | null)[]>([]);

	const getActiveLetterIndex = useCallback(() => {
		if (activeRowId >= rows.length) return 0;
		const letters = rows[activeRowId].letters;
		const activeLetterIndex = letters.findIndex(({ active }) => active === true);
		return activeLetterIndex === -1 ? 0 : activeLetterIndex;
	}, [activeRowId, rows]);

	const isInvalidLetterId = useCallback(
		(letterId: number) => {
			if (activeRowId >= rows.length) return true;
			return !(letterId >= 0 && letterId < rows[activeRowId].letters.length);
		},
		[activeRowId, rows],
	);

	const handleActiveLetter = useCallback(
		(letterId: number) => {
			if (isInvalidLetterId(letterId)) return;

			setRows((prevRows) => {
				const newRows = JSON.parse(JSON.stringify(prevRows)) as Row[];
				const activeRow = newRows[activeRowId];
				const activeLetterId = activeRow.letters.findIndex(({ active }) => active === true);

				if (activeLetterId !== -1) {
					activeRow.letters[activeLetterId].active = false;
				}
				activeRow.letters[letterId].active = true;

				return newRows;
			});
		},
		[activeRowId, isInvalidLetterId],
	);

	const handleChangeLetterValue = useCallback(
		(letterId: number, newValue: string) => {
			if (activeRowId >= rows.length) return;

			setRows((prevRows) => {
				const newRows = JSON.parse(JSON.stringify(prevRows)) as Row[];
				const activeRow = newRows[activeRowId];

				const isCurrentLetterEmpty = activeRow.letters[letterId].value === "";
				const isNewValueEmpty = newValue === "";
				const isNotFirstLetter = letterId !== 0;

				if (isNewValueEmpty && isCurrentLetterEmpty && isNotFirstLetter) {
					activeRow.letters[letterId - 1].value = "";
					// Move active to previous letter
					const currentActive = activeRow.letters.findIndex(({ active }) => active);
					if (currentActive !== -1) activeRow.letters[currentActive].active = false;
					activeRow.letters[letterId - 1].active = true;
				} else {
					activeRow.letters[letterId].value = newValue;
					// Trigger pop animation
					if (newValue !== "") {
						setPoppingLetter({ row: activeRowId, letter: letterId });
						setTimeout(() => setPoppingLetter(null), 100);
					}
				}

				return newRows;
			});
		},
		[activeRowId, rows.length],
	);

	const handleClickLetter = useCallback(
		(letterId: number, rowId: number) => {
			if (rowId !== activeRowId) return;
			if (isFinished) return;
			handleActiveLetter(letterId);
		},
		[activeRowId, isFinished, handleActiveLetter],
	);

	const updateLetterStates = useCallback(
		(attempt: string, answer: string) => {
			const normalizedAnswer = removeAccents(answer);

			setLetterStates((prevStates) => {
				const newStates = { ...prevStates };

				for (let i = 0; i < attempt.length; i++) {
					const letter = attempt[i];
					let newState: "correct" | "present" | "absent";

					if (letter === removeAccents(answerArray[i])) {
						newState = "correct";
					} else if (normalizedAnswer.includes(letter)) {
						newState = "present";
					} else {
						newState = "absent";
					}

					// Priority: correct > present > absent
					const currentState = newStates[letter];
					if (currentState === "correct") continue;
					if (currentState === "present" && newState === "absent") continue;

					newStates[letter] = newState;
				}

				return newStates;
			});
		},
		[answerArray],
	);

	const triggerShake = useCallback(() => {
		setShakingRow(activeRowId);
		setTimeout(() => setShakingRow(null), 500);
	}, [activeRowId]);

	const handleSubmit = useCallback(() => {
		if (activeRowId >= rows.length) return;

		const attempt = rows[activeRowId].letters.map(({ value }) => value).join("");

		if (attempt.length < 5) {
			toast("a palavra deve ter 5 letras", {
				style: {
					padding: "8px 12px",
					color: "#fff",
					fontWeight: "600",
					fontSize: "18px",
					backgroundColor: "#7C3AED",
				},
			});
			triggerShake();
			return;
		}

		if (isNotAcceptedWord(attempt)) {
			toast("essa palavra não é aceita", {
				style: {
					padding: "8px 12px",
					color: "#fff",
					fontWeight: "600",
					fontSize: "18px",
					backgroundColor: "#7C3AED",
				},
			});
			triggerShake();
			return;
		}

		// Start flip animation
		setAnimatingRow(activeRowId);

		setRows((prevRows) => {
			const newState = JSON.parse(JSON.stringify(prevRows)) as Row[];
			newState[activeRowId].attempt = attempt;
			newState[activeRowId].hasSubmitted = true;
			return newState;
		});

		// Update letter states for keyboard
		updateLetterStates(attempt, answerString);

		const attempts = rows.map((row) => row.letters.map(({ value }) => value).join(""));
		attempts[activeRowId] = attempt;

		const expires = new Date().setHours(24, 0, 0, 0);
		const localStorageData: LocalStorageData = {
			attempts: attempts,
			expires: expires,
			hash: createStorageHash(attempts, expires),
		};

		localStorage.setItem("@desvende:attempts", JSON.stringify(localStorageData));

		// End animation after flip completes
		setTimeout(() => {
			setAnimatingRow(null);

			if (attempt === removeAccents(answerString)) {
				setWinningRow(activeRowId);
				setTimeout(() => {
					setIsFinished(true);
					setActiveRowId(7);
				}, 500);
				return;
			}

			const hasFinished = attempts.every((att) => att.length >= 5);
			if (hasFinished) {
				setIsFinished(true);
			}

			setActiveRowId((prevState) => prevState + 1);
		}, 500);
	}, [activeRowId, rows, answerString, triggerShake, updateLetterStates]);

	// Handle keyboard input from virtual keyboard
	const handleKeyboardInput = useCallback(
		(key: string) => {
			if (isFinished) return;
			if (activeRowId >= rows.length) return;

			const activeLetterIndex = getActiveLetterIndex();
			const letters = rows[activeRowId].letters;

			if (key === "BACKSPACE") {
				handleChangeLetterValue(activeLetterIndex, "");
				return;
			}

			if (key === "ENTER") {
				handleSubmit();
				return;
			}

			// Letter key
			if (key.length === 1 && /^[A-Z]$/.test(key)) {
				handleChangeLetterValue(activeLetterIndex, key);

				// Move to next empty letter
				const nextEmptyLetterIndex = letters.findIndex(({ value }) => !value);
				if (nextEmptyLetterIndex !== -1 && nextEmptyLetterIndex !== activeLetterIndex) {
					setTimeout(() => handleActiveLetter(nextEmptyLetterIndex), 0);
				} else if (activeLetterIndex < 4) {
					setTimeout(() => handleActiveLetter(activeLetterIndex + 1), 0);
				}
			}
		},
		[isFinished, activeRowId, rows, getActiveLetterIndex, handleChangeLetterValue, handleSubmit, handleActiveLetter],
	);

	// Register keyboard input handler
	useEffect(() => {
		if (onKeyboardInput) {
			onKeyboardInput(handleKeyboardInput);
		}
	}, [onKeyboardInput, handleKeyboardInput]);

	// Update parent with letter states
	useEffect(() => {
		onLetterStatesChange(letterStates);
	}, [letterStates, onLetterStatesChange]);

	const handleKeyDownEvent = useCallback(
		(event: KeyboardEvent) => {
			if (activeRowId >= rows.length) return;

			const letters = rows[activeRowId].letters;
			const activeLetterIndex = getActiveLetterIndex();

			if (event.code === "ArrowRight") handleActiveLetter(activeLetterIndex + 1);

			if (event.code === "ArrowLeft") handleActiveLetter(activeLetterIndex - 1);

			if (event.code.includes("Key")) {
				handleChangeLetterValue(activeLetterIndex, event.key.toUpperCase());

				const nextEmptyLetterIndex = letters.findIndex(({ value }) => !value);
				if (nextEmptyLetterIndex !== -1) handleActiveLetter(nextEmptyLetterIndex);
			}

			if (event.code === "Backspace") handleChangeLetterValue(activeLetterIndex, "");

			if (event.code === "Enter") handleSubmit();
		},
		[activeRowId, rows, getActiveLetterIndex, handleActiveLetter, handleChangeLetterValue, handleSubmit],
	);

	useEffect(() => {
		document.addEventListener("keydown", handleKeyDownEvent);

		if (isFinished) document.removeEventListener("keydown", handleKeyDownEvent);
		return () => document.removeEventListener("keydown", handleKeyDownEvent);
	}, [handleKeyDownEvent, isFinished]);

	// Handle game end and trigger callback
	useEffect(() => {
		if (isFinished && !hasCalledOnGameEnd) {
			const attempts = rows.map((row) => row.letters.map(({ value }) => value).join(""));
			const isCorrect = attempts.some((attempt) => attempt === removeAccents(answerString));
			setHasCalledOnGameEnd(true);
			setTimeout(() => onGameEnd(isCorrect), 800);
		}
	}, [isFinished, hasCalledOnGameEnd, rows, answerString, onGameEnd]);

	// Load from localStorage on mount
	useEffect(() => {
		const localStorageAttempts = localStorage.getItem("@desvende:attempts");

		if (localStorageAttempts) {
			let data: LocalStorageData;
			try {
				data = JSON.parse(localStorageAttempts) as LocalStorageData;
			} catch {
				localStorage.removeItem("@desvende:attempts");
				return;
			}

			// Validate data integrity
			if (!validateStorageData(data)) {
				localStorage.removeItem("@desvende:attempts");
				return;
			}

			const { attempts } = data;

			const newState: Row[] = JSON.parse(JSON.stringify(ROWS));

			const updatedRows = newState.map((row) => {
				const hasSubmitted = attempts[row.id].length === 5;
				const finalAttempt = attempts[row.id];

				row.letters.forEach((letter, index) => {
					const newValue = attempts[row.id].split("")[index] || "";
					letter.value = newValue;
				});

				return {
					...row,
					hasSubmitted,
					attempt: finalAttempt,
				};
			});
			setRows(updatedRows);

			// Rebuild letter states from saved attempts
			const newLetterStates: LetterStates = {};
			for (const attempt of attempts) {
				if (attempt.length === 5) {
					for (let i = 0; i < attempt.length; i++) {
						const letter = attempt[i];
						let newState: "correct" | "present" | "absent";

						if (letter === removeAccents(answerArray[i])) {
							newState = "correct";
						} else if (removeAccents(answerString).includes(letter)) {
							newState = "present";
						} else {
							newState = "absent";
						}

						const currentState = newLetterStates[letter];
						if (currentState === "correct") continue;
						if (currentState === "present" && newState === "absent") continue;

						newLetterStates[letter] = newState;
					}
				}
			}
			setLetterStates(newLetterStates);

			const newActiveRowId = attempts.findIndex((attempt) => attempt === "");
			setActiveRowId(newActiveRowId === -1 ? 6 : newActiveRowId);

			const isCorrect = attempts.includes(removeAccents(answerString));
			if (isCorrect) {
				setIsFinished(true);
				setHasCalledOnGameEnd(true);
				setActiveRowId(7);
			}

			const hasFinished = attempts.every((attempt) => attempt.length >= 5);
			if (attempts.length === 6 && hasFinished) {
				setIsFinished(true);
				setHasCalledOnGameEnd(true);
			}
		}
	}, [answerArray, answerString]);

	return (
		<div className="flex justify-center items-center flex-col gap-1.5 sm:gap-2 mt-2 sm:mt-4 px-2">
			{rows.map((row, rowIndex) => {
				const isActive = row.id === activeRowId;
				const isAnimating = animatingRow === row.id;
				const isShaking = shakingRow === row.id;
				const isWinning = winningRow === row.id;

				return (
					<div
						key={row.id}
						ref={(el) => {
							rowRefs.current[rowIndex] = el;
						}}
						className={`flex justify-center items-center gap-1.5 sm:gap-2 ${isShaking ? "animate-shake" : ""}`}
						data-active={isActive}
					>
						{row.letters.map((letter, index) => {
							let position: "correct" | "wrong" | "near" | undefined;
							let value = letter.value;

							if (row.hasSubmitted && letter.value !== "") {
								position = "wrong";
								const attempt = acceptedAnswers.find(
									(word) => removeAccents(word) === row.attempt.toLowerCase(),
								) as string;

								if (attempt) {
									const attemptArray = attempt.toUpperCase().split("");
									value = attemptArray[index];
								}

								if (removeAccents(answerString).includes(letter.value)) {
									position = "near";
								}

								if (letter.value === removeAccents(answerArray[index])) {
									position = "correct";
								}
							}

							const isPoppingThis = poppingLetter?.row === row.id && poppingLetter?.letter === index;
							const shouldFlip = isAnimating;
							const shouldBounce = isWinning;

							// Color classes
							let colorClass = "bg-indigo-900/50 border-2 border-indigo-700";
							if (isActive && !row.hasSubmitted) {
								colorClass = "border-2 border-violet-600 data-[active=true]:border-violet-400 data-[active=true]:border-b-4";
							}
							if (position === "correct") colorClass = "bg-emerald-500 border-0";
							if (position === "near") colorClass = "bg-yellow-500 border-0";
							if (position === "wrong") colorClass = "bg-gray-700 border-0";

							return (
								<div
									key={letter.id}
									className={`
										w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16
										text-xl sm:text-2xl md:text-3xl
										font-bold text-white
										flex justify-center items-center rounded-lg
										cursor-pointer select-none
										color-transition
										${colorClass}
										${isPoppingThis ? "animate-pop" : ""}
										${shouldFlip ? "animate-flip" : ""}
										${shouldBounce ? "animate-bounce-letter" : ""}
										${isActive && !row.hasSubmitted ? "animate-pulse-glow" : ""}
									`}
									style={{
										animationDelay: shouldFlip || shouldBounce ? `${index * 100}ms` : "0ms",
									}}
									data-active={letter.active}
									onClick={() => handleClickLetter(letter.id, row.id)}
								>
									{value}
								</div>
							);
						})}
					</div>
				);
			})}
		</div>
	);
}

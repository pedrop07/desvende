"use client";

import type { LetterState, LetterStates } from "@/types/keyboard";
import { Delete } from "lucide-react";
import { useCallback } from "react";

const KEYBOARD_ROWS = [
	["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"],
	["A", "S", "D", "F", "G", "H", "J", "K", "L", "BACKSPACE"],
	["Z", "X", "C", "V", "B", "N", "M", "ENTER"],
];

interface KeyboardProps {
	letterStates: LetterStates;
	onKeyPress: (key: string) => void;
	disabled?: boolean;
}

const getKeyStyle = (state: LetterState): string => {
	const baseStyle =
		"key-press color-transition font-bold rounded-md flex items-center justify-center select-none cursor-pointer";

	switch (state) {
		case "correct":
			return `${baseStyle} bg-emerald-500 text-white`;
		case "present":
			return `${baseStyle} bg-yellow-500 text-white`;
		case "absent":
			return `${baseStyle} bg-gray-700 text-gray-400`;
		default:
			return `${baseStyle} bg-gray-600 text-white hover:bg-gray-500`;
	}
};

export function Keyboard({ letterStates, onKeyPress, disabled }: KeyboardProps) {
	const handleKeyClick = useCallback(
		(key: string) => {
			if (disabled) return;
			onKeyPress(key);
		},
		[onKeyPress, disabled],
	);

	return (
		<div className="w-full max-w-lg mx-auto px-1 sm:px-2 pb-2 pt-4">
			{KEYBOARD_ROWS.map((row, rowIndex) => (
				<div key={rowIndex} className="flex justify-center gap-1 sm:gap-1.5 mb-1.5">
					{row.map((key) => {
						const isSpecialKey = key === "ENTER" || key === "BACKSPACE";
						const state = isSpecialKey ? "unused" : (letterStates[key] || "unused");

						if (key === "BACKSPACE") {
							return (
								<button
									key={key}
									type="button"
									onClick={() => handleKeyClick(key)}
									disabled={disabled}
									className={`${getKeyStyle("unused")} w-10 h-12 sm:w-12 sm:h-14 text-sm`}
									aria-label="Apagar"
								>
									<Delete size={20} />
								</button>
							);
						}

						if (key === "ENTER") {
							return (
								<button
									key={key}
									type="button"
									onClick={() => handleKeyClick(key)}
									disabled={disabled}
									className={`${getKeyStyle("unused")} w-16 h-12 sm:w-20 sm:h-14 text-xs sm:text-sm font-bold`}
									aria-label="Enviar"
								>
									ENTER
								</button>
							);
						}

						return (
							<button
								key={key}
								type="button"
								onClick={() => handleKeyClick(key)}
								disabled={disabled}
								className={`${getKeyStyle(state)} w-8 h-12 sm:w-10 sm:h-14 text-sm sm:text-base`}
							>
								{key}
							</button>
						);
					})}
				</div>
			))}
		</div>
	);
}

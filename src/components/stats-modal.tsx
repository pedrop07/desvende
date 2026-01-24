"use client";

import type { GameStats } from "@/types/stats";
import { getWinPercentage, loadStats } from "@/utils/stats";
import confetti from "canvas-confetti";
import { X } from "lucide-react";
import { useEffect, useState } from "react";
import Countdown from "react-countdown";

interface StatsModalProps {
	isOpen: boolean;
	onClose: () => void;
	gameResult?: {
		isFinished: boolean;
		isCorrect: boolean;
		answer: string;
	};
}

const StatBox = ({ value, label }: { value: number | string; label: string }) => (
	<div className="flex flex-col items-center">
		<span className="text-4xl font-bold bg-gradient-to-r from-violet-400 to-blue-400 bg-clip-text text-transparent">
			{value}
		</span>
		<span className="text-xs text-gray-400 uppercase tracking-wider mt-1">{label}</span>
	</div>
);

export function StatsModal({ isOpen, onClose, gameResult }: StatsModalProps) {
	const [stats, setStats] = useState<GameStats | null>(null);

	useEffect(() => {
		if (isOpen) {
			setStats(loadStats());
		}
	}, [isOpen]);

	useEffect(() => {
		if (isOpen && gameResult?.isCorrect) {
			const duration = 2000;
			const end = Date.now() + duration;

			const frame = () => {
				confetti({
					particleCount: 3,
					angle: 60,
					spread: 55,
					origin: { x: 0, y: 0.7 },
					colors: ["#8b5cf6", "#3b82f6", "#10b981"],
				});
				confetti({
					particleCount: 3,
					angle: 120,
					spread: 55,
					origin: { x: 1, y: 0.7 },
					colors: ["#8b5cf6", "#3b82f6", "#10b981"],
				});

				if (Date.now() < end) {
					requestAnimationFrame(frame);
				}
			};

			frame();
		}
	}, [isOpen, gameResult?.isCorrect]);

	if (!isOpen || !stats) return null;

	const tomorrow = new Date();
	tomorrow.setHours(24, 0, 0, 0);

	return (
		<div className="fixed inset-0 z-50 flex items-center justify-center p-4">
			{/* Backdrop */}
			<div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

			{/* Modal */}
			<div
				className="relative w-full max-w-sm animate-in fade-in zoom-in-95 duration-200"
				style={{
					animation: "modalIn 0.2s ease-out",
				}}
			>
				<div className="relative overflow-hidden rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl shadow-2xl">
					{/* Gradient accent */}
					<div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-violet-500 via-blue-500 to-violet-500" />

					{/* Close button */}
					<button
						type="button"
						onClick={onClose}
						className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors"
					>
						<X size={20} />
					</button>

					<div className="p-6 pt-8">
						{/* Game result message */}
						{gameResult?.isFinished && (
							<div className="text-center mb-6">
								{gameResult.isCorrect ? (
									<>
										<h2 className="text-2xl font-bold text-emerald-400 mb-1">Parabéns!</h2>
										<p className="text-gray-400">Você acertou a palavra</p>
									</>
								) : (
									<>
										<h2 className="text-2xl font-bold text-rose-400 mb-1">Não foi dessa vez</h2>
										<p className="text-gray-400">
											A palavra era <span className="font-bold text-white">{gameResult.answer}</span>
										</p>
									</>
								)}
							</div>
						)}

						{/* Stats title */}
						{!gameResult?.isFinished && <h2 className="text-xl font-bold text-center text-white mb-6">Estatísticas</h2>}

						{/* Stats grid */}
						<div className="grid grid-cols-2 gap-6 mb-8">
							<StatBox value={stats.gamesPlayed} label="Jogos" />
							<StatBox value={`${getWinPercentage(stats)}%`} label="Vitórias" />
							<StatBox value={stats.currentStreak} label="Sequência" />
							<StatBox value={stats.maxStreak} label="Melhor" />
						</div>

						{/* Next word countdown */}
						<div className="text-center border-t border-white/10 pt-6">
							<p className="text-xs text-gray-400 uppercase tracking-wider mb-2">Próxima palavra em</p>
							<Countdown
								date={tomorrow}
								renderer={({ hours, minutes, seconds }) => (
									<span className="text-2xl font-mono font-bold text-white">
										{String(hours).padStart(2, "0")}:{String(minutes).padStart(2, "0")}:
										{String(seconds).padStart(2, "0")}
									</span>
								)}
							/>
						</div>
					</div>
				</div>
			</div>

			<style jsx>{`
				@keyframes modalIn {
					from {
						opacity: 0;
						transform: scale(0.95);
					}
					to {
						opacity: 1;
						transform: scale(1);
					}
				}
			`}</style>
		</div>
	);
}

"use client";

import clsx from "clsx";
import { BarChart3, Github } from "lucide-react";
import { Baloo_2 } from "next/font/google";
import Link from "next/link";

const baloo2 = Baloo_2({ subsets: ["latin"] });

interface HeaderProps {
	onStatsClick: () => void;
}

export function Header({ onStatsClick }: HeaderProps) {
	return (
		<header
			className={clsx(
				baloo2.className,
				"text-2xl sm:text-3xl md:text-4xl font-semibold flex justify-center mt-6 sm:mt-10 md:mt-12 mb-4 sm:mb-8 md:mb-10 px-4",
			)}
		>
			<div className="flex items-center gap-3 sm:gap-4">
				<button
					type="button"
					onClick={onStatsClick}
					className="rounded-full p-1.5 sm:p-2 hover:text-violet-400 hover:bg-violet-400/10 transition-all duration-200 active:scale-95"
					aria-label="Ver estatísticas"
				>
					<BarChart3 className="w-5 h-5 sm:w-6 sm:h-6" />
				</button>
				<h1 className="tracking-wide">DESVENDE</h1>
				<Link
					href={"https://github.com/pedrop07/desvende"}
					target="_blank"
					className="rounded-full p-1.5 sm:p-2 hover:text-violet-400 hover:bg-violet-400/10 transition-all duration-200 active:scale-95"
				>
					<Github className="w-5 h-5 sm:w-6 sm:h-6" />
				</Link>
			</div>
		</header>
	);
}

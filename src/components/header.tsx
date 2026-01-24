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
		<header className={clsx(baloo2.className, "text-4xl font-semibold flex justify-center mt-16 mb-14")}>
			<div className="flex items-center gap-4">
				<button
					type="button"
					onClick={onStatsClick}
					className="rounded-full p-2 hover:text-violet-400 transition-colors"
					aria-label="Ver estatísticas"
				>
					<BarChart3 />
				</button>
				<h1>DESVENDE</h1>
				<Link
					href={"https://github.com/pedrop07/desvende"}
					target="_blank"
					className="rounded-full p-2 hover:text-violet-400 transition-colors"
				>
					<Github />
				</Link>
			</div>
		</header>
	);
}

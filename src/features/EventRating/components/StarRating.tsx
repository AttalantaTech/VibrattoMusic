import { useState } from "react";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { RATING_LABELS } from "../utils/ratingDemo";

interface StarRatingProps {
	value: number;
	onChange?: (value: number) => void;
	label: string;
	size?: "sm" | "lg";
	showLabel?: boolean;
}

/**
 * 1 to 5 stars. A radio group: arrows change the value, like any radio.
 * Without onChange it only shows the value
 */
export const StarRating = ({
	value,
	onChange,
	label,
	size = "sm",
	showLabel = false,
}: StarRatingProps) => {
	const [hover, setHover] = useState(0);
	const shown = hover || value;
	const iconSize = size === "lg" ? 36 : 22;

	if (!onChange) {
		return (
			<div
				className="flex items-center gap-0.5"
				role="img"
				aria-label={`${label}: ${value} de 5`}
			>
				{[1, 2, 3, 4, 5].map((star) => (
					<Star
						key={star}
						size={iconSize}
						className={star <= value ? "text-yellow-500" : "text-gray-300"}
						fill="currentColor"
					/>
				))}
			</div>
		);
	}

	return (
		<div className="flex flex-wrap items-center gap-3">
			<div
				role="radiogroup"
				aria-label={label}
				className="flex items-center gap-1"
				onMouseLeave={() => {
					setHover(0);
				}}
			>
				{[1, 2, 3, 4, 5].map((star) => (
					<button
						key={star}
						type="button"
						role="radio"
						aria-checked={value === star}
						aria-label={`${star} de 5 – ${RATING_LABELS[star - 1]}`}
						tabIndex={value === star || (!value && star === 1) ? 0 : -1}
						className="rounded p-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
						onMouseEnter={() => {
							setHover(star);
						}}
						onClick={() => {
							onChange(star);
						}}
						onKeyDown={(event) => {
							if (event.key === "ArrowRight" || event.key === "ArrowUp") {
								event.preventDefault();
								onChange(Math.min(5, (value || 0) + 1));
							}
							if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
								event.preventDefault();
								onChange(Math.max(1, (value || 2) - 1));
							}
						}}
					>
						<Star
							size={iconSize}
							className={cn(
								"transition-colors",
								star <= shown ? "text-yellow-500" : "text-gray-300"
							)}
							fill="currentColor"
						/>
					</button>
				))}
			</div>
			{showLabel && (
				<span
					className={cn(
						"text-sm font-medium",
						shown ? "text-gray-900" : "text-gray-500"
					)}
				>
					{shown ? RATING_LABELS[shown - 1] : "Escolha de 1 a 5 estrelas"}
				</span>
			)}
		</div>
	);
};

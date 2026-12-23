import { ThumbsDown, ThumbsUp } from "lucide-react";
import { StarRating } from "./StarRating";
import { CRITERIA, RATING_LABELS, type EventRating } from "../utils/ratingDemo";

interface RatingSummaryProps {
	rating: EventRating;
	/** Who rated (e.g. the contractor's name) */
	raterName: string;
	/** "Aniversários · 28/11/2026" */
	eventLabel: string;
}

/**
 * Everything that was answered in a rating: the overall score, the five
 * criteria, "would recommend" and the comment. The contractor sees it after
 * sending; the band will see the same card for each event
 */
export const RatingSummary = ({
	rating,
	raterName,
	eventLabel,
}: RatingSummaryProps) => (
	<div className="flex flex-col gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
		<div className="flex flex-wrap items-start justify-between gap-3">
			<div className="min-w-0">
				<p className="font-semibold text-gray-900">{raterName}</p>
				<p className="text-xs text-gray-500">{eventLabel}</p>
			</div>
			<div className="flex flex-col items-end gap-0.5">
				<StarRating value={rating.nota} label="Nota geral" />
				<p className="text-xs text-gray-600">
					Nota geral: {RATING_LABELS[rating.nota - 1] ?? "-"}
				</p>
			</div>
		</div>

		<dl className="flex flex-col gap-2 border-t border-gray-100 pt-3">
			{CRITERIA.map((criterion) => {
				const value = rating.criterios[criterion.key];
				return (
					<div
						key={criterion.key}
						className="flex items-center justify-between gap-3"
					>
						<dt className="text-sm text-gray-700">{criterion.label}</dt>
						<dd>
							{value ? (
								<StarRating value={value} label={criterion.label} />
							) : (
								<span className="text-xs text-gray-400">Sem nota</span>
							)}
						</dd>
					</div>
				);
			})}
		</dl>

		{rating.recomenda !== null && (
			<p
				className={`flex items-center gap-1.5 text-sm ${
					rating.recomenda ? "text-green-700" : "text-gray-600"
				}`}
			>
				{rating.recomenda ? (
					<>
						<ThumbsUp size={14} /> Recomenda
					</>
				) : (
					<>
						<ThumbsDown size={14} /> Não recomenda
					</>
				)}
			</p>
		)}

		{rating.comentario && (
			<p className="whitespace-pre-line border-t border-gray-100 pt-3 text-sm text-gray-800">
				{rating.comentario}
			</p>
		)}
	</div>
);

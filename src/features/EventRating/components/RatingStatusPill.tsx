import { Clock, Star } from "lucide-react";
import { DemoTag } from "@/components/ui/DemoBanner/DemoBanner";

type RatingStatusPillProps =
	/** Rated: shows the score, and opens the rating */
	| { status: "rated"; given: number; onOpen: () => void }
	/** Who hired still has to rate it: opens the rating form */
	| { status: "to-rate"; onOpen: () => void }
	/** The band waits for the contractor's rating: nothing to click */
	| { status: "awaiting" };

const base =
	"mt-1 inline-flex w-fit items-center gap-1 rounded-full px-2 py-0.5 text-xs";

/**
 * The mark under an event's name on the lists (Contratações, Vendas, Eventos):
 * which events were rated and which still wait (Danilo, 16/12/2026)
 */
export const RatingStatusPill = (props: RatingStatusPillProps) => {
	if (props.status === "rated") {
		return (
			<button
				type="button"
				className={`${base} bg-gray-100 font-medium text-gray-700 hover:bg-gray-200`}
				onClick={props.onOpen}
				aria-label={`Ver avaliação: ${props.given} de 5`}
			>
				<Star
					size={12}
					className="text-yellow-500"
					fill="currentColor"
					aria-hidden="true"
				/>
				Avaliado · {props.given}/5
				<DemoTag />
			</button>
		);
	}

	if (props.status === "to-rate") {
		return (
			<button
				type="button"
				className={`${base} bg-amber-100 font-semibold text-amber-800 hover:bg-amber-200`}
				onClick={props.onOpen}
			>
				<Star size={12} aria-hidden="true" />
				Avalie este evento
				<DemoTag />
			</button>
		);
	}

	return (
		<span
			className={`${base} border border-gray-200 text-gray-500`}
			title="O contratante ainda não avaliou este evento"
		>
			<Clock size={12} aria-hidden="true" />
			Aguardando avaliação
			<DemoTag />
		</span>
	);
};

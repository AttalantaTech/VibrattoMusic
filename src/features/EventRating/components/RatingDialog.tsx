import type { ProposalResponse } from "@/api/types";
import { Button } from "@/components/ui/Button/Button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from "@/components/ui/dialog";
import { RatingSummary } from "./RatingSummary";
import { DemoBanner } from "@/components/ui/DemoBanner/DemoBanner";
import { DEMO_TEXTS } from "@/components/ui/DemoBanner/demoTexts";
import type { EventRating } from "../utils/ratingDemo";
import { eventLabel, raterName } from "../utils/eventLabel";

interface RatingDialogProps {
	/** null keeps it closed */
	rated: { proposal: ProposalResponse; rating: EventRating } | null;
	onClose: () => void;
}

/**
 * The band sees one event's rating over the current screen: everything the
 * contractor answered (Danilo, 15/12/2026)
 */
export const RatingDialog = ({ rated, onClose }: RatingDialogProps) => (
	<Dialog
		open={!!rated}
		onOpenChange={(open) => {
			if (!open) onClose();
		}}
	>
		<DialogContent className="max-w-lg">
			{rated && (
				<div className="flex flex-col gap-4">
					<div className="pr-8">
						<DialogTitle className="text-xl font-bold text-gray-900">
							Avaliação do evento
						</DialogTitle>
						<DialogDescription className="text-sm text-gray-600">
							O que {raterName(rated.proposal)} respondeu sobre o evento.
						</DialogDescription>
					</div>
					<DemoBanner text={DEMO_TEXTS.ratings} />
					<RatingSummary
						rating={rated.rating}
						raterName={raterName(rated.proposal)}
						eventLabel={eventLabel(rated.proposal)}
					/>
					<Button variant="secondary" className="self-end" onClick={onClose}>
						Fechar
					</Button>
				</div>
			)}
		</DialogContent>
	</Dialog>
);

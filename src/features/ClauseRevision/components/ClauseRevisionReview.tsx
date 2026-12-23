import { useProposalByNumber } from "@/hooks/useProposals";
import type { RequestedClause } from "@/features/message/utils/messageTemplates";
import { ClauseRevisionReviewModal } from "./ClauseRevisionReviewModal";

interface ClauseRevisionReviewProps {
	/** null keeps it closed */
	proposalId: number | null;
	requested: Array<RequestedClause>;
	conversationId?: number | null;
	onClose: () => void;
}

/** The band's review, opened from the request's chat card (reads the proposal fresh) */
export const ClauseRevisionReview = ({
	proposalId,
	requested,
	conversationId,
	onClose,
}: ClauseRevisionReviewProps) => {
	const { data: proposal } = useProposalByNumber(proposalId);
	if (!proposalId || !proposal) return null;
	return (
		<ClauseRevisionReviewModal
			proposal={proposal}
			requested={requested}
			conversationId={conversationId}
			onClose={onClose}
		/>
	);
};

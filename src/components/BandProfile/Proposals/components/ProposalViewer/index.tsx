import { useEffect, useState } from "react";
import { toast } from "sonner";
import type { ProposalResponse } from "@/api/types";
import { useProposalByNumber } from "@/hooks/useProposals";
import {
	isProposalAccepted,
	useAcceptedProposals,
} from "@/hooks/useAcceptedProposals";
import { useAuthStore } from "@/store/authStore";
import { ClauseRevisionRequestModal } from "@/features/ClauseRevision/components/ClauseRevisionRequestModal";
import { ProposalDetailsModal } from "../ProposalDetailsModal";
import { ProposalRejectionModal } from "../ProposalRejectionModal";
import { ConfirmDownPaymentDialog } from "../ConfirmDownPaymentDialog";
import { HiringProgressModal } from "../HiringProgressModal";
import { ContractDetailsModal } from "../ContractDetailsModal";
import { SendProposalModal } from "../SendProposalModal";
import { ProposalViewTabs, type ProposalView } from "../ProposalViewTabs";
import { useProposalActions } from "../../hooks/useProposalActions";

interface ProposalViewerProps {
	/** Proposal number; null keeps it closed */
	proposalId: number | null;
	/** Which dialog it opens on */
	initialView?: ProposalView;
	/** The band (seller) gets the Vendas actions, the contractor Contratações' */
	isSeller: boolean;
	conversationId?: number | null;
	onClose: () => void;
}

// The contract is signed from the acceptance on (before it, it can be read)
const HAS_CONTRACT = new Set([
	"Aceita",
	"AguardandoPagamento",
	"ContratacaoConcluida",
]);

/**
 * The proposal's progress, details and contract over the current screen (chat,
 * Vendas, Contratações), with tabs between the three and their actions.
 * Closing it leaves the user where they were; the contract used to be a page
 * of its own, and coming back closed the conversation. The proposal is read
 * again when opened, so it shows what changed meanwhile (e.g. signatures)
 */
export const ProposalViewer = ({
	proposalId,
	initialView = "details",
	isSeller,
	conversationId,
	onClose,
}: ProposalViewerProps) => {
	const { data: proposal, isError } = useProposalByNumber(proposalId);
	const {
		accept,
		cancel,
		confirmPaidSign,
		isLoadingAccept,
		isLoadingCancel,
		isLoadingPaidSign,
	} = useProposalActions(conversationId);

	const [proposalToReject, setProposalToReject] =
		useState<ProposalResponse | null>(null);
	const [isRevisingClause, setIsRevisingClause] = useState(false);
	const [proposalToConfirmPayment, setProposalToConfirmPayment] =
		useState<ProposalResponse | null>(null);

	// Refused proposal being answered with a counter-proposal
	const [counterProposalOf, setCounterProposalOf] =
		useState<ProposalResponse | null>(null);

	const [view, setView] = useState<ProposalView>(initialView);
	useEffect(() => {
		setView(initialView);
	}, [proposalId, initialView]);

	// "Aceitar Proposta" shows the contract (the back-end already fills it in
	// before the acceptance) and is remembered for this user; "Assinar
	// Contrato" there is the API's acceptance
	const { user } = useAuthStore();
	const userId = user?.id;
	const { accepted, accept: rememberAccepted } = useAcceptedProposals();

	useEffect(() => {
		if (!isError) return;
		toast.error("Não foi possível abrir esta proposta.");
		onClose();
	}, [isError, onClose]);

	const isOpen = !!proposalId && !!proposal;
	const isPending = proposal?.status.nome === "Pendente";
	const canSign = !isSeller && isPending;
	const isAccepted =
		canSign && isProposalAccepted(accepted, userId, proposal?.id);
	// The band can look at the contract of the proposal it sent
	const hasContract =
		HAS_CONTRACT.has(proposal?.status.nome ?? "") ||
		(isPending && (isSeller || isAccepted));

	// Accepted but not signed yet: it opens on the contract, to be signed
	useEffect(() => {
		if (isAccepted && initialView === "details") setView("contract");
	}, [isAccepted, initialView, proposalId]);
	// No contract yet (e.g. opened by an old link): the proposal instead
	const shownView = view === "contract" && !hasContract ? "details" : view;

	const navigation = (
		<ProposalViewTabs
			view={shownView}
			hasContract={hasContract}
			onChange={setView}
		/>
	);

	// The confirmation takes over: the dialog closes behind it
	const askDownPaymentConfirmation = (toConfirm: ProposalResponse | null) => {
		setProposalToConfirmPayment(toConfirm);
		onClose();
	};

	// Same for the counter-proposal form, which starts from the refused one
	const startCounterProposal = (refused: ProposalResponse) => {
		setCounterProposalOf(refused);
		onClose();
	};

	return (
		<>
			<HiringProgressModal
				proposal={isOpen && shownView === "progress" ? proposal : null}
				isSeller={isSeller}
				onClose={onClose}
				navigation={navigation}
				onConfirmDownPayment={askDownPaymentConfirmation}
				onCounterProposal={startCounterProposal}
			/>

			<ProposalDetailsModal
				isOpen={isOpen && shownView === "details"}
				mode={isSeller ? "Contracted" : "Contractor"}
				proposal={proposal ?? null}
				navigation={navigation}
				onClose={onClose}
				onReviewContract={() => {
					if (userId && proposal) rememberAccepted(userId, proposal.id);
					setView("contract");
				}}
				isAccepted={isAccepted}
				onReject={setProposalToReject}
				onCancel={async () => {
					if (proposal) await cancel(proposal);
				}}
				onPaidSign={() => {
					askDownPaymentConfirmation(proposal ?? null);
					return Promise.resolve();
				}}
				onCounterProposal={startCounterProposal}
				onSeeContract={() => {
					setView("contract");
				}}
				isLoadingAccept={isLoadingAccept}
				isLoadingCancel={isLoadingCancel}
				isLoadingPaidSign={isLoadingPaidSign}
			/>

			<ContractDetailsModal
				proposal={isOpen && shownView === "contract" ? proposal : null}
				isSeller={isSeller}
				navigation={navigation}
				onClose={onClose}
				onCancel={cancel}
				onSign={canSign ? (toSign) => accept(toSign) : undefined}
				isLoadingSign={isLoadingAccept}
				onReviseClause={() => {
					setIsRevisingClause(true);
				}}
				onPaidSign={askDownPaymentConfirmation}
				isLoadingCancel={isLoadingCancel}
				isLoadingPaidSign={isLoadingPaidSign}
			/>

			{isRevisingClause && proposal ? (
				<ClauseRevisionRequestModal
					proposal={proposal}
					conversationId={conversationId}
					onClose={() => {
						setIsRevisingClause(false);
					}}
				/>
			) : null}

			<ProposalRejectionModal
				isOpen={!!proposalToReject}
				onClose={() => {
					setProposalToReject(null);
				}}
				proposal={proposalToReject}
			/>

			{/* Mounted only while answering: the form loads its own lists */}
			{counterProposalOf ? (
				<SendProposalModal
					isOpen
					counterProposalOf={counterProposalOf}
					conversationId={conversationId ?? undefined}
					onClose={() => {
						setCounterProposalOf(null);
					}}
				/>
			) : null}

			<ConfirmDownPaymentDialog
				proposal={proposalToConfirmPayment}
				isLoading={isLoadingPaidSign}
				onConfirm={async (confirmed) => {
					if (await confirmPaidSign(confirmed)) {
						setProposalToConfirmPayment(null);
					}
				}}
				onClose={() => {
					setProposalToConfirmPayment(null);
				}}
			/>
		</>
	);
};

import { useState } from "react";
import {
	ArrowLeft,
	Calculator,
	DollarSign,
	Download,
	Eye,
	FileSignature,
	ListChecks,
	Share,
	Star,
} from "lucide-react";
import type { ProposalResponse } from "@/api/types";
import { Button } from "@/components/ui/Button/Button";
import { ShareLink } from "@/components/ui/ShareLink/ShareLink";
import { ErrorState, TableSkeleton } from "@/components/ui/LoadingStates";
import { useProposalByNumber } from "@/hooks/useProposals";
import { useContractPDF } from "@/hooks/useContracts";
import { cn } from "@/lib/utils/cn";
import { handleCurrencyFormatting } from "@/utils";
import { entityLinks } from "@/features/message/utils/messageTemplates";
import { ProposalViewer } from "@/components/BandProfile/Proposals/components/ProposalViewer";
import { ConfirmDownPaymentDialog } from "@/components/BandProfile/Proposals/components/ConfirmDownPaymentDialog";
import { SignatureProgress } from "@/components/BandProfile/Proposals/components/SignatureProgress";
import { DownPaymentNotice } from "@/components/BandProfile/Proposals/components/DownPaymentNotice";
import { ContractDocument } from "@/components/BandProfile/Proposals/components/ContractDetailsModal/ContractDocument";
import { downloadContract } from "@/components/BandProfile/Proposals/components/ContractDetailsModal/downloadContract";
import { hasContract } from "@/components/BandProfile/Proposals/components/ProposalStatusCard/types";
import { useProposalActions } from "@/components/BandProfile/Proposals/hooks/useProposalActions";
import { awaitsDownPayment } from "@/components/BandProfile/Proposals/utils/proposalRoles";
import { ShowStatusBadge, clientOf, dayParts } from "./ShowParts";
import { useMusicalProductStore } from "@/store/musicalProduct/useMusicalProductStore";
import { EventChecklistPanel } from "@/features/Checklist/components/EventChecklistPanel";
import { useProposalChecklistEvent } from "@/features/Checklist/hooks/useProposalChecklistEvent";
import { useRatingsReceived } from "@/hooks/useEventRatings";
import { canRateEvent } from "@/features/EventRating/utils/ratingDemo";
import { RatingSummary } from "@/features/EventRating/components/RatingSummary";
import { DemoBanner, DemoTag } from "@/components/ui/DemoBanner/DemoBanner";
import { DEMO_TEXTS } from "@/components/ui/DemoBanner/demoTexts";
import { eventLabel, raterName } from "@/features/EventRating/utils/eventLabel";

export type EventTab = "contract" | "checklist" | "finance" | "rating";

const TABS: Array<{
	tab: EventTab;
	label: string;
	icon: typeof FileSignature;
	soon?: boolean;
	/** Still a demonstration (the data stays in the browser) */
	demo?: boolean;
}> = [
	{ tab: "contract", label: "Contrato", icon: FileSignature },
	{ tab: "checklist", label: "Checklist", icon: ListChecks, demo: true },
	{ tab: "finance", label: "Financeiro", icon: Calculator, soon: true },
	// Only once the show happened (canRateEvent)
	{ tab: "rating", label: "Avaliação", icon: Star, demo: true },
];

/** What a tab not built yet will hold, so Felipe can see the plan in place */
const COMING_SOON: Record<"finance", string> = {
	finance:
		"Os recebimentos e os gastos deste evento (transporte, equipe, alimentação…), para saber o lucro e fechar o mês.",
};

const ContractTab = ({ show }: { show: ProposalResponse }) => {
	const { data: pdfUrl, isLoading: pdfLoading } = useContractPDF(
		show.identificadorUnico
	);

	if (!hasContract(show.status.nome)) {
		return (
			<p className="py-8 text-center text-gray-500">
				O contrato existe a partir do aceite da proposta.
			</p>
		);
	}

	return (
		<div className="flex flex-col gap-4">
			<SignatureProgress proposal={show} isContractor={false} />
			<DownPaymentNotice proposal={show} isContractor={false} />
			<ContractDocument
				proposalId={show.id}
				pdfUrl={pdfUrl}
				pdfLoading={pdfLoading}
			/>
			<div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
				<Button
					variant="outline"
					disabled={!pdfUrl}
					onClick={() => {
						if (pdfUrl) downloadContract(pdfUrl);
					}}
				>
					<Download className="mr-2 h-4 w-4" />
					Baixar Contrato
				</Button>
			</div>
		</div>
	);
};

/**
 * The event's checklist, the same one as on the Checklist screen (prototype:
 * kept in this browser until the back-end stores it)
 */
const ChecklistTab = ({ show }: { show: ProposalResponse }) => {
	const { activeProduct } = useMusicalProductStore();
	const { event, isLoading } = useProposalChecklistEvent(
		activeProduct?.id,
		show
	);

	if (isLoading) return <TableSkeleton />;
	if (!event) {
		return (
			<p className="py-8 text-center text-gray-500">
				O checklist existe a partir do aceite da proposta.
			</p>
		);
	}

	return (
		<div className="flex flex-col gap-4">
			<DemoBanner text={DEMO_TEXTS.checklist} />
			<div className="rounded-lg border border-gray-200 bg-white p-4 sm:p-5">
				<EventChecklistPanel event={event} />
			</div>
		</div>
	);
};

/**
 * What the contractor answered about this show (Felipe, 10/12: each
 * event's rating in its details; the summary is in Meus shows › Avaliações)
 */
const RatingTab = ({ show }: { show: ProposalResponse }) => {
	const { activeProduct } = useMusicalProductStore();
	const { data: received, isLoading } = useRatingsReceived(activeProduct?.id);
	const rating = received?.[show.identificadorUnico] ?? null;

	if (isLoading) return <TableSkeleton />;

	return (
		<div className="flex flex-col gap-4">
			<DemoBanner text={DEMO_TEXTS.ratings} />
			{rating ? (
				<RatingSummary
					rating={rating}
					raterName={raterName(show)}
					eventLabel={eventLabel(show)}
				/>
			) : (
				<p className="rounded-lg border border-dashed border-gray-300 p-8 text-center text-gray-600">
					{raterName(show)} ainda não avaliou este evento. A avaliação aparece
					aqui assim que for enviada.
				</p>
			)}
		</div>
	);
};

interface EventDetailsProps {
	/** The proposal's number (?evento=) */
	proposalId: number;
	onBack: () => void;
}

/**
 * One event of Meus shows (Felipe, 10/12): the same actions as the list, and
 * the tabs Contrato, Checklist and Financeiro. A page inside the tab, not a
 * dialog: the checklist and the expenses need room, and the address
 * (?tab=events&evento=123) makes the back button and links work
 */
export const EventDetails = ({ proposalId, onBack }: EventDetailsProps) => {
	// Read again here, so a signature or payment done meanwhile shows up
	const { data: show, isLoading, isError } = useProposalByNumber(proposalId);
	const { confirmPaidSign, isLoadingPaidSign } = useProposalActions();

	const [tab, setTab] = useState<EventTab>("contract");
	const [viewingProposal, setViewingProposal] = useState(false);
	const [confirmingPayment, setConfirmingPayment] = useState(false);
	const [sharing, setSharing] = useState(false);

	const backButton = (
		<Button
			variant="secondary"
			size="sm"
			className="w-fit gap-2"
			onClick={onBack}
		>
			<ArrowLeft size={16} />
			Eventos
		</Button>
	);

	if (isLoading) {
		return (
			<div className="flex w-full flex-col gap-4">
				{backButton}
				<TableSkeleton />
			</div>
		);
	}
	if (isError || !show) {
		return (
			<div className="flex w-full flex-col gap-4">
				{backButton}
				<ErrorState
					message="Não foi possível abrir este evento."
					onRetry={() => {
						window.location.reload();
					}}
				/>
			</div>
		);
	}

	const day = dayParts(show);
	const facts = [
		day ? `${day.weekday} ${day.fullDate}` : null,
		show.horaInicio?.slice(0, 5),
		show.local,
		`R$ ${handleCurrencyFormatting(show.valor ?? 0)}`,
	]
		.filter(Boolean)
		.join(" · ");

	return (
		<div className="flex w-full flex-col gap-4">
			{backButton}

			<div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
				<div className="min-w-0">
					<h1 className="text-2xl font-bold text-gray-900">
						{clientOf(show)}
						{show.tipoEvento?.nome ? (
							<span className="font-normal text-gray-500">
								{" "}
								· {show.tipoEvento.nome}
							</span>
						) : null}
					</h1>
					<p className="mt-1 text-gray-600">{facts}</p>
				</div>
				<ShowStatusBadge show={show} />
			</div>

			<div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
				<Button
					variant="outline"
					size="sm"
					onClick={() => {
						setViewingProposal(true);
					}}
				>
					<Eye className="mr-2 h-4 w-4" />
					Visualizar Proposta
				</Button>
				<Button
					variant="outline"
					size="sm"
					onClick={() => {
						setSharing(true);
					}}
				>
					<Share className="mr-2 h-4 w-4" />
					Compartilhar Proposta
				</Button>
				{awaitsDownPayment(show) ? (
					<Button
						size="sm"
						className="border-green-600 bg-green-600 hover:bg-green-700"
						onClick={() => {
							setConfirmingPayment(true);
						}}
					>
						<DollarSign className="mr-2 h-4 w-4" />
						Confirmar Recebimento do Sinal
					</Button>
				) : null}
			</div>

			<div
				role="tablist"
				className="flex gap-1 overflow-x-auto rounded-lg bg-gray-100 p-1 text-sm"
			>
				{TABS.filter(
					(option) => option.tab !== "rating" || canRateEvent(show)
				).map(({ tab: value, label, icon: Icon, soon, demo }) => (
					<button
						key={value}
						type="button"
						role="tab"
						aria-selected={tab === value}
						onClick={() => {
							setTab(value);
						}}
						className={cn(
							"flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 font-medium transition-colors",
							tab === value
								? "bg-white text-gray-900 shadow-sm"
								: "text-gray-500 hover:text-gray-900"
						)}
					>
						<Icon className="h-4 w-4" />
						{label}
						{demo ? <DemoTag /> : null}
						{soon ? (
							<span className="rounded bg-gray-200 px-1.5 text-[11px] text-gray-600">
								Em breve
							</span>
						) : null}
					</button>
				))}
			</div>

			<div role="tabpanel">
				{tab === "contract" ? (
					<ContractTab show={show} />
				) : tab === "checklist" ? (
					<ChecklistTab show={show} />
				) : tab === "rating" ? (
					<RatingTab show={show} />
				) : (
					<div className="rounded-lg border border-dashed border-gray-300 p-8 text-center text-gray-600">
						<p className="font-medium text-gray-900">Em breve</p>
						<p className="mt-1">{COMING_SOON[tab]}</p>
					</div>
				)}
			</div>

			<ProposalViewer
				proposalId={viewingProposal ? show.id : null}
				initialView="details"
				isSeller
				onClose={() => {
					setViewingProposal(false);
				}}
			/>

			<ConfirmDownPaymentDialog
				proposal={confirmingPayment ? show : null}
				isLoading={isLoadingPaidSign}
				onConfirm={async (proposal) => {
					if (await confirmPaidSign(proposal)) {
						setConfirmingPayment(false);
					}
				}}
				onClose={() => {
					setConfirmingPayment(false);
				}}
			/>

			{/* The link opens the proposal PDF without login */}
			<ShareLink
				open={sharing}
				onOpenChange={setSharing}
				url={entityLinks.proposalPublic(show.identificadorUnico).url}
			/>
		</div>
	);
};

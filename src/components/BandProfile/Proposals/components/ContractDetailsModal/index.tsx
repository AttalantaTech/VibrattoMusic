import type { ReactNode } from "react";
import { useState } from "react";
import {
	DollarSign,
	Download,
	Loader2,
	PenLine,
	XCircle,
} from "lucide-react";
import type { ProposalResponse } from "@/api/types";
import { Button } from "@/components/ui/Button/Button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useContractPDF } from "@/hooks/useContracts";
import { ProposalStatusCard } from "../ProposalStatusCard";
import { ContractDocument } from "./ContractDocument";
import { downloadContract } from "./downloadContract";
import { SignatureProgress } from "../SignatureProgress";
import { DownPaymentNotice } from "../DownPaymentNotice";
import { SignContractNotice } from "../SignContractNotice";
import { SignContractButton } from "../SignContractButton";
import { awaitsDownPayment } from "../../utils/proposalRoles";
import { RateEventButton } from "@/features/EventRating/components/RateEventButton";

interface ContractDetailsModalProps {
	proposal: ProposalResponse | null;
	/** The band (seller) gets the professional's actions */
	isSeller: boolean;
	onClose: () => void;
	/** Tabs to the progress and the proposal, under the title */
	navigation?: ReactNode;
	onCancel?: (proposal: ProposalResponse) => Promise<void>;
	/**
	 * The contractor, on a pending proposal: signing accepts it, and that is
	 * when the D4Sign e-mail goes out
	 */
	/** Resolves true once accepted (the dialog then closes) */
	onSign?: (proposal: ProposalResponse) => Promise<boolean>;
	isLoadingSign?: boolean;
	/** The contractor asks to change clauses before signing */
	onReviseClause?: () => void;
	onPaidSign?: (proposal: ProposalResponse) => void;
	isLoadingCancel?: boolean;
	isLoadingPaidSign?: boolean;
}

/**
 * The contract over the current screen (chat, Vendas, Contratações), the same
 * content as its page: who has signed, the down payment, the document and the
 * actions. Closing it leaves the user where they were
 */
export const ContractDetailsModal = ({
	proposal,
	isSeller,
	onClose,
	navigation,
	onCancel,
	onSign,
	isLoadingSign = false,
	onReviseClause,
	onPaidSign,
	isLoadingCancel = false,
	isLoadingPaidSign = false,
}: ContractDetailsModalProps) => {
	const identificadorUnico = proposal?.identificadorUnico ?? "";
	const { data: contractPdfUrl, isLoading: pdfLoading } =
		useContractPDF(identificadorUnico);
	const [downloading, setDownloading] = useState(false);

	if (!proposal) return null;

	const status = proposal.status.nome;
	const canConfirmDownPayment =
		isSeller && awaitsDownPayment(proposal) && !!onPaidSign;
	// While the hiring isn't done the professional can still call it off
	const canCancel = isSeller && status === "Aceita" && !!onCancel;
	const canSign = !isSeller && status === "Pendente" && !!onSign;

	const handleDownload = () => {
		if (!contractPdfUrl) return;
		setDownloading(true);
		downloadContract(contractPdfUrl);
		setDownloading(false);
	};

	return (
		<Dialog
			open
			onOpenChange={(open) => {
				if (!open) onClose();
			}}
		>
			<DialogContent
				aria-describedby={undefined}
				// The action bar carries the bottom safe area itself (pinned there)
				className="block max-w-4xl gap-0 p-0 max-sm:pb-0"
			>
				<div className="p-6">
					<div className="mb-4 pr-8">
						<DialogTitle className="text-2xl font-bold text-gray-900">
							Contrato
						</DialogTitle>
					</div>
					{navigation}

					<div className="mb-2">
						<ProposalStatusCard name={status} />
					</div>

					{canSign ? (
						<SignContractNotice />
					) : (
						<SignatureProgress proposal={proposal} isContractor={!isSeller} />
					)}
					<DownPaymentNotice proposal={proposal} isContractor={!isSeller} />

					<div className="mt-6">
						<ContractDocument
							proposalId={proposal.id}
							pdfUrl={contractPdfUrl}
							pdfLoading={pdfLoading}
						/>
					</div>

					{/* Actions pinned to the bottom so they stay in view while the
					    contract scrolls. Phones: stacked full width */}
					<div className="sticky bottom-0 -mx-6 -mb-6 mt-6 flex flex-col gap-3 border-t border-gray-200 bg-white px-6 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] [&>*]:h-[38px] [&>*]:w-full [&>*]:whitespace-nowrap [&>*]:px-4 [&>*]:text-sm sm:flex-row sm:flex-wrap sm:justify-end sm:pb-4 sm:[&>*]:w-auto">
						{canSign ? (
							<SignContractButton
								isLoading={isLoadingSign}
								onSign={async () => {
									if (await onSign?.(proposal)) onClose();
								}}
							/>
						) : null}
						{canSign && onReviseClause ? (
							<Button variant="outline" onClick={onReviseClause}>
								<PenLine className="mr-2 h-4 w-4" />
								Revisar Cláusula
							</Button>
						) : null}
						{canConfirmDownPayment ? (
							<Button
								className="border-green-600 bg-green-600 hover:bg-green-700 disabled:opacity-50"
								disabled={isLoadingPaidSign}
								onClick={() => {
									onPaidSign?.(proposal);
								}}
							>
								{isLoadingPaidSign ? (
									<Loader2 className="h-4 w-4 animate-spin" />
								) : (
									<DollarSign className="mr-2 h-4 w-4" />
								)}
								Confirmar Recebimento do Sinal
							</Button>
						) : null}
						{canCancel ? (
							<Button
								className="border-red-300 text-red-600 hover:bg-red-500 hover:text-white"
								variant="outline"
								disabled={isLoadingCancel}
								onClick={async () => {
									await onCancel?.(proposal);
									onClose();
								}}
							>
								{isLoadingCancel ? (
									<Loader2 className="h-4 w-4 animate-spin" />
								) : (
									<XCircle className="mr-2 h-4 w-4" />
								)}
								Cancelar Proposta
							</Button>
						) : null}
						<Button
							variant="outline"
							disabled={!contractPdfUrl || downloading}
							onClick={handleDownload}
						>
							<Download className="mr-2 h-4 w-4" />
							Baixar Contrato
						</Button>
						<RateEventButton
							proposal={proposal}
							isContractor={!isSeller}
							onClose={onClose}
						/>
						<Button variant="secondary" onClick={onClose}>
							Fechar
						</Button>
					</div>
				</div>
			</DialogContent>
		</Dialog>
	);
};

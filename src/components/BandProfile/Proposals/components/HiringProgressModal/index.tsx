import type { ReactNode } from "react";
import { Ban, CheckCircle2, Clock, DollarSign, Repeat } from "lucide-react";
import type { ProposalResponse } from "@/api/types";
import { Button } from "@/components/ui/Button/Button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from "@/components/ui/dialog";
import { day, hiringSteps, type StepState } from "../../utils/hiringSteps";
import {
	acceptsCounterProposal,
	awaitsDownPayment,
} from "../../utils/proposalRoles";
import { RateEventButton } from "@/features/EventRating/components/RateEventButton";

interface HiringProgressModalProps {
	proposal: ProposalResponse | null;
	/** The band (seller) can confirm the down payment from here */
	isSeller: boolean;
	onClose: () => void;
	/** Tabs to the proposal and the contract, under the title */
	navigation?: ReactNode;
	onConfirmDownPayment: (proposal: ProposalResponse) => void;
	/** The band answers a refused proposal that asked for another one */
	onCounterProposal?: (proposal: ProposalResponse) => void;
}

const STEP_ICONS: Record<StepState, ReactNode> = {
	done: (
		<CheckCircle2 className="h-5 w-5 text-green-600" aria-label="Concluído" />
	),
	pending: <Clock className="h-5 w-5 text-gray-400" aria-label="Pendente" />,
	ended: <Ban className="h-5 w-5 text-red-600" aria-label="Encerrado" />,
};

/**
 * "Acompanhar contratação" on the chat cards: the hiring's steps read from the
 * proposal when opened, so it stays right after things that happen outside the
 * app (the D4Sign signatures) or after the card was sent
 */
export const HiringProgressModal = ({
	proposal,
	isSeller,
	onClose,
	navigation,
	onConfirmDownPayment,
	onCounterProposal,
}: HiringProgressModalProps) => {
	if (!proposal) return null;

	const { steps, nextStep, concluded, ended } = hiringSteps(proposal);
	const canConfirmDownPayment = isSeller && awaitsDownPayment(proposal);
	const canCounterPropose =
		isSeller && acceptsCounterProposal(proposal) && !!onCounterProposal;

	return (
		<Dialog
			open
			onOpenChange={(open) => {
				if (!open) onClose();
			}}
		>
			{/* As wide as the proposal and contract ones: the tabs switch between
			    them without the dialog changing size */}
			<DialogContent className="max-w-4xl">
				<div className="pr-8">
					<DialogTitle className="text-xl font-bold text-gray-900">
						Andamento da contratação
					</DialogTitle>
					<DialogDescription className="mt-1 text-sm text-gray-500">
						{[
							proposal.tipoEvento?.nome,
							day(proposal.dataInicio),
							proposal.produtoMusical.nome,
						]
							.filter(Boolean)
							.join(" · ")}
					</DialogDescription>
				</div>
				{navigation}

				<ol className="flex flex-col">
					{steps.map((step, index) => (
						<li key={step.label} className="flex gap-3">
							{/* Icon with the line linking it to the next step */}
							<div className="flex flex-col items-center">
								{STEP_ICONS[step.state]}
								{index < steps.length - 1 ? (
									<span
										className={`my-1 w-px flex-1 ${
											step.state === "done" ? "bg-green-300" : "bg-gray-200"
										}`}
									/>
								) : null}
							</div>
							<div className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-3 pb-4">
								<span
									className={`text-sm font-medium ${
										step.state === "pending" ? "text-gray-400" : "text-gray-900"
									}`}
								>
									{step.label}
								</span>
								{step.detail ? (
									<span className="text-xs text-gray-500">{step.detail}</span>
								) : null}
							</div>
						</li>
					))}
				</ol>

				{nextStep ? (
					<p className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm text-gray-700">
						<span className="font-semibold text-gray-900">Próximo passo: </span>
						{nextStep}
					</p>
				) : null}
				{concluded ? (
					<p className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm font-medium text-green-800">
						Contratação concluída 🎉
					</p>
				) : null}
				{ended ? (
					<p className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm font-medium text-gray-700">
						Processo encerrado.
					</p>
				) : null}

				<div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-end [&>*]:whitespace-nowrap">
					{canConfirmDownPayment ? (
						<Button
							size="sm"
							className="bg-green-600 hover:bg-green-700 border-green-600"
							onClick={() => {
								onConfirmDownPayment(proposal);
							}}
						>
							<DollarSign className="mr-2 h-4 w-4" />
							Confirmar Recebimento do Sinal
						</Button>
					) : null}
					{canCounterPropose ? (
						<Button
							size="sm"
							onClick={() => {
								onCounterProposal?.(proposal);
							}}
						>
							<Repeat className="mr-2 h-4 w-4" />
							Fazer Contraproposta
						</Button>
					) : null}
					<RateEventButton
						proposal={proposal}
						isContractor={!isSeller}
						onClose={onClose}
						size="sm"
					/>
					<Button size="sm" variant="secondary" onClick={onClose}>
						Fechar
					</Button>
				</div>
			</DialogContent>
		</Dialog>
	);
};

import type { BudgetResponse } from "@/api/types";
import { EventsTable } from "@/components/EventsTable";
import type { EventsTableBudgetsData } from "@/components/EventsTable/types";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import {
	EmptyState,
	ErrorState,
	TableSkeleton,
} from "@/components/ui/LoadingStates";
import { useFilteredBudgets } from "@/hooks/useProposals";
import { budgetRequestFilters } from "../../utils/budgetRequestFilters";
import { FileText } from "lucide-react";
import { useMemo } from "react";

interface BudgetListModalProps {
	isOpen: boolean;
	onClose: (value: boolean) => void;
	contratanteId: number;
	produtoMusicalId: number | null;
	produtoMusicalContratanteId: number | null;
	/** The chat opens the proposal form, over the request's own card */
	onCreateProposal: (budget: BudgetResponse) => void;
}

export const BudgetListModal = ({
	isOpen,
	onClose,
	produtoMusicalId,
	produtoMusicalContratanteId,
	contratanteId,
	onCreateProposal,
}: BudgetListModalProps) => {
	const {
		data: filteredBudgets,
		isLoading,
		error,
	} = useFilteredBudgets(
		budgetRequestFilters({
			produtoMusicalId,
			produtoMusicalContratanteId,
			contratanteId,
		})
	);

	const tableData: EventsTableBudgetsData =
		useMemo(
			() =>
				filteredBudgets?.data.map((budget) => {
					return {
						budget,
						createProposal: onCreateProposal,
					};
				}),
			[filteredBudgets?.data, onCreateProposal]
		) || [];

	return (
		<Dialog
			open={isOpen}
			onOpenChange={(open) => {
				if (!open) onClose(false);
			}}
		>
			<DialogContent className="max-w-[900px] max-h-[85vh] overflow-auto">
				<DialogHeader>
					<DialogTitle>Solicitação de Orçamentos</DialogTitle>
					<DialogDescription>
						Acompanhe aqui todas verificações de disponibilidade que você
						recebeu e transforme em propostas.
					</DialogDescription>
				</DialogHeader>
				<div className="w-full h-full flex flex-col gap-4 overflow-auto">
					<hr className="w-full" />

					<div className="flex justify-between">
						<p className="text-gray-600 text-sm">
							{filteredBudgets?.data.length} de{" "}
							{filteredBudgets?.pagination.total} Solicitações de orçamento
						</p>
					</div>

					{isLoading && <TableSkeleton />}
					{error && !isLoading && (
						<ErrorState
							message="Erro ao carregar vendas e propostas"
							onRetry={() => {
								window.location.reload();
							}}
						/>
					)}
					{!isLoading && !error && tableData.length === 0 && (
						<EmptyState
							icon={<FileText className="h-12 w-12 text-gray-400" />}
							title={"Nenhum Orçamento encontrado"}
							message={
								filteredBudgets && filteredBudgets?.pagination.total > 0
									? "Tente ajustar os filtros."
									: "Você não tem orçamentos pendentes."
							}
						/>
					)}
					{tableData.length > 0 && (
						<EventsTable dataBudgets={tableData} mode="budgets" />
					)}
				</div>
			</DialogContent>
		</Dialog>
	);
};

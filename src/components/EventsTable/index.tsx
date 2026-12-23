import { createColumnHelper } from "@tanstack/react-table";
import {
	DollarSign,
	Eye,
	File,
	Pen,
	Share,
	SquarePen,
	Star,
} from "lucide-react";
import type {
	EventsTableBudgetsData,
	EventsTableBudgetsRow,
	EventsTableHiresData,
	EventsTableHiresRow,
	EventsTableSaleData,
	EventsTableSaleRow,
	RowRating,
} from "./types";
import { GenericTable } from "../ui/Table/Table";
import { Dropdown } from "../ui/Dropdown/Dropdown";
import { MoreOptionsDropdownItem } from "../ui/MoreOptionsDropdownItem";
import { formatDate } from "../../utils/validation";
import { Button } from "@/components/ui/Button/Button";
import { hasContract } from "@/components/BandProfile/Proposals/components/ProposalStatusCard/types";
import { handleCurrencyFormatting } from "@/utils";
import { RatingStatusPill } from "@/features/EventRating/components/RatingStatusPill";
import { DemoTag } from "@/components/ui/DemoBanner/DemoBanner";

interface EventsTableProps {
	dataSales?: EventsTableSaleData;
	dataProposals?: EventsTableHiresData;
	dataBudgets?: EventsTableBudgetsData;
	pageSize?: number;
	mode?: "hires" | "sale" | "budgets";
}

// "Avaliação do evento" (not rated yet) or "Ver avaliação (n/5)"
const RatingMenuItem = ({ rating }: { rating: RowRating }) => (
	<MoreOptionsDropdownItem onClick={rating.onOpen}>
		<Star
			size={16}
			className={rating.given ? "text-yellow-500" : "text-gray-500"}
			fill={rating.given ? "currentColor" : "none"}
		/>
		<p>
			{rating.given
				? `Ver avaliação (${rating.given}/5)`
				: "Avaliação do evento"}
		</p>
		<DemoTag />
	</MoreOptionsDropdownItem>
);

const pillOf = (rating: RowRating) =>
	rating.given ? (
		<RatingStatusPill
			status="rated"
			given={rating.given}
			onOpen={rating.onOpen}
		/>
	) : (
		<RatingStatusPill status="to-rate" onOpen={rating.onOpen} />
	);

const columnHelperHires = createColumnHelper<EventsTableHiresRow>();
const columnsHires = [
	columnHelperHires.accessor("event", {
		header: "Evento",
		size: 300,
		cell: (info) => {
			const event = info.getValue<EventsTableSaleRow["event"]>();
			const rating = info.row.original.rating;
			return (
				<div className="flex flex-col min-w-0 w-full">
					<div
						className="font-medium text-gray-900 truncate"
						title={event.title}
					>
						{event.title.substring(0, 50) +
							(event.title.length > 50 ? "..." : "")}
					</div>
					<div className="text-gray-500 truncate">
						{event.subtitle ?? `Criada em ${formatDate(event.date)}`}
					</div>
					{/* Still to rate (behind the count on "Contratações"), or the score given */}
					{rating ? pillOf(rating) : null}
				</div>
			);
		},
	}),
	columnHelperHires.accessor("statusComponent", {
		header: "Status",
		cell: (info) => {
			const StatusComponent = info.getValue();
			return StatusComponent;
		},
	}),
	columnHelperHires.accessor("productName", {
		header: "Artista/Banda",
		cell: ({ row }) => row.original.productName || "-",
	}),
	columnHelperHires.accessor("value", {
		header: "Valor",
		cell: (info) => `R$ ${handleCurrencyFormatting(info.getValue())}`,
	}),
	columnHelperHires.display({
		header: "Ações",
		id: "actions",
		cell: ({ row }) => {
			const onSeeProposal = row.original.onSeeProposal;
			const onSeeContract = row.original.onSeeContract;
			const rating = row.original.rating;

			return (
				<div className="flex gap-2 text-gray-500">
					<Dropdown
						className="p-0.5 text-black"
						trigger={
							<Button size="sm" variant="secondary">
								Detalhes
							</Button>
						}
					>
						<MoreOptionsDropdownItem
							onClick={() => {
								onSeeProposal(row.original.event.id);
							}}
						>
							<Eye color="gray" size={16} />
							<p>Visualizar Proposta</p>
						</MoreOptionsDropdownItem>

						{hasContract(row.original.status) ? (
							<MoreOptionsDropdownItem
								onClick={() => {
									onSeeContract(row.original.event.id);
								}}
							>
								<File color="gray" size={16} />
								<p>Visualizar Contrato</p>
							</MoreOptionsDropdownItem>
						) : null}

						{/* Finished event: rate it, or see the rating given */}
						{rating ? <RatingMenuItem rating={rating} /> : null}
					</Dropdown>
				</div>
			);
		},
	}),
];

const columnHelperSale = createColumnHelper<EventsTableSaleRow>();
const columnsSale = [
	columnHelperSale.accessor("event", {
		header: "Evento",
		size: 300,
		cell: (info) => {
			const event = info.getValue<EventsTableSaleRow["event"]>();
			const { rating, awaitingRating } = info.row.original;
			return (
				<div className="flex flex-col min-w-0 w-full">
					<div
						className="font-medium text-gray-900 truncate"
						title={event.title}
					>
						{event.title.substring(0, 50) +
							(event.title.length > 50 ? "..." : "")}
					</div>
					<div className="text-gray-500 truncate">
						{event.subtitle ?? `Criada em ${formatDate(event.date)}`}
					</div>
					{/* The score the contractor gave, or still waiting for it */}
					{rating?.given ? (
						pillOf(rating)
					) : awaitingRating ? (
						<RatingStatusPill status="awaiting" />
					) : null}
				</div>
			);
		},
	}),
	columnHelperSale.accessor("statusComponent", {
		header: "Status",
		minSize: 200,
		cell: (info) => {
			const StatusComponent = info.getValue();
			return <div className="flex justify-center">{StatusComponent}</div>;
		},
	}),
	columnHelperSale.accessor("clientName", {
		header: "Cliente",
		cell: ({ row }) => row.original.clientName,
	}),
	columnHelperSale.accessor("value", {
		header: "Valor",
		cell: (info) => `R$ ${handleCurrencyFormatting(info.getValue())}`,
	}),
	columnHelperSale.display({
		id: "quickActions",
		cell: ({ row }) => {
			const acceptsCounterProposal = row.original.aceitaContraProposta;

			return (
				<div>
					{acceptsCounterProposal && (
						<Button
							variant="outline"
							size="sm"
							onClick={() => {
								row.original.onCounterProposal(row.original.event.id);
							}}
						>
							<SquarePen size={16} className="mr-1" />
							<p>Fazer Contraproposta</p>
						</Button>
					)}
				</div>
			);
		},
	}),
	columnHelperSale.display({
		header: "Ações",
		id: "actions",
		cell: ({ row }) => {
			const isEditable = true;
			const onSeeProposal = row.original.onSeeProposal;
			const onSeeContract = row.original.onSeeContract;
			const onEditContract = row.original.onEditContract;
			const onShareProposal = row.original.onShareProposal;
			const onConfirmDownPayment = row.original.onConfirmDownPayment;

			return (
				<div className="flex gap-2 text-gray-500">
					<Dropdown
						className="p-0.5 text-black"
						trigger={
							<Button size="sm" variant="secondary">
								Detalhes
							</Button>
						}
					>
						{isEditable && row.original.status !== "Cancelada" && (
							<MoreOptionsDropdownItem
								onClick={() => {
									onEditContract(row.original.event.id);
								}}
							>
								<Pen color="gray" size={16} />
								<p>Editar</p>
							</MoreOptionsDropdownItem>
						)}
						<MoreOptionsDropdownItem
							onClick={() => {
								onSeeProposal(row.original.event.id);
							}}
						>
							<Eye color="gray" size={16} />
							<p>Visualizar Proposta</p>
						</MoreOptionsDropdownItem>

						{hasContract(row.original.status) ? (
							<MoreOptionsDropdownItem
								onClick={() => {
									onSeeContract(row.original.event.id);
								}}
							>
								<File color="gray" size={16} />
								<p>Visualizar Contrato</p>
							</MoreOptionsDropdownItem>
						) : null}

						<MoreOptionsDropdownItem
							onClick={() => {
								onShareProposal(row.original.event.id);
							}}
						>
							<Share color="gray" size={16} />
							<p>Compartilhar Proposta</p>
						</MoreOptionsDropdownItem>

						{onConfirmDownPayment ? (
							<MoreOptionsDropdownItem
								onClick={() => {
									onConfirmDownPayment(row.original.event.id);
								}}
							>
								<DollarSign color="gray" size={16} />
								<p>Confirmar Recebimento do Sinal</p>
							</MoreOptionsDropdownItem>
						) : null}

						{/* The rating this event got */}
						{row.original.rating ? (
							<RatingMenuItem rating={row.original.rating} />
						) : null}
					</Dropdown>
				</div>
			);
		},
	}),
];

const columnHelperBudget = createColumnHelper<EventsTableBudgetsRow>();
const columnBudget = [
	columnHelperBudget.accessor("budget", {
		header: "Evento",
		cell: (info) => {
			const event = info.getValue<EventsTableBudgetsRow["budget"]>();
			return (
				<div className="flex flex-col">
					<div className="font-medium text-gray-900">{event.descricao}</div>
					<div className="text-gray-500">{formatDate(event.dataEvento)}</div>
				</div>
			);
		},
	}),
	columnHelperBudget.accessor("budget.contratante.nome", {
		header: "Cliente",
		cell: ({ row }) => {
			const { contratante, produtoMusicalContratante } = row.original.budget;
			// Asked by a professional profile: the band talks to that profile, so
			// its name comes first and the person behind it below
			if (produtoMusicalContratante?.id && produtoMusicalContratante.nome)
				return (
					<div className="flex flex-col">
						<span className="font-medium text-gray-900">
							{produtoMusicalContratante.nome}
						</span>
						{contratante.nome ? (
							<span className="text-gray-500">{contratante.nome}</span>
						) : null}
					</div>
				);
			return contratante.nome || "-";
		},
	}),
	columnHelperBudget.display({
		header: "Ações",
		id: "actions",
		cell: ({ row }) => {
			return (
				<div className="min-w-[100px]">
					<Button
						variant="outline"
						size="sm"
						onClick={() => {
							row.original.createProposal(row.original.budget);
						}}
					>
						<SquarePen size={16} className="mr-1" />
						<p>Criar Proposta</p>
					</Button>
				</div>
			);
		},
	}),
];

export const EventsTable = ({
	dataProposals = [],
	dataSales = [],
	dataBudgets = [],
	mode,
}: EventsTableProps) => {
	return (
		<>
			{mode === "sale" ? (
				<GenericTable<EventsTableSaleRow>
					columns={columnsSale}
					data={dataSales}
				/>
			) : mode === "budgets" ? (
				<GenericTable<EventsTableBudgetsRow>
					columns={columnBudget}
					data={dataBudgets}
				/>
			) : (
				<GenericTable<EventsTableHiresRow>
					columns={columnsHires}
					data={dataProposals}
				/>
			)}
		</>
	);
};

import { useMemo, useState } from "react";
import { createColumnHelper } from "@tanstack/react-table";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
	CalendarX2,
	CheckCircle2,
	DollarSign,
	Eye,
	File,
	Share,
} from "lucide-react";
import type { ProposalResponse } from "@/api/types";
import { useFilteredProposals } from "@/hooks/useProposals";
import { useMusicalProductStore } from "@/store/musicalProduct/useMusicalProductStore";
import { GenericTable } from "@/components/ui/Table/Table";
import { Dropdown } from "@/components/ui/Dropdown/Dropdown";
import { MoreOptionsDropdownItem } from "@/components/ui/MoreOptionsDropdownItem";
import { Button } from "@/components/ui/Button/Button";
import {
	EmptyState,
	ErrorState,
	TableSkeleton,
} from "@/components/ui/LoadingStates";
import { ShareLink } from "@/components/ui/ShareLink/ShareLink";
import { ProposalStatusCard } from "@/components/BandProfile/Proposals/components/ProposalStatusCard";
import { ProposalViewer } from "@/components/BandProfile/Proposals/components/ProposalViewer";
import type { ProposalView } from "@/components/BandProfile/Proposals/components/ProposalViewTabs";
import { ConfirmDownPaymentDialog } from "@/components/BandProfile/Proposals/components/ConfirmDownPaymentDialog";
import { useProposalActions } from "@/components/BandProfile/Proposals/hooks/useProposalActions";
import { awaitsDownPayment } from "@/components/BandProfile/Proposals/utils/proposalRoles";
import { entityLinks } from "@/features/message/utils/messageTemplates";
import { handleCurrencyFormatting } from "@/utils";
import { MonthFilter } from "./MonthFilter";
import { MonthSummaryCards } from "./MonthSummaryCards";
import {
	defaultMonth,
	itemsOfMonth,
	monthLabel,
	monthOptions,
	type MonthKey,
} from "./monthGroups";
import {
	SHOW_STATUSES,
	isRealized,
	monthSummary,
	showDateOf,
} from "./showEvents";

const columnHelper = createColumnHelper<ProposalResponse>();

/** The other party: a registered contractor, or the name typed in a standalone proposal */
const clientOf = (show: ProposalResponse) =>
	show.contratante?.nome || show.nomeContratante || "Contratante";

/** "sáb" and "20/12"; the day comes from the text so UTC-3 can't move it */
const dayParts = (show: ProposalResponse) => {
	if (!show.dataInicio) return null;
	const day = parseISO(show.dataInicio.slice(0, 10));
	return {
		weekday: format(day, "EEE", { locale: ptBR }).replace(".", ""),
		date: format(day, "dd/MM"),
	};
};

const RealizedBadge = () => (
	<div className="flex">
		<div className="flex items-center gap-2 rounded-md border border-gray-300 bg-gray-100 px-1 py-0.5 text-[12px] font-bold text-gray-700">
			<CheckCircle2 size={14} />
			Realizado
		</div>
	</div>
);

/**
 * Meus shows › Eventos: the hired shows of one month, for the month's closing
 * (Felipe, 10/12). For now only the platform's proposals from the acceptance
 * on; shows closed outside the platform come with the agenda fields (back-end)
 */
export const EventsTab = () => {
	const { activeProduct } = useMusicalProductStore();
	const { confirmPaidSign, isLoadingPaidSign } = useProposalActions();

	// undefined = not picked yet (the default month), null = every month
	const [monthChoice, setMonthChoice] = useState<MonthKey | null | undefined>(
		undefined
	);
	const [viewing, setViewing] = useState<{
		id: number;
		view: ProposalView;
	} | null>(null);
	const [toConfirmPayment, setToConfirmPayment] =
		useState<ProposalResponse | null>(null);
	const [shareId, setShareId] = useState<string | null>(null);

	const {
		data: proposals,
		isLoading,
		error,
	} = useFilteredProposals({
		status: [...SHOW_STATUSES],
		IdProdutoMusical: activeProduct?.id,
		enabled: !!activeProduct?.id,
	});

	const months = useMemo(
		() => monthOptions(proposals?.data ?? [], showDateOf),
		[proposals?.data]
	);
	const month =
		monthChoice === null
			? null
			: monthChoice && months.some((option) => option.key === monthChoice)
				? monthChoice
				: defaultMonth(months.map((option) => option.key));
	const shows = useMemo(
		() =>
			month === null
				? [...(proposals?.data ?? [])].sort((a, b) =>
						(showDateOf(a) ?? "").localeCompare(showDateOf(b) ?? "")
					)
				: itemsOfMonth(proposals?.data ?? [], month, showDateOf),
		[proposals?.data, month]
	);
	const summary = useMemo(() => monthSummary(shows), [shows]);

	const columns = useMemo(
		() => [
			columnHelper.display({
				id: "event",
				header: "Evento",
				size: 320,
				cell: ({ row }) => {
					const show = row.original;
					const day = dayParts(show);
					const details = [
						show.tipoEvento?.nome,
						show.horaInicio?.slice(0, 5),
						show.local,
					]
						.filter(Boolean)
						.join(" · ");
					return (
						<div className="flex min-w-0 items-center gap-3">
							<div className="flex w-12 shrink-0 flex-col items-center rounded-md border border-gray-200 bg-white py-1">
								<span className="text-[11px] uppercase text-gray-500">
									{day?.weekday ?? "—"}
								</span>
								<span className="text-sm font-bold text-gray-900">
									{day?.date ?? "s/ data"}
								</span>
							</div>
							<div className="flex min-w-0 flex-col">
								<span
									className="truncate font-medium text-gray-900"
									title={clientOf(show)}
								>
									{clientOf(show)}
								</span>
								<span className="truncate text-gray-500" title={details}>
									{details || "-"}
								</span>
							</div>
						</div>
					);
				},
			}),
			columnHelper.display({
				id: "status",
				header: "Status",
				cell: ({ row }) =>
					isRealized(row.original) ? (
						<RealizedBadge />
					) : (
						<ProposalStatusCard name={row.original.status.nome} />
					),
			}),
			columnHelper.accessor("valor", {
				header: "Valor",
				cell: (info) => `R$ ${handleCurrencyFormatting(info.getValue() ?? 0)}`,
			}),
			columnHelper.display({
				id: "actions",
				header: "Ações",
				cell: ({ row }) => {
					const show = row.original;
					return (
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
									setViewing({ id: show.id, view: "details" });
								}}
							>
								<Eye color="gray" size={16} />
								<p>Visualizar Proposta</p>
							</MoreOptionsDropdownItem>
							<MoreOptionsDropdownItem
								onClick={() => {
									setViewing({ id: show.id, view: "contract" });
								}}
							>
								<File color="gray" size={16} />
								<p>Visualizar Contrato</p>
							</MoreOptionsDropdownItem>
							<MoreOptionsDropdownItem
								onClick={() => {
									setShareId(show.identificadorUnico);
								}}
							>
								<Share color="gray" size={16} />
								<p>Compartilhar Proposta</p>
							</MoreOptionsDropdownItem>
							{awaitsDownPayment(show) ? (
								<MoreOptionsDropdownItem
									onClick={() => {
										setToConfirmPayment(show);
									}}
								>
									<DollarSign color="gray" size={16} />
									<p>Confirmar Recebimento do Sinal</p>
								</MoreOptionsDropdownItem>
							) : null}
						</Dropdown>
					);
				},
			}),
		],
		[]
	);

	return (
		<div className="flex h-full w-full flex-col gap-4">
			<div>
				<h1 className="text-2xl font-bold">Eventos</h1>
				<p className="mt-1 text-gray-600">
					Seus shows contratados, mês a mês, para acompanhar o fechamento
				</p>
			</div>
			<hr className="w-full" />

			<MonthFilter options={months} value={month} onChange={setMonthChoice} />

			{isLoading && <TableSkeleton />}
			{error && !isLoading && (
				<ErrorState
					message="Erro ao carregar seus eventos"
					onRetry={() => {
						window.location.reload();
					}}
				/>
			)}

			{!isLoading && !error && (
				<>
					<MonthSummaryCards summary={summary} allMonths={month === null} />
					{shows.length === 0 ? (
						<EmptyState
							icon={<CalendarX2 className="h-12 w-12 text-gray-400" />}
							title={
								month === null
									? "Nenhum show contratado"
									: `Nenhum show em ${monthLabel(month).toLowerCase()}`
							}
							message="As propostas aceitas aparecem aqui, separadas pelo mês do evento."
						/>
					) : (
						// A new month starts on its first page
						<GenericTable<ProposalResponse>
							key={month ?? "all"}
							columns={columns}
							data={shows}
						/>
					)}
				</>
			)}

			<ProposalViewer
				proposalId={viewing?.id ?? null}
				initialView={viewing?.view}
				isSeller
				onClose={() => {
					setViewing(null);
				}}
			/>

			<ConfirmDownPaymentDialog
				proposal={toConfirmPayment}
				isLoading={isLoadingPaidSign}
				onConfirm={async (proposal) => {
					if (await confirmPaidSign(proposal)) {
						setToConfirmPayment(null);
					}
				}}
				onClose={() => {
					setToConfirmPayment(null);
				}}
			/>

			{/* The link opens the proposal PDF without login */}
			<ShareLink
				open={!!shareId}
				onOpenChange={(open) => {
					if (!open) setShareId(null);
				}}
				url={shareId ? entityLinks.proposalPublic(shareId).url : ""}
			/>
		</div>
	);
};

import { useCallback, useMemo, useState } from "react";
import { createColumnHelper } from "@tanstack/react-table";
import { useNavigate, useSearch } from "@tanstack/react-router";
import {
	CalendarX2,
	DollarSign,
	Eye,
	File,
	FolderOpen,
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
import { ProposalViewer } from "@/components/BandProfile/Proposals/components/ProposalViewer";
import type { ProposalView } from "@/components/BandProfile/Proposals/components/ProposalViewTabs";
import { ConfirmDownPaymentDialog } from "@/components/BandProfile/Proposals/components/ConfirmDownPaymentDialog";
import { useProposalActions } from "@/components/BandProfile/Proposals/hooks/useProposalActions";
import { awaitsDownPayment } from "@/components/BandProfile/Proposals/utils/proposalRoles";
import { entityLinks } from "@/features/message/utils/messageTemplates";
import { handleCurrencyFormatting } from "@/utils";
import { MonthFilter } from "./MonthFilter";
import { EventDetails } from "./EventDetails";
import { ShowStatusBadge, clientOf, dayParts } from "./ShowParts";
import { MonthSummaryCards } from "./MonthSummaryCards";
import {
	defaultMonth,
	itemsOfMonth,
	monthLabel,
	monthOptions,
	type MonthKey,
} from "./monthGroups";
import { SHOW_STATUSES, monthSummary, showDateOf } from "./showEvents";
import { RatingDialog } from "@/features/EventRating/components/RatingDialog";
import { RatingStatusPill } from "@/features/EventRating/components/RatingStatusPill";
import {
	canRateEvent,
	type EventRating,
} from "@/features/EventRating/utils/ratingDemo";
import { useRatingsReceived } from "@/hooks/useEventRatings";

const columnHelper = createColumnHelper<ProposalResponse>();

/**
 * Meus shows › Eventos: the hired shows of one month, for the month's closing
 * (Felipe, 10/12). For now only the platform's proposals from the acceptance
 * on; shows closed outside the platform come with the agenda fields (back-end)
 */
export const EventsTab = () => {
	const { activeProduct } = useMusicalProductStore();
	const { confirmPaidSign, isLoadingPaidSign } = useProposalActions();

	// The event open (?evento=): a page of its own, so "back" returns here
	const { evento } = useSearch({ from: "/band/me" });
	const navigate = useNavigate({ from: "/band/me" });
	const openEvent = useCallback(
		(id: number | undefined) => {
			void navigate({ search: (previous) => ({ ...previous, evento: id }) });
		},
		[navigate]
	);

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
	const [shownRating, setShownRating] = useState<{
		proposal: ProposalResponse;
		rating: EventRating;
	} | null>(null);

	// Rated or still waiting: the same mark as on Vendas (demonstration: rated
	// in this browser)
	const { data: ratingsReceived } = useRatingsReceived(activeProduct?.id);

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

	const ratingPillOf = useCallback(
		(show: ProposalResponse) => {
			if (!canRateEvent(show)) return null;
			const rating = ratingsReceived?.[show.identificadorUnico];
			return rating ? (
				<RatingStatusPill
					status="rated"
					given={rating.nota}
					onOpen={() => {
						setShownRating({ proposal: show, rating });
					}}
				/>
			) : (
				<RatingStatusPill status="awaiting" />
			);
		},
		[ratingsReceived]
	);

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
								{/* The name opens the event, like "Abrir Evento" */}
								<button
									type="button"
									className="truncate text-left font-medium text-gray-900 hover:text-primary-600 hover:underline"
									title={clientOf(show)}
									onClick={() => {
										openEvent(show.id);
									}}
								>
									{clientOf(show)}
								</button>
								<span className="truncate text-gray-500" title={details}>
									{details || "-"}
								</span>
								{ratingPillOf(show)}
							</div>
						</div>
					);
				},
			}),
			columnHelper.display({
				id: "status",
				header: "Status",
				cell: ({ row }) => <ShowStatusBadge show={row.original} />,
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
									openEvent(show.id);
								}}
							>
								<FolderOpen color="gray" size={16} />
								<p>Abrir Evento</p>
							</MoreOptionsDropdownItem>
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
		[openEvent, ratingPillOf]
	);

	if (evento) {
		return (
			<EventDetails
				proposalId={evento}
				onBack={() => {
					openEvent(undefined);
				}}
			/>
		);
	}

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
			<RatingDialog
				rated={shownRating}
				onClose={() => {
					setShownRating(null);
				}}
			/>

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

import { Edit, Trash2, AlertCircleIcon, Eye } from "lucide-react";
import { Button } from "../../../ui/Button/Button";
import { useState, type Dispatch, type SetStateAction } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog/ConfirmDialog";
import type { AgendaEvent } from "../types";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { DialogDescription, DialogHeader } from "@/components/ui/dialog";
import { DialogTitle } from "@radix-ui/react-dialog";
import { sortByDate } from "@/utils/sortByDate";
import { didPassMidnight } from "../utils";
import { TONE_CARD, TONE_LABEL, eventTone } from "@/utils/agendaColors";
import { proposalIdFromDescription } from "@/utils/agendaProposalLink";
import { ProposalStatusCard } from "@/components/BandProfile/Proposals/components/ProposalStatusCard";
import type { ProposalResponse } from "@/api/types";

interface EventsListProps {
	date: Date;
	events: Array<AgendaEvent> | null;
	onEdit: Dispatch<SetStateAction<AgendaEvent | null>>;
	onCreate: () => void;
	onDelete: (eventId: number) => Promise<void>;
	onClose: () => void;
	/** The proposal an event was booked from, for its status */
	proposalOf?: (event: AgendaEvent) => ProposalResponse | undefined;
	/** Opens the proposal over the agenda ("Visualizar evento") */
	onViewEvent?: (proposalId: number) => void;
}
export const EventsList = ({
	date,
	events,
	onEdit,
	onCreate,
	onDelete,
	onClose,
	proposalOf,
	onViewEvent,
}: EventsListProps) => {
	const formatDate = (date: Date) => {
		return format(date, "dd/MM/yyyy", { locale: ptBR });
	};

	// The trash icon used to delete at once, with no way back
	const [eventToDelete, setEventToDelete] = useState<AgendaEvent | null>(null);

	const hasAvailabilityOtherEvents =
		events && events?.length > 0
			? events.every((event) => {
					return event.availabilityOtherEvents;
				})
			: undefined;

	return (
		<div className="flex flex-col justify-end px-6 pt-6 border-b border-gray-200">
			<DialogHeader>
				<DialogTitle className="text-xl font-semibold text-gray-900 mb-6">
					Eventos para{" "}
					{date && (
						<span>
							{format(date, "eeee, d 'de' MMMM", {
								locale: ptBR,
							})}
							.
						</span>
					)}
				</DialogTitle>

				<DialogDescription />
			</DialogHeader>

			{(!events || events.length === 0) && (
				<div className="text-center text-gray-500 italic py-6">
					Nenhum evento para este dia.
				</div>
			)}

			{/*  Event list*/}
			{events && events.length > 0 && (
				<div className="flex-1 overflow-y-auto">
					<div className="space-y-3 max-h-[60vh]">
						{[...(events ?? [])]
							.sort((a, b) => {
								return sortByDate({
									valueA: new Date(a.date),
									valueB: new Date(b.date),
									startTimeA: a.startTime ?? "",
									startTimeB: b.startTime ?? "",
								});
							})
							.map((event) => (
								<div
									key={event.id || `${event.title}-${event.startTime}`}
									className={`border-l-4 p-3 min-h-32 rounded-lg flex justify-between items-start ${TONE_CARD[eventTone(event.availabilityOtherEvents)]}`}
								>
									<div>
										<div className="font-medium">{event.title}</div>
										<div className="text-xs font-medium">
											{TONE_LABEL[eventTone(event.availabilityOtherEvents)]}
										</div>
										<div className="text-sm">
											{formatDate(event.date)} •{" "}
											{event.startTime && event.endTime ? (
												`${event.startTime} - 
											${event.endTime}`
											) : (
												<span className="font-light italic">
													Sem horário definido
												</span>
											)}
										</div>

										{event.startTime &&
											event.endTime &&
											didPassMidnight(event.startTime, event.endTime) && (
												<div className="text-xs flex mt-1 gap-1">
													<span className="block font-bold">
														Obs sobre o evento:
													</span>
													<span className="block font-sans">
														{" "}
														Madrugada do dia posterior.
													</span>
												</div>
											)}

										{/* Booked from a proposal: its status and a way to it,
										    without leaving the agenda (10/12 meeting) */}
										{proposalIdFromDescription(event.description) !== null && (
											<div className="mt-3 flex flex-wrap items-center gap-2">
												{proposalOf?.(event) && (
													<ProposalStatusCard
														name={proposalOf(event)?.status.nome ?? ""}
													/>
												)}
												{onViewEvent && (
													<button
														type="button"
														className="flex items-center gap-1 rounded-md border border-current bg-white/70 px-2 py-0.5 text-xs font-semibold hover:bg-white"
														onClick={() => {
															const id = proposalIdFromDescription(
																event.description
															);
															if (id !== null) onViewEvent(id);
														}}
													>
														<Eye size={14} />
														Visualizar evento
													</button>
												)}
											</div>
										)}
									</div>

									<div className="flex gap-4">
										<button
											className="text-gray-500 hover:text-gray-700"
											onClick={() => {
												onEdit(event);
											}}
										>
											<Edit size={20} />
										</button>

										<button
											className="text-gray-500 hover:text-gray-700"
											aria-label={`Excluir o evento ${event.title}`}
											title="Excluir evento"
											onClick={() => {
												setEventToDelete(event);
											}}
										>
											<Trash2 size={20} />
										</button>
									</div>
								</div>
							))}
					</div>
				</div>
			)}

			{!hasAvailabilityOtherEvents ? (
				<div className="flex flex-col sm:flex-row items-center justify-center gap-2 py-4 mt-2">
					<AlertCircleIcon fill="#148bc2" className="h-6 w-6 text-white" />
					<p className="text-xs text-gray-400 text-justify">
						Certifique-se que a agenda deste dia
						<span className="font-semibold text-gray-500">
							{" "}
							permite a criação de outros eventos
						</span>
						.
					</p>
				</div>
			) : null}

			{/* Footer */}
			<div className="flex justify-end gap-3 py-6">
				<Button
					type="button"
					variant="secondary"
					onClick={() => {
						onClose();
					}}
					className="px-4 py-2"
				>
					Cancelar
				</Button>
				<Button
					variant="primary"
					className="px-4 py-2"
					disabled={!hasAvailabilityOtherEvents}
					onClick={() => {
						onCreate();
					}}
				>
					Criar Evento
				</Button>
			</div>

			<ConfirmDialog
				open={!!eventToDelete}
				onOpenChange={(open) => {
					if (!open) setEventToDelete(null);
				}}
				title="Excluir evento?"
				description={
					<>
						<span className="font-medium text-gray-700">
							{eventToDelete?.title}
						</span>{" "}
						sai da sua agenda e deixa de bloquear este dia.
						{proposalIdFromDescription(eventToDelete?.description) !== null &&
							" A proposta dele volta a aparecer como pré-reserva."}{" "}
						Essa ação não pode ser desfeita.
					</>
				}
				confirmLabel="Excluir evento"
				onConfirm={async () => {
					if (eventToDelete) await onDelete(eventToDelete.id);
				}}
			/>
		</div>
	);
};

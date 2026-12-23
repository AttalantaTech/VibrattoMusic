import type { ChecklistEvent, EventChecklistState } from "../types";
import { transportLabel } from "./schedule";

/** Minutes of "20:00" or "20:00:00"; null when it isn't a time */
const minutesOf = (time: string | null | undefined): number | null => {
	const match = /^(\d{1,2}):(\d{2})/.exec(time ?? "");
	return match ? Number(match[1]) * 60 + Number(match[2]) : null;
};

/**
 * "4h", "3h30": how long the show lasts, from its start and end. A show that
 * ends after midnight (22:00 → 02:00) lasts 4h, not -20h
 */
export const durationLabel = (
	start: string | null | undefined,
	end: string | null | undefined
): string | null => {
	const from = minutesOf(start);
	const to = minutesOf(end);
	if (from === null || to === null || from === to) return null;
	const total = (to - from + 24 * 60) % (24 * 60);
	const hours = Math.floor(total / 60);
	const minutes = total % 60;
	if (hours === 0) return `${minutes} min`;
	return minutes ? `${hours}h${String(minutes).padStart(2, "0")}` : `${hours}h`;
};

export type FactKey = "transport" | "audience" | "eventType" | "duration";

export interface EventFact {
	key: FactKey;
	label: string;
	/** What the card shows ("" = nothing yet) */
	value: string;
	/**
	 * Came from the proposal: shown as it is. Otherwise the person types it
	 * (Felipe, 10/12: "vem da proposta e, se faltar, edita")
	 */
	fromProposal: boolean;
}

/**
 * The four cards on top of the checklist and of both PDFs: transport,
 * audience, event type and duration. The proposal has no audience field, so
 * that one is always typed
 */
export const eventFacts = (
	event: ChecklistEvent,
	state: Pick<
		EventChecklistState,
		"audience" | "transport" | "eventType" | "duration"
	>
): Array<EventFact> => {
	const fromEvent: Record<FactKey, string | null> = {
		transport: transportLabel(event),
		audience: null,
		eventType: event.eventType,
		duration: durationLabel(event.startTime, event.endTime),
	};
	const typed: Record<FactKey, string | undefined> = {
		transport: state.transport,
		audience: state.audience,
		eventType: state.eventType,
		duration: state.duration,
	};
	const labels: Record<FactKey, string> = {
		transport: "Transporte",
		audience: "Público",
		eventType: "Tipo do evento",
		duration: "Duração",
	};

	return (["transport", "audience", "eventType", "duration"] as const).map(
		(key) => {
			const known = fromEvent[key]?.trim();
			return known
				? { key, label: labels[key], value: known, fromProposal: true }
				: {
						key,
						label: labels[key],
						value: typed[key]?.trim() ?? "",
						fromProposal: false,
					};
		}
	);
};

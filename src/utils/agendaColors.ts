/**
 * One color per kind of booking, so the day and the events under it match
 * (Felipe, 10/12 meeting):
 * - blocked: the event takes the whole day (red, "Indisponível")
 * - shared: the event still allows others that day (amber, "A Consultar")
 * - preReservation: accepted proposal not confirmed in the agenda yet (blue,
 *   only the professional sees it)
 */
export type AgendaTone = "blocked" | "shared" | "preReservation";

export const eventTone = (availabilityOtherEvents: boolean): AgendaTone =>
	availabilityOtherEvents ? "shared" : "blocked";

/** Event label under the day, in the month view */
export const TONE_CHIP: Record<AgendaTone, string> = {
	blocked: "bg-[#FEE4E2] text-[#B42318]",
	shared: "bg-[#FEF0C7] text-[#B54708]",
	preReservation: "bg-[#D1E9FF] text-[#175CD3]",
};

/** Small dot under the day on phones, where the labels don't fit */
export const TONE_DOT: Record<AgendaTone, string> = {
	blocked: "bg-[#D92D20]",
	shared: "bg-[#DC6803]",
	preReservation: "bg-[#2E90FA]",
};

/** Event card in the day's list */
export const TONE_CARD: Record<AgendaTone, string> = {
	blocked: "border-[#D92D20] bg-[#FEF3F2] text-[#B42318]",
	shared: "border-[#DC6803] bg-[#FFFAEB] text-[#B54708]",
	preReservation: "border-[#2E90FA] bg-[#EFF8FF] text-[#175CD3]",
};

export const TONE_LABEL: Record<AgendaTone, string> = {
	blocked: "Indisponível para outros eventos",
	shared: "Permite outros eventos no dia",
	preReservation: "Pré-reserva",
};

/**
 * What the professional should notice on an event booked from a proposal,
 * without opening it (Felipe, 10/12: "esse aqui não pagou, vou cobrar ou
 * tirar da agenda"):
 * - payment: signed, the down payment hasn't arrived
 * - lost: the proposal was cancelled or expired, the date is still blocked
 */
export type ProposalAlert = "payment" | "lost";

export const proposalAlert = (
	status: string | undefined
): ProposalAlert | null => {
	if (status === "AguardandoPagamento") return "payment";
	if (status === "Cancelada" || status === "Vencida") return "lost";
	return null;
};

/** The day's dot follows its most restrictive event */
export const dayTone = (
	events: Array<{ availabilityOtherEvents: boolean }>
): AgendaTone | null => {
	if (events.length === 0) return null;
	return events.some((event) => !event.availabilityOtherEvents)
		? "blocked"
		: "shared";
};

/**
 * Link between an agenda event and the proposal that booked it.
 *
 * The agenda API has no proposal field yet, so the link lives in the event's
 * description, written when the professional confirms a pre-reservation.
 * Temporary: once the back-end stores the proposal id on the event, read it
 * from there and drop the parsing.
 */

export const reservationDescription = (proposalId: number) =>
	`Reserva da proposta nº ${proposalId}`;

// "proposta nº 123" anywhere in the text, so a description the professional
// added to still keeps the link
const PROPOSAL_NUMBER = /proposta\s+n[º°o.]?\s*(\d+)/i;

/** The proposal number written in an event description, if any */
export const proposalIdFromDescription = (
	description: string | null | undefined
): number | null => {
	const match = description?.match(PROPOSAL_NUMBER);
	return match ? Number(match[1]) : null;
};

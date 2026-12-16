import { describe, expect, it } from "vitest";
import { dayTone, eventTone, proposalAlert } from "../agendaColors";
import {
	proposalIdFromDescription,
	reservationDescription,
} from "../agendaProposalLink";

// The event label has the same color as its day (Felipe, 10/12 meeting)
describe("agenda colors", () => {
	it("an event that takes the whole day is red, one that allows others is amber", () => {
		expect(eventTone(false)).toBe("blocked");
		expect(eventTone(true)).toBe("shared");
	});

	it("the day's dot follows its most restrictive event", () => {
		expect(dayTone([])).toBeNull();
		expect(dayTone([{ availabilityOtherEvents: true }])).toBe("shared");
		expect(
			dayTone([
				{ availabilityOtherEvents: true },
				{ availabilityOtherEvents: false },
			])
		).toBe("blocked");
	});
});

describe("agenda event → proposal link", () => {
	it("reads back the number the confirmation writes", () => {
		expect(proposalIdFromDescription(reservationDescription(345))).toBe(345);
	});

	it("finds it inside a longer description, with other spellings of nº", () => {
		expect(proposalIdFromDescription("Som próprio. Proposta n° 12")).toBe(12);
		expect(proposalIdFromDescription("reserva da proposta no 9")).toBe(9);
	});

	it("events without a proposal have no link", () => {
		expect(proposalIdFromDescription("Ensaio geral")).toBeNull();
		expect(proposalIdFromDescription("")).toBeNull();
		expect(proposalIdFromDescription(undefined)).toBeNull();
	});
});

// What the band should notice on the calendar without opening the event
describe("proposal alert on an agenda event", () => {
	it("waiting for the down payment", () => {
		expect(proposalAlert("AguardandoPagamento")).toBe("payment");
	});

	it("cancelled or expired while the date is still blocked", () => {
		expect(proposalAlert("Cancelada")).toBe("lost");
		expect(proposalAlert("Vencida")).toBe("lost");
	});

	it("nothing for a proposal on track or an event without one", () => {
		expect(proposalAlert("Aceita")).toBeNull();
		expect(proposalAlert("ContratacaoConcluida")).toBeNull();
		expect(proposalAlert(undefined)).toBeNull();
	});
});

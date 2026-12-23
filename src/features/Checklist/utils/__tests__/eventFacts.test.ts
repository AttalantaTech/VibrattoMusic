import { describe, expect, it } from "vitest";
import type { ChecklistEvent } from "../../types";
import { durationLabel, eventFacts } from "../eventFacts";

const hired: ChecklistEvent = {
	key: "proposta-10",
	origin: "vibratto",
	date: "2026-12-20",
	startTime: "20:00:00",
	endTime: "23:30:00",
	title: "Casamento · Ana",
	client: "Ana",
	place: "Recife - PE",
	eventType: "Casamento",
	inAgenda: true,
	proposal: {
		id: 10,
		identificadorUnico: "abc",
		status: "ContratacaoConcluida",
		signedByClient: true,
		signedByProfessional: true,
		hasDownPayment: false,
		downPaymentPaid: false,
		transport: true,
		lodging: false,
		dressingRoom: false,
		stageStructure: false,
	},
};

const standalone: ChecklistEvent = {
	key: "avulso-1",
	origin: "avulso",
	date: "2026-12-21",
	startTime: null,
	endTime: null,
	title: "Aniversário",
	client: null,
	place: null,
	eventType: null,
	inAgenda: false,
};

// The four cards on top of the checklist and of both PDFs (Felipe, 10/12)
describe("eventFacts", () => {
	it("tells how long the show lasts, even past midnight", () => {
		expect(durationLabel("20:00:00", "23:30:00")).toBe("3h30");
		expect(durationLabel("22:00", "02:00")).toBe("4h");
		expect(durationLabel("20:00", "20:45")).toBe("45 min");
		expect(durationLabel("20:00", null)).toBeNull();
	});

	it("takes transport, type and duration from the proposal", () => {
		const facts = eventFacts(hired, { audience: "200" });
		expect(facts).toEqual([
			{
				key: "transport",
				label: "Transporte",
				value: "Por conta do contratante",
				fromProposal: true,
			},
			{ key: "audience", label: "Público", value: "200", fromProposal: false },
			{
				key: "eventType",
				label: "Tipo do evento",
				value: "Casamento",
				fromProposal: true,
			},
			{ key: "duration", label: "Duração", value: "3h30", fromProposal: true },
		]);
	});

	it("keeps what the proposal says even if something was typed", () => {
		const facts = eventFacts(hired, { eventType: "Festa" });
		expect(facts.find((fact) => fact.key === "eventType")?.value).toBe(
			"Casamento"
		);
	});

	it("lets the person type what is missing", () => {
		const facts = eventFacts(standalone, {
			transport: " Van da banda ",
			duration: "2h",
		});
		expect(facts.map((fact) => [fact.value, fact.fromProposal])).toEqual([
			["Van da banda", false],
			["", false],
			["", false],
			["2h", false],
		]);
	});
});

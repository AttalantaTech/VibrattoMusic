import { describe, expect, it } from "vitest";
import {
	hasDownPayment,
	isRealized,
	isShowEvent,
	monthSummary,
} from "../showEvents";
import { show } from "./showFactory";

const today = new Date(2026, 11, 15, 15, 0);

// Meus shows › Eventos (Felipe, 10/12; rules decided by Danilo on 15/12)
describe("showEvents", () => {
	it("an event is a proposal from the acceptance on", () => {
		expect(isShowEvent(show({ status: "Aceita" }))).toBe(true);
		expect(isShowEvent(show({ status: "AguardandoPagamento" }))).toBe(true);
		expect(isShowEvent(show({ status: "ContratacaoConcluida" }))).toBe(true);
		// Still in negotiation, or dropped after the acceptance: out for now
		expect(isShowEvent(show({ status: "Pendente" }))).toBe(false);
		expect(isShowEvent(show({ status: "Cancelada" }))).toBe(false);
		expect(isShowEvent(show({ status: "Vencida" }))).toBe(false);
	});

	it("a hired show whose day is gone was realized", () => {
		expect(isRealized(show({ dataInicio: "2026-12-14T00:00:00" }), today)).toBe(
			true
		);
		// The day itself is not gone yet
		expect(isRealized(show({ dataInicio: "2026-12-15T00:00:00" }), today)).toBe(
			false
		);
	});

	it("a past show still waiting for the payment keeps that status", () => {
		expect(
			isRealized(
				show({
					status: "AguardandoPagamento",
					dataInicio: "2026-12-01T00:00:00",
				}),
				today
			)
		).toBe(false);
	});

	it("knows which shows ask for a down payment", () => {
		expect(hasDownPayment(show({ possuiSinalPagamento: true }))).toBe(true);
		expect(hasDownPayment(show({ status: "AguardandoPagamento" }))).toBe(true);
		expect(hasDownPayment(show({ sinalPago: true }))).toBe(true);
		expect(hasDownPayment(show())).toBe(false);
	});

	it("sums up the month", () => {
		const shows = [
			show({ id: 1, valor: 6000, dataInicio: "2026-12-05T00:00:00" }),
			show({
				id: 2,
				valor: 2500.5,
				status: "AguardandoPagamento",
			}),
			show({
				id: 3,
				valor: 1500,
				status: "Aceita",
				possuiSinalPagamento: true,
				sinalPago: true,
			}),
		];

		expect(monthSummary(shows, today)).toEqual({
			shows: 3,
			realized: 1,
			total: 10000.5,
			withDownPayment: 2,
			downPaymentsPaid: 1,
		});
	});
});

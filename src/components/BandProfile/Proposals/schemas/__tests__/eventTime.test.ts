import { describe, expect, it } from "vitest";
import {
	checkAvailabilityValidationSchema,
	type CheckAvailabilityForm,
} from "../checkAvailability.schema";

const check: CheckAvailabilityForm = {
	idTipoEvento: 1,
	descricao: "",
	local: "Rio de Janeiro - RJ",
	dataEvento: "2026-12-12",
	horaInicio: "",
};

const errorsOf = (data: CheckAvailabilityForm) => {
	const result = checkAvailabilityValidationSchema.safeParse(data);
	return result.success
		? []
		: result.error.issues.map(
				(issue) => `${String(issue.path[0])}: ${issue.message}`
			);
};

// Availability check: only the optional start time. The duration is no
// longer asked (16/12); the band sets it in the proposal, where it stays
// required (proposal.schema.test)
describe("event time (availability check)", () => {
	it("no start time and no duration: valid", () => {
		expect(errorsOf(check)).toEqual([]);
	});

	it("a start time is checked when filled in", () => {
		expect(errorsOf({ ...check, horaInicio: "20:00" })).toEqual([]);
		expect(errorsOf({ ...check, horaInicio: "25:00" })).toEqual([
			"horaInicio: Formato de hora inválido",
		]);
	});

	it("the form has no duration field", () => {
		const parsed = checkAvailabilityValidationSchema.parse({
			...check,
			duracao: "03:00:00",
		});
		expect("duracao" in parsed).toBe(false);
	});
});

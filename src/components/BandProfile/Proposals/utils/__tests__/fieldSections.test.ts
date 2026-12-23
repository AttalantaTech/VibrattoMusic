import { describe, expect, it } from "vitest";
import { sectionOfField, sectionsWithErrors } from "../fieldSections";

// "Enviar Proposta" with something missing opens the section that holds it
describe("proposal form sections", () => {
	it("the value and the payment fields are in Condições de Pagamento", () => {
		expect(sectionOfField("valor")).toBe("paymentConditions");
		expect(sectionOfField("formaPagamento")).toBe("paymentConditions");
		expect(sectionOfField("valorSinalPagamento")).toBe("paymentConditions");
	});

	it("the event's fields are in Dados do Evento", () => {
		expect(sectionOfField("dataEvento")).toBe("eventData");
		expect(sectionOfField("duracao")).toBe("eventData");
	});

	it("opens every section with something missing", () => {
		expect(sectionsWithErrors(["valor", "duracao", "formaPagamento"])).toEqual(
			new Set(["paymentConditions", "eventData"])
		);
	});
});

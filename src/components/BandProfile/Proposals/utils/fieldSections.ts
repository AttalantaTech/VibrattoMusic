/** The proposal form's sections (each one an accordion that may be closed) */
export type ProposalSection =
	| "eventData"
	| "paymentConditions"
	| "includedServices"
	| "digitalContract";

const PAYMENT_FIELDS = new Set([
	"valor",
	"formaPagamento",
	"idCondicoesPagamento",
	"tipoSinalPagamento",
	"valorSinalPagamento",
]);

const SERVICE_FIELDS = new Set([
	"camarimIncluso",
	"transporteIncluso",
	"acomodacaoInclusa",
	"estruturaPalcoSomIluminacaoInclusa",
	"notaFiscalInclusa",
	"geradorIncluso",
]);

/** The section a field is in (the event's data holds all the others) */
export const sectionOfField = (field: string): ProposalSection => {
	if (PAYMENT_FIELDS.has(field)) return "paymentConditions";
	if (SERVICE_FIELDS.has(field)) return "includedServices";
	return "eventData";
};

/** The sections holding fields with errors, so they can be opened */
export const sectionsWithErrors = (
	fields: ReadonlyArray<string>
): Set<ProposalSection> => new Set(fields.map(sectionOfField));

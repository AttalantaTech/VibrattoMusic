import { onlyAlphanumeric } from "@/utils/validation";
import { HIRING_CONCLUDED_TITLE } from "./hiringConcluded";

export interface MessageLink {
	label: string;
	url: string;
}

interface BaseContext {
	recipientName?: string;
	link?: MessageLink;
}

export interface StatusPayloads {
	budgetRequested: {
		eventTypeLabel: string;
		description?: string;
		date: string;
		startTime?: string | null;
		location: string;
	};
	proposalRequested: {
		eventTypeLabel: string;
		description?: string;
		date: string;
		startTime?: string | null;
		duration?: string | null;
		location: string;
		// What the professional typed below the standard description
		complement?: string;
		// Answer to a rejected proposal
		counterProposal?: boolean;
	};

	proposalAccepted: Record<string, never>;
	/** Both had signed: the conclusion card follows (else it waits for the signatures) */
	proposalPaidSign: { contractSigned?: boolean };
	/** Both signed and, when there is one, the down payment was confirmed */
	hiringConcluded: { downPayment?: boolean };
	/** The contractor asked for another proposal when refusing this one */
	proposalRejected: { reason: string; acceptsCounterProposal?: boolean };
	proposalCanceled: { reason?: string };
	contractCreated: Record<string, never>;
	/** The contractor asks to change clauses before signing */
	clauseRevisionRequested: { clauses: Array<RequestedClause> };
	/** The band's answer, clause by clause */
	clauseRevisionAnswered: { results: Array<ClauseRevisionResult> };
}

export interface RequestedClause {
	numero: number;
	titulo: string;
	original: string;
	sugestao: string;
}

export type ClauseDecision = "applied" | "edited" | "kept";

export interface ClauseRevisionResult {
	numero: number;
	titulo: string;
	decision: ClauseDecision;
	/** The clause's text after the answer */
	texto: string;
	/** Why the original was kept */
	justificativa?: string;
}

export type StatusMessageType = keyof StatusPayloads;

/**
 * Security: All text provided by the user undergoes escapeHtml. Every
 * occurrence (it used to replace only the first of each character, so in
 * "<b>a</b><i>b</i>" the second tag went through; DOMPurify still cleaned it)
 */
const escapeHtml = (value: string): string =>
	String(value ?? "")
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#39;");

/** Only accepts http(s) and relative paths (blocks javascript:, data:, etc.) */
const safeUrl = (url: string): string =>
	/^(https?:\/\/|\/)/i.test(url) ? url : "#";

/** Reusable UI blocks */
type Variant = "info" | "success" | "danger" | "neutral";

const variants: Record<
	Variant,
	{ border: string; title: string; button: string }
> = {
	info: {
		border: "border-blue-200 bg-blue-50",
		title: "",
		button: "bg-sky-400 hover:bg-sky-500",
	},
	success: {
		border: "border-green-200 bg-green-50",
		title: "",
		button: "bg-green-600 hover:bg-green-700",
	},
	danger: {
		border: "border-red-200 bg-red-50",
		title: "",
		button: "bg-red-600 hover:bg-red-700",
	},
	neutral: {
		border: "border-gray-200 bg-gray-50",
		title: "",
		button: "bg-gray-600 hover:bg-gray-700",
	},
};

// Also identifies budget cards sent before they had their own link
export const BUDGET_REQUEST_TITLE = "Nova solicitação de orçamento";
export const CLAUSE_REVISION_TITLE = "Pedido de ajuste de cláusula";
export const CLAUSE_ANSWER_TITLE = "Resposta ao ajuste de cláusula";

type Row = { icon: string; label: string; value: string | null | undefined };

const renderRow = ({ icon, label, value }: Row) =>
	`<div class="flex items-start gap-2">
		<span class="shrink-0" aria-hidden="true">${icon}</span>
		<span class="min-w-0 break-words text-gray-700"><span class="font-medium text-gray-900">${escapeHtml(label)}:</span> ${escapeHtml(value || "")}</span>
	</div>`;

// Exported for the budget cards sent without a link (see budgetRequestCard)
export const renderLink = (link: MessageLink | undefined, variant: Variant) =>
	link
		? `<a href="${escapeHtml(safeUrl(link.url))}" class="inline-flex w-fit items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold text-white no-underline transition-colors hover:underline ${variants[variant].button}">🔗 ${escapeHtml(link.label)}</a>`
		: "";

const renderCard = (params: {
	variant: Variant;
	title: string;
	subtitle?: string;
	bodyHtml?: string;
	rows?: Array<Row | null>;
	/** Blocks of their own (already escaped), below the rows */
	blocksHtml?: string;
	link?: MessageLink;
}) => {
	const v = variants[params.variant];
	const rows = (params.rows ?? []).filter(
		(row): row is Row => row !== null && Boolean(row.value)
	);

	return `<div class="flex w-full max-w-sm flex-col gap-2 rounded-lg text-sm leading-relaxed shadow-sm">
	<p class="text-base font-semibold ${v.title}">${params.title}</p>
	${params.subtitle ? `<p>${escapeHtml(params.subtitle)}</p>` : ""}
	${params.bodyHtml ? `<p>${params.bodyHtml}</p>` : ""}
	${rows.length > 0 ? `<div class="flex flex-col gap-1.5 rounded-lg border p-3 ${v.border}">${rows.map(renderRow).join("")}</div>` : ""}
	${params.blocksHtml ?? ""}
	${renderLink(params.link, params.variant)}
</div>`;
};

export const formatDocument = (document: string): string => {
	const raw = onlyAlphanumeric(document);
	if (raw.length === 11) {
		return raw.replace(/^(.{3})(.{3})(.{3})(.{2})$/, "$1.$2.$3-$4");
	}
	if (raw.length === 14) {
		return raw.replace(/^(.{2})(.{3})(.{3})(.{4})(.{2})$/, "$1.$2.$3/$4-$5");
	}
	return document;
};

const greeting = (name?: string) => (name ? `Olá ${name}` : "Olá");

const clauseBox = (numero: number, inner: string) =>
	`<div data-clause-number="${numero}" class="flex flex-col gap-1 rounded-lg border border-gray-200 bg-white/70 p-3">${inner}</div>`;

const clauseTitle = (numero: number, titulo: string) =>
	`<p data-clause-title class="font-medium text-gray-900">${numero}. ${escapeHtml(titulo)}</p>`;

const clauseText = (attribute: string, text: string) =>
	`<p ${attribute} class="whitespace-pre-wrap break-words text-gray-700">${escapeHtml(text)}</p>`;

function renderRequestedClause(clause: RequestedClause): string {
	return clauseBox(
		clause.numero,
		`${clauseTitle(clause.numero, clause.titulo)}
		<p class="text-xs font-semibold uppercase text-gray-500">Sugestão</p>
		${clauseText("data-clause-suggestion", clause.sugestao)}
		<details class="text-xs"><summary class="cursor-pointer text-gray-500">Ver texto atual</summary>${clauseText("data-clause-original", clause.original)}</details>`
	);
}

const DECISION_LABEL: Record<ClauseDecision, string> = {
	applied: "✅ Sugestão aplicada",
	edited: "✏️ Atualizada com ajustes do profissional",
	kept: "↩️ Mantida como estava",
};

function renderClauseResult(result: ClauseRevisionResult): string {
	return clauseBox(
		result.numero,
		`${clauseTitle(result.numero, result.titulo)}
		<p data-clause-decision="${result.decision}" class="text-xs font-semibold text-gray-600">${DECISION_LABEL[result.decision]}</p>
		${result.decision === "kept" && result.justificativa ? `<p class="text-gray-700"><span class="font-medium">Motivo:</span> ${escapeHtml(result.justificativa)}</p>` : ""}
		${result.decision !== "kept" ? `<details class="text-xs"><summary class="cursor-pointer text-gray-500">Ver texto novo</summary>${clauseText("data-clause-text", result.texto)}</details>` : ""}`
	);
}

/** Models */
type Template<K extends StatusMessageType> = (
	context: BaseContext & StatusPayloads[K]
) => string;

const statusTemplates: { [K in StatusMessageType]: Template<K> } = {
	budgetRequested: (c) =>
		renderCard({
			variant: "info",
			title: `🎵 ${BUDGET_REQUEST_TITLE}`,
			subtitle: `${greeting(c.recipientName)}, que boa notícia! Você recebeu uma solicitação de orçamento.`,
			rows: [
				{ icon: "🎤", label: "Tipo de evento", value: c.eventTypeLabel || "-" },
				{ icon: "📝", label: "Descrição", value: c.description },
				{ icon: "📅", label: "Data", value: c.date },
				{ icon: "⏰", label: "Início", value: c.startTime || "Não definido" },
				// No duration: the availability check doesn't ask it (16/12)
				{ icon: "📍", label: "Local", value: c.location },
			],
			link: c.link,
		}),
	proposalRequested: (c) =>
		renderCard({
			variant: "info",
			title: c.counterProposal
				? "🔁 Contraproposta recebida!"
				: "🎵 Proposta criada!",
			subtitle: c.counterProposal
				? `${greeting(c.recipientName)}, você recebeu uma contraproposta. Confira os dados.`
				: `${greeting(c.recipientName)}, uma proposta foi criada. confira os dados.`,
			rows: [
				{ icon: "🎤", label: "Tipo de evento", value: c.eventTypeLabel || "-" },
				{ icon: "📝", label: "Descrição", value: c.description },
				{ icon: "🗒️", label: "Complemento", value: c.complement },
				{ icon: "📅", label: "Data", value: c.date },
				{ icon: "⏰", label: "Início", value: c.startTime || "Não definido" },
				{ icon: "⏳", label: "Duração", value: c.duration || "Não definido" },
				{ icon: "📍", label: "Local", value: c.location },
			],
			link: c.link,
		}),
	proposalAccepted: (c) =>
		renderCard({
			variant: "success",
			title: "🎉 Proposta aceita!",
			subtitle: `${greeting(c.recipientName)}, sua proposta foi aceita.`,
			link: c.link,
		}),
	proposalPaidSign: (c) =>
		renderCard({
			variant: "success",
			title: "🎉 Pagamento do sinal confirmado!",
			subtitle: `${greeting(c.recipientName)}, o contratado confirmou o recebimento do sinal.${
				c.contractSigned
					? ""
					: " A contratação será concluída assim que o contrato for assinado pelas duas partes."
			}`,
			link: c.link,
		}),
	// Read by both sides, so it greets nobody
	hiringConcluded: (c) =>
		renderCard({
			variant: "success",
			title: `✅ ${HIRING_CONCLUDED_TITLE}`,
			subtitle: `O contrato foi assinado pelas duas partes${
				c.downPayment ? " e o sinal foi confirmado" : ""
			}. Está tudo certo para o evento.`,
			link: c.link,
		}),

	proposalRejected: (c) =>
		renderCard({
			variant: "danger",
			title: "❌ Proposta recusada",
			subtitle: `${greeting(c.recipientName)}, infelizmente uma proposta foi recusada.`,
			rows: [
				{ icon: "📝", label: "Motivo", value: c.reason },
				// The band answers from the card's link (or from Vendas)
				c.acceptsCounterProposal
					? {
							icon: "🔁",
							label: "Contraproposta",
							value:
								"o contratante aceita receber uma contraproposta. Abra o link abaixo para enviar.",
						}
					: null,
			],
			link: c.link,
		}),

	proposalCanceled: (c) =>
		renderCard({
			variant: "neutral",
			title: "🚫 Proposta cancelada",
			subtitle: `${greeting(c.recipientName)}, uma proposta foi cancelada.`,
			rows: [{ icon: "📝", label: "Motivo", value: c.reason }],
			link: c.link,
		}),

	// Each clause carries its number, current text and suggestion in data-*
	// attributes: the band's review reads them back from the card
	clauseRevisionRequested: (c) =>
		renderCard({
			variant: "info",
			title: `✏️ ${CLAUSE_REVISION_TITLE}`,
			subtitle: `${greeting(c.recipientName)}, o contratante leu o contrato e sugeriu ${
				c.clauses.length === 1
					? "um ajuste"
					: `ajustes em ${c.clauses.length} cláusulas`
			} antes de assinar. Nada foi alterado: você decide.`,
			blocksHtml: c.clauses.map(renderRequestedClause).join(""),
			link: c.link,
		}),

	clauseRevisionAnswered: (c) =>
		renderCard({
			variant: c.results.every((result) => result.decision === "kept")
				? "neutral"
				: "success",
			title: `📄 ${CLAUSE_ANSWER_TITLE}`,
			subtitle: `${greeting(c.recipientName)}, o profissional respondeu ao seu pedido. Confira o contrato e, se estiver tudo certo, assine.`,
			blocksHtml: c.results.map(renderClauseResult).join(""),
			link: c.link,
		}),

	contractCreated: (c) =>
		renderCard({
			variant: "success",
			title: "📄 Contrato disponível",
			subtitle: `${greeting(c.recipientName)}, o contrato foi gerado e está disponível.`,
			link: c.link,
		}),
};

/** Returns an HTML string ready for <MessageHtml html={...} />. */
export const buildStatusMessage = <K extends StatusMessageType>(
	type: K,
	context: BaseContext & StatusPayloads[K]
): string => statusTemplates[type](context);

const appUrl = (path: string) =>
	`${import.meta.env["VITE_VIBRATTO_FRONT_BASE_URL"]}${path}`;

export const entityLinks = {
	proposalTab: (id: number | string): MessageLink => ({
		label: "Ver proposta",
		url: appUrl(`band/me?tab=hires&id=${id}`),
	}),
	// Opens the hiring progress over the chat (older apps open the proposal)
	hiringProgress: (id: number | string): MessageLink => ({
		label: "Acompanhar contratação",
		url: appUrl(`band/me?tab=hires&id=${id}&andamento=1`),
	}),
	// Opens without login, for people who don't have an account
	proposalPublic: (identificadorUnico: string): MessageLink => ({
		label: "Ver proposta",
		url: appUrl(`proposta/${identificadorUnico}`),
	}),
	// Opens the conversation's budget requests (the id is the budget's)
	budgetRequest: (id: number | string): MessageLink => ({
		label: "Ver solicitação",
		url: appUrl(`band/me?tab=messages&orcamento=${id}`),
	}),
	// The band reviews the request from the card (the chat reads the card)
	clauseRevision: (id: number | string): MessageLink => ({
		label: "Ver pedido de ajuste",
		url: appUrl(`band/me?tab=hires&id=${id}&revisao=1`),
	}),
	// Opens the proposal's contract over the chat
	proposalContract: (id: number | string): MessageLink => ({
		label: "Ver contrato",
		url: appUrl(`band/me?tab=hires&id=${id}&contrato=1`),
	}),
	contractTab: (id: number | string): MessageLink => ({
		label: "Ver contrato",
		url: appUrl(`band/me?tab=contracts&id=${id}`),
	}),
};

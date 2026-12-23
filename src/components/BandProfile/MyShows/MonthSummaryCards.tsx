import { CalendarCheck, DollarSign, HandCoins } from "lucide-react";
import type { ReactNode } from "react";
import { handleCurrencyFormatting } from "@/utils";
import type { MonthSummary } from "./showEvents";

const plural = (count: number, one: string, many: string) =>
	`${count} ${count === 1 ? one : many}`;

const Card = ({
	icon,
	label,
	value,
	detail,
}: {
	icon: ReactNode;
	label: string;
	value: string;
	detail?: string;
}) => (
	<div className="flex flex-1 items-start gap-3 rounded-lg border border-gray-200 bg-gray-50 p-4">
		<div className="rounded-lg border border-gray-300 bg-white p-2 text-gray-600">
			{icon}
		</div>
		<div className="min-w-0">
			<p className="text-sm text-gray-600">{label}</p>
			<p className="text-xl font-bold text-gray-900">{value}</p>
			{detail ? <p className="text-xs text-gray-500">{detail}</p> : null}
		</div>
	</div>
);

/**
 * The month's closing at a glance (Felipe, 10/12). Only what the proposals
 * already carry: when each payment arrived is not in the API yet
 */
export const MonthSummaryCards = ({
	summary,
	allMonths = false,
}: {
	summary: MonthSummary;
	/** "Todos os meses" is chosen: the totals are of every month */
	allMonths?: boolean;
}) => {
	const toRealize = summary.shows - summary.realized;
	const average = summary.shows > 0 ? summary.total / summary.shows : 0;

	return (
		<div className="flex w-full flex-col gap-3 sm:flex-row">
			<Card
				icon={<CalendarCheck size={18} />}
				label={allMonths ? "Shows" : "Shows no mês"}
				value={String(summary.shows)}
				detail={`${plural(summary.realized, "realizado", "realizados")} · ${plural(toRealize, "a realizar", "a realizar")}`}
			/>
			<Card
				icon={<DollarSign size={18} />}
				label={allMonths ? "Valor total" : "Valor do mês"}
				value={`R$ ${handleCurrencyFormatting(summary.total)}`}
				detail={
					summary.shows > 1
						? `Média de R$ ${handleCurrencyFormatting(average)} por show`
						: undefined
				}
			/>
			<Card
				icon={<HandCoins size={18} />}
				label="Sinal pago"
				value={
					summary.withDownPayment > 0
						? `${summary.downPaymentsPaid} de ${summary.withDownPayment}`
						: "Sem sinal"
				}
				detail={
					summary.withDownPayment > summary.downPaymentsPaid
						? `${plural(
								summary.withDownPayment - summary.downPaymentsPaid,
								"aguardando confirmação",
								"aguardando confirmação"
							)}`
						: undefined
				}
			/>
		</div>
	);
};

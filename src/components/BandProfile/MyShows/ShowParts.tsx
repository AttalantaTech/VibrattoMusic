import { format, parseISO } from "date-fns";
import { CheckCircle2 } from "lucide-react";
import type { ProposalResponse } from "@/api/types";
import { ProposalStatusCard } from "@/components/BandProfile/Proposals/components/ProposalStatusCard";
import { isRealized } from "./showEvents";

/** The other party: a registered contractor, or the name typed in a standalone proposal */
export const clientOf = (show: ProposalResponse) =>
	show.contratante?.nome || show.nomeContratante || "Contratante";

// Spelled out: date-fns's pt-BR "EEE" gives the full name ("domingo")
const WEEKDAYS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

/** "sáb", "20/12" and "20/12/2026"; read from the text so UTC-3 can't move the day */
export const dayParts = (show: ProposalResponse) => {
	if (!show.dataInicio) return null;
	const day = parseISO(show.dataInicio.slice(0, 10));
	return {
		weekday: WEEKDAYS[day.getDay()] ?? "",
		date: format(day, "dd/MM"),
		fullDate: format(day, "dd/MM/yyyy"),
	};
};

/** "Realizado" once a hired show's day is gone, else the proposal's status */
export const ShowStatusBadge = ({ show }: { show: ProposalResponse }) =>
	isRealized(show) ? (
		<div className="flex">
			<div className="flex items-center gap-2 rounded-md border border-gray-300 bg-gray-100 px-1 py-0.5 text-[12px] font-bold text-gray-700">
				<CheckCircle2 size={14} />
				Realizado
			</div>
		</div>
	) : (
		<ProposalStatusCard name={show.status.nome} />
	);

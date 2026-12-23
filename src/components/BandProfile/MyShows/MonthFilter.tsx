import { ChevronLeft, ChevronRight } from "lucide-react";
import { Select } from "@/components/forms/Select/Select";
import { Button } from "@/components/ui/Button/Button";
import type { MonthKey, MonthOption } from "./monthGroups";

export const ALL_MONTHS = "Todos os meses";

type MonthFilterProps = {
	/** Months that have something, newest first (monthOptions) */
	options: Array<MonthOption>;
	/** The month shown; null = every month */
	value: MonthKey | null;
	onChange: (month: MonthKey | null) => void;
};

/**
 * ‹ Dezembro de 2026 (3) ›: the month list of Meus shows. The arrows walk
 * only through months that have something, so an empty month never takes a
 * click; the "x" of the selector goes back to every month
 */
export const MonthFilter = ({ options, value, onChange }: MonthFilterProps) => {
	const index = options.findIndex((option) => option.key === value);
	// The list is newest first: the month before is the next item
	const previous = index >= 0 ? options[index + 1] : undefined;
	const next = index > 0 ? options[index - 1] : undefined;

	const selectOptions = options.map((option) => ({
		value: option.key,
		label: `${option.label} (${option.count})`,
	}));

	return (
		<div className="flex w-full items-center gap-2 sm:w-auto">
			<Button
				variant="secondary"
				size="sm"
				aria-label="Mês anterior"
				title={previous ? previous.label : undefined}
				disabled={!previous}
				onClick={() => {
					if (previous) onChange(previous.key);
				}}
			>
				<ChevronLeft size={16} />
			</Button>
			<div className="min-w-0 flex-1 sm:w-64 sm:flex-none">
				<Select
					name="monthFilter"
					options={selectOptions}
					placeholder={ALL_MONTHS}
					selectedOptions={selectOptions.filter(
						(option) => option.value === value
					)}
					setSelectedOptions={(selected) => {
						onChange(selected[0]?.value ?? null);
					}}
				/>
			</div>
			<Button
				variant="secondary"
				size="sm"
				aria-label="Próximo mês"
				title={next ? next.label : undefined}
				disabled={!next}
				onClick={() => {
					if (next) onChange(next.key);
				}}
			>
				<ChevronRight size={16} />
			</Button>
		</div>
	);
};

import { useState } from "react";
import {
	addMonths,
	subMonths,
	format,
	startOfMonth,
	endOfMonth,
	startOfWeek,
	endOfWeek,
	addDays,
	isSameMonth,
	isSameDay,
	isToday,
	isBefore,
	startOfDay,
} from "date-fns";
import { ptBR } from "date-fns/locale/pt-BR";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { AgendaDateStatus, ScheduleApiResponse } from "@/api/types";
import { formatInTimeZone, toZonedTime } from "date-fns-tz";
import { TIME_ZONE } from "@/utils";

interface DatePickerProps {
	onSelectDate: (value: Date | null) => void;
	onModal?: (value: boolean) => void;
	mode?: "default" | "check-availability";
	checkDate?: { date: Date; status: AgendaDateStatus };
	currentMonth?: Date;
	setCurrentMonth?: (date: Date) => void;
	events?: Array<ScheduleApiResponse>;
	/**
	 * The agenda could not be loaded (e.g. 403 for who isn't the owner): the
	 * days have no status, so nothing may look "Disponível"
	 */
	availabilityUnknown?: boolean;
}

function capitalize(text: string) {
	return text.charAt(0).toUpperCase() + text.slice(1);
}

export function DatePicker({
	onSelectDate,
	onModal,
	mode = "default",
	currentMonth = new Date(),
	setCurrentMonth,
	events = [],
	availabilityUnknown = false,
}: DatePickerProps) {
	const [selectedDate, setSelectedDate] = useState<Date | null>(null);
	// Blocked day the client clicked: explained below the calendar
	const [blockedDate, setBlockedDate] = useState<Date | null>(null);

	const statusOn = (date: Date): AgendaDateStatus | undefined => {
		const formattedDate = format(date, "dd/MM/yyyy");
		return events.find(
			(event) =>
				formatInTimeZone(event.data, TIME_ZONE, "dd/MM/yyyy") === formattedDate
		)?.status;
	};

	const handleSelectedDate = (date: Date | null) => {
		setBlockedDate(null);

		if (!date) {
			onSelectDate(null);
			setSelectedDate(null);

			return;
		}

		if (mode === "default") {
			setSelectedDate(date);
			onSelectDate(date);
			if (onModal) onModal(false);

			return;
		}

		// A blocked day can't be picked. It used to be selected anyway, and the
		// green selection covered its red, so the client saw it as free
		if (statusOn(date) === "Ocupado") {
			setSelectedDate(null);
			setBlockedDate(date);
			onSelectDate(null);

			return;
		}

		setSelectedDate(date);
		onSelectDate(date);
	};

	// The whole month is painted, not only the day clicked: the client sees at
	// once which dates are free, to check (another event that day) or taken
	const dateStatusStyle = (status: AgendaDateStatus): string => {
		switch (status) {
			case "Livre": {
				return "bg-[#D1FADF] text-[#027A48]";
			}
			case "Ocupado": {
				return "bg-[#D92D20]/50 text-white cursor-not-allowed";
			}
			case "OcupadoComEspaco": {
				return "bg-[#FEF0C7] text-[#B54708]";
			}
		}
	};

	const dateStatusLegend = (status: AgendaDateStatus): string => {
		switch (status) {
			case "Livre": {
				return "Disponível";
			}
			case "Ocupado": {
				return "Indisponível";
			}
			case "OcupadoComEspaco": {
				return "A Consultar";
			}
		}
	};

	const nextMonth = () => {
		if (setCurrentMonth) setCurrentMonth(addMonths(currentMonth, 1));
	};

	const previousMonth = () => {
		if (setCurrentMonth) setCurrentMonth(subMonths(currentMonth, 1));
	};

	const renderHeader = () => (
		<div className="flex justify-between items-center mb-6">
			{/* type="button": inside the availability form a plain <button>
			    submits it, which focused the first empty field (the keyboard
			    popped up on phones) or even sent a filled-in request */}
			<button type="button" onClick={previousMonth}>
				<ChevronLeft />
			</button>
			<h2 className="text-base font-medium text-gray-600 py-2">
				{capitalize(format(currentMonth, "MMMM yyyy", { locale: ptBR }))}
			</h2>
			<button type="button" onClick={nextMonth}>
				<ChevronRight />
			</button>
		</div>
	);

	const renderDaysOfWeek = () => {
		const days = [];
		const startDate = startOfWeek(currentMonth, { weekStartsOn: 0 });

		for (let index = 0; index < 7; index++) {
			days.push(
				<div
					key={index}
					className="text-center text-sm font-medium text-gray-500 w-10"
				>
					{format(addDays(startDate, index), "EEEEE", { locale: ptBR })}
				</div>
			);
		}

		return <div className="grid grid-cols-7 mb-2">{days}</div>;
	};

	const toBR = (date: Date) => toZonedTime(date, TIME_ZONE);

	const renderCells = () => {
		const monthStart = startOfMonth(currentMonth);
		const monthEnd = endOfMonth(monthStart);
		const startDate = startOfWeek(monthStart, { weekStartsOn: 0 });
		const endDate = endOfWeek(monthEnd, { weekStartsOn: 0 });

		const rows = [];
		let days = [];
		let day = startDate;

		if (mode === "default") {
			while (day <= endDate) {
				for (let index = 0; index < 7; index++) {
					const cloneDay = day;

					days.push(
						<div
							key={cloneDay.toString()}
							onClick={() => {
								handleSelectedDate(cloneDay);
							}}
							className={`h-10 w-10 flex items-center justify-center cursor-pointer rounded-full
              ${
								isSameDay(toBR(cloneDay), toBR(selectedDate as Date))
									? "bg-primary-50 rounded-full border-2 border-primary-500"
									: isSameMonth(toBR(cloneDay), toBR(monthStart))
										? "text-gray-900"
										: "text-gray-400"
							}
            `}
						>
							{formatInTimeZone(cloneDay, TIME_ZONE, "d")}
						</div>
					);

					day = addDays(day, 1);
				}

				rows.push(
					<div className="grid grid-cols-7 gap-2" key={day.toString()}>
						{days}
					</div>
				);

				days = [];
			}
		} else {
			const today = toBR(new Date());
			const currentDate = startOfDay(today);

			while (day <= endDate) {
				for (let index = 0; index < 7; index++) {
					const cloneDay = day;

					const validityPeriodMonth =
						(isSameMonth(toBR(cloneDay), toBR(monthStart)) &&
							isBefore(toBR(currentDate), toBR(cloneDay))) ||
						isToday(cloneDay);

					const eventForDay = events.find((event) =>
						isSameDay(
							toZonedTime(event.data, TIME_ZONE),
							toZonedTime(cloneDay, TIME_ZONE)
						)
					);
					const statusStyle =
						validityPeriodMonth && eventForDay
							? dateStatusStyle(eventForDay.status)
							: "";
					const isSelected = isSameDay(
						toBR(cloneDay),
						toBR(selectedDate as Date)
					);

					// No tooltip on click: it opened over the week above (16/12).
					// The legend and the line below the calendar explain the colors
					days.push(
						<div key={formatInTimeZone(cloneDay, TIME_ZONE, "yyyy-MM-dd")}>
							<div
								onClick={() => {
									if (!validityPeriodMonth) return;

									if (!isBefore(toBR(cloneDay), toBR(currentDate))) {
										handleSelectedDate(cloneDay);
									} else {
										handleSelectedDate(null);
									}
								}}
								// The selection is only a ring, so the day keeps its
								// status color underneath
								// (one text color and one cursor only: Tailwind picks
								// between two by stylesheet order, not class order)
								className={`mx-auto h-9 w-9 flex items-center justify-center rounded-full text-sm
										${
											statusStyle ||
											(validityPeriodMonth
												? "text-gray-900 cursor-pointer"
												: "text-gray-400 cursor-not-allowed")
										}
										${statusStyle && !statusStyle.includes("cursor-") ? "cursor-pointer" : ""}
										${isToday(cloneDay) && !statusStyle ? "border-2 border-primary-500" : ""}
										${isSelected ? "ring-2 ring-gray-900 ring-offset-1" : ""}
									`}
							>
								{formatInTimeZone(cloneDay, TIME_ZONE, "d")}
							</div>
						</div>
					);

					day = addDays(day, 1);
				}

				rows.push(
					<div className="grid grid-cols-7 gap-2" key={day.toString()}>
						{days}
					</div>
				);

				days = [];
			}
		}

		// Space between the weeks: the colored days and the selection ring
		// touched the rows above and below (Danilo, 16/12)
		return (
			<div
				className={mode === "check-availability" ? "mb-6 space-y-2" : "mb-6"}
			>
				{rows}
			</div>
		);
	};

	return (
		<div className="p-4 bg-white shadow-sm w-full h-full">
			{renderHeader()}
			<div className="max-w-md mx-auto">
				{renderDaysOfWeek()}
				{renderCells()}
				{mode === "check-availability" && availabilityUnknown && (
					<p
						role="status"
						className="-mt-3 rounded-md border border-[#FEDF89] bg-[#FFFAEB] px-3 py-2 text-sm text-[#B54708]"
					>
						Não foi possível carregar a disponibilidade desta agenda. Envie o
						pedido mesmo assim: o profissional confirma se a data está livre.
					</p>
				)}
				{mode === "check-availability" && !availabilityUnknown && (
					<div className="-mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-gray-500">
						{(["Livre", "OcupadoComEspaco", "Ocupado"] as const).map(
							(status) => (
								<span key={status} className="flex items-center gap-1">
									<span
										className={`block h-3 w-3 rounded-full ${dateStatusStyle(status)}`}
									/>
									{dateStatusLegend(status)}
								</span>
							)
						)}
					</div>
				)}
				{mode === "check-availability" && (selectedDate || blockedDate) && (
					<p
						aria-live="polite"
						className={`mt-3 text-center text-sm ${blockedDate ? "text-[#B42318]" : "text-gray-700"}`}
					>
						{blockedDate
							? `${format(blockedDate, "dd/MM")} está indisponível. Escolha outra data.`
							: selectedDate && availabilityUnknown
								? `${format(selectedDate, "dd/MM")} selecionada`
								: selectedDate &&
									`${format(selectedDate, "dd/MM")} · ${dateStatusLegend(statusOn(selectedDate) ?? "Livre")}${
										statusOn(selectedDate) === "OcupadoComEspaco"
											? ": a banda já tem outro evento nesse dia"
											: ""
									}`}
					</p>
				)}
			</div>
		</div>
	);
}

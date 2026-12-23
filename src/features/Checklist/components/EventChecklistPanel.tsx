import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useMusicalProductStore } from "@/store/musicalProduct/useMusicalProductStore";
import {
	brandingOf,
	eventStateOf,
	scheduleOf,
	templateOf,
	useChecklistStore,
} from "../hooks/useChecklistStore";
import { forecastForPdf, useEventForecast } from "../hooks/useEventForecast";
import { buildChecklist } from "../utils/buildChecklist";
import { calculateSchedule } from "../utils/schedule";
import { profileReadiness } from "../utils/profileReadiness";
import { eventFacts } from "../utils/eventFacts";
import type { ChecklistEvent, ChecklistItem } from "../types";
import { EventChecklist } from "./EventChecklist";
import { EventDetails } from "./EventDetails";
import { TemplateEditor } from "./TemplateEditor";
import { ScheduleTemplateEditor } from "./ScheduleTemplateEditor";
import { ShareChecklistDialog } from "./ShareChecklistDialog";

interface EventChecklistPanelProps {
	event: ChecklistEvent;
	/** Only standalone checklists can have their data changed or be deleted */
	onEditEvent?: () => void;
	onDeleteEvent?: () => void;
}

/**
 * The checklist of one event, with its schedule, details, sharing and the
 * model editors. Shown on the Checklist screen and in the Checklist tab of an
 * event in Meus shows: both read and write the same state ("proposta-123"),
 * so a box checked in one place is checked in the other
 */
export const EventChecklistPanel = ({
	event,
	onEditEvent,
	onDeleteEvent,
}: EventChecklistPanelProps) => {
	const { activeProduct } = useMusicalProductStore();
	const profileId = activeProduct?.id ?? 0;
	const navigate = useNavigate();

	const byProfile = useChecklistStore((state) => state.byProfile);
	const toggle = useChecklistStore((state) => state.toggle);
	const addToEvent = useChecklistStore((state) => state.addToEvent);
	const removeFromEvent = useChecklistStore((state) => state.removeFromEvent);
	const saveTemplate = useChecklistStore((state) => state.saveTemplate);
	const saveSchedule = useChecklistStore((state) => state.saveSchedule);
	const setEventDetails = useChecklistStore((state) => state.setEventDetails);

	const [isEditingTemplate, setIsEditingTemplate] = useState(false);
	const [isEditingSchedule, setIsEditingSchedule] = useState(false);
	const [isSharing, setIsSharing] = useState(false);

	const template = templateOf(byProfile, profileId);
	const branding = brandingOf(byProfile, profileId);
	const scheduleModel = scheduleOf(byProfile, profileId);
	// The profile's own logomarca wins; then the demo logo; else no logo
	const logo = activeProduct?.logomarca?.trim() || branding.logo || null;

	const profile = profileReadiness(activeProduct);

	const state = eventStateOf(byProfile, profileId, event.key);
	const items = buildChecklist(event, template, state, profile);
	// Calculated from the show's time until the person changes it
	const schedule = state.schedule ?? calculateSchedule(scheduleModel, event);
	const notes = state.notes ?? branding.defaultNotes;
	const weather = useEventForecast(event);
	const facts = eventFacts(event, state);

	const handleRemove = (item: ChecklistItem) => {
		removeFromEvent(profileId, event.key, item.id, item.source === "evento");
	};

	return (
		<>
			<EventChecklist
				event={event}
				items={items}
				onToggle={(itemId) => {
					toggle(profileId, event.key, itemId);
				}}
				onAdd={(item) => {
					addToEvent(profileId, event.key, item);
				}}
				onRemove={handleRemove}
				onShare={() => {
					setIsSharing(true);
				}}
				onEditModel={() => {
					setIsEditingTemplate(true);
				}}
				onEditEvent={onEditEvent}
				onDeleteEvent={onDeleteEvent}
			>
				<EventDetails
					event={event}
					schedule={schedule}
					isScheduleCustom={!!state.schedule}
					facts={facts}
					typedFacts={{
						transport: state.transport,
						audience: state.audience,
						eventType: state.eventType,
						duration: state.duration,
					}}
					notes={notes}
					onScheduleChange={(rows) => {
						setEventDetails(profileId, event.key, { schedule: rows });
					}}
					onScheduleReset={() => {
						setEventDetails(profileId, event.key, { schedule: undefined });
					}}
					onEditScheduleModel={() => {
						setIsEditingSchedule(true);
					}}
					onFactChange={(key, value) => {
						setEventDetails(profileId, event.key, { [key]: value });
					}}
					weather={weather}
					onNotesChange={(value) => {
						setEventDetails(profileId, event.key, { notes: value });
					}}
				/>
			</EventChecklist>

			<TemplateEditor
				isOpen={isEditingTemplate}
				template={template}
				onClose={() => {
					setIsEditingTemplate(false);
				}}
				onSave={(templateItems) => {
					saveTemplate(profileId, templateItems);
				}}
			/>

			<ScheduleTemplateEditor
				isOpen={isEditingSchedule}
				steps={scheduleModel}
				onClose={() => {
					setIsEditingSchedule(false);
				}}
				onSave={(steps) => {
					saveSchedule(profileId, steps);
				}}
			/>

			<ShareChecklistDialog
				isOpen={isSharing}
				event={event}
				items={items}
				professional={activeProduct?.nome ?? ""}
				branding={branding}
				logo={logo}
				schedule={schedule}
				facts={facts}
				notes={notes}
				weather={forecastForPdf(weather)}
				onClose={() => {
					setIsSharing(false);
				}}
				onCustomize={() => {
					setIsSharing(false);
					void navigate({ to: "/band/me", search: { tab: "checklist-pdf" } });
				}}
			/>
		</>
	);
};

import { TabNavigation } from "@/components/ui/TabNavigation/TabNavigation";
import { ChecklistBrandingTab } from "@/features/Checklist/components/ChecklistBrandingTab";
import { ChecklistTab } from "./ChecklistTab";
import { CHECKLIST_TABS } from "./checklistTabs";

/**
 * Meus shows › Checklist (Danilo, 16/12/2026): it was a menu of its own. The
 * two parts stay as tabs inside it; the URL keeps tab=checklist and
 * tab=checklist-pdf, so the links already sent still work
 */
export const ChecklistSection = ({
	currentTab,
	onChange,
}: {
	currentTab: string;
	onChange: (tab: string) => void;
}) => (
	<div className="flex w-full flex-col gap-4">
		<div className="-mx-3 sm:-mx-4">
			<TabNavigation
				tabs={CHECKLIST_TABS}
				currentTab={currentTab}
				onChange={onChange}
				variant="pills"
			/>
		</div>
		{currentTab === "checklist-pdf" ? (
			<ChecklistBrandingTab />
		) : (
			<ChecklistTab />
		)}
	</div>
);

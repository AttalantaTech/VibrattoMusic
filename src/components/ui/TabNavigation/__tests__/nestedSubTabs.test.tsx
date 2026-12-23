import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { TabNavigation } from "../TabNavigation";

// Meus shows › Checklist holds "Meus checklists" and "Personalizar PDF"
// (Danilo, 16/12/2026): either one keeps "Meus shows" lit
const tabs = [
	{
		label: "Meus shows",
		value: "sales",
		subTabs: [
			{ label: "Vendas", value: "sales" },
			{
				label: "Checklist",
				value: "checklist",
				subTabs: [
					{ label: "Meus checklists", value: "checklist" },
					{ label: "Personalizar PDF", value: "checklist-pdf" },
				],
			},
		],
	},
	{ label: "Ajustes", value: "settings" },
];

const activeLabel = () =>
	document.querySelector('[data-active="true"]')?.textContent;

describe("TabNavigation: a sub-item with its own parts", () => {
	it.each(["checklist", "checklist-pdf"])(
		"%s keeps the menu that holds it lit",
		(current) => {
			render(
				<TabNavigation tabs={tabs} currentTab={current} onChange={vi.fn()} />
			);
			expect(activeLabel()).toBe("Meus shows");
		}
	);

	it("a tab elsewhere lights only its own menu", () => {
		render(
			<TabNavigation tabs={tabs} currentTab="settings" onChange={vi.fn()} />
		);
		expect(activeLabel()).toBe("Ajustes");
		expect(screen.getByText("Meus shows")).not.toHaveAttribute(
			"data-active",
			"true"
		);
	});
});

import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { ChecklistSection } from "../ChecklistSection";

// The two parts are tested apart
vi.mock("../ChecklistTab", () => ({ ChecklistTab: () => <p>Lista</p> }));
vi.mock("@/features/Checklist/components/ChecklistBrandingTab", () => ({
	ChecklistBrandingTab: () => <p>Personalização</p>,
}));

// Meus shows › Checklist (Danilo, 16/12/2026): it was a menu of its own
describe("ChecklistSection", () => {
	it("opens on the checklists, with both parts as tabs", () => {
		render(<ChecklistSection currentTab="checklist" onChange={vi.fn()} />);
		expect(screen.getByText("Lista")).toBeInTheDocument();
		expect(screen.getByText("Meus checklists")).toBeInTheDocument();
		expect(screen.getByText("Personalizar PDF")).toBeInTheDocument();
	});

	it("shows the PDF settings on tab=checklist-pdf", () => {
		render(<ChecklistSection currentTab="checklist-pdf" onChange={vi.fn()} />);
		expect(screen.getByText("Personalização")).toBeInTheDocument();
		expect(screen.queryByText("Lista")).toBeNull();
	});

	it("a tab click changes the URL's tab", () => {
		const onChange = vi.fn();
		render(<ChecklistSection currentTab="checklist" onChange={onChange} />);
		fireEvent.click(screen.getByText("Personalizar PDF"));
		expect(onChange).toHaveBeenCalledWith("checklist-pdf");
	});
});

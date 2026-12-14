import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { HomeBanners } from "..";

// The link shows where it goes in data attributes, no router needed
vi.mock("@tanstack/react-router", () => ({
	Link: ({
		to,
		search,
		children,
	}: {
		to: string;
		search?: { tipo?: string };
		children: ReactNode;
	}) => (
		<a data-to={to} data-tipo={search?.tipo}>
			{children}
		</a>
	),
}));

// jsdom lacks what the slider measures; these tests are about the links
vi.mock("embla-carousel-react", () => ({
	default: () => [vi.fn(), undefined],
}));
vi.mock("embla-carousel-autoplay", () => ({ default: vi.fn() }));

describe("HomeBanners", () => {
	it("visitor: each banner opens sign-up with its role ticked", () => {
		render(<HomeBanners isLoggedIn={false} />);

		const hirer = screen
			.getByAltText(/Seu evento começa com a música certa/)
			.closest("a");
		const professional = screen.getByAltText(/Crie o seu perfil/).closest("a");

		expect(hirer?.dataset.to).toBe("/welcome");
		expect(hirer?.dataset.tipo).toBe("contratante");
		expect(professional?.dataset.to).toBe("/welcome");
		expect(professional?.dataset.tipo).toBe("musico");
	});

	it("logged in: the banners show without a link", () => {
		render(<HomeBanners isLoggedIn />);

		expect(screen.getAllByRole("img")).toHaveLength(2);
		expect(document.querySelector("a")).toBeNull();
	});

	it("hirer banner comes first and only it loads right away", () => {
		render(<HomeBanners isLoggedIn={false} />);

		const [first, second] = screen.getAllByRole("img");
		expect(first?.getAttribute("alt")).toMatch(/^Seu evento/);
		expect(first?.getAttribute("loading")).toBe("eager");
		expect(second?.getAttribute("loading")).toBe("lazy");
	});
});

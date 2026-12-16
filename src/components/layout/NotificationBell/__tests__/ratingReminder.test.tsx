import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

const navigate = vi.fn();
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => navigate }));
vi.mock("../../../../store/authStore", () => ({
	useAuthStore: () => ({ isAuthenticated: true }),
}));
vi.mock("@/store/musicalProduct/useMusicalProductStore", () => ({
	useMusicalProductStore: () => ({ activeProduct: null }),
}));
vi.mock("@/hooks/useDismissedPreReservations", () => ({
	usePreReservationReminders: () => ({ preReservations: [], remove: vi.fn() }),
}));
vi.mock("@/hooks/useEventsToRate", () => ({
	useEventsToRate: () => [
		{
			identificadorUnico: "abc",
			dataInicio: "2026-11-28T00:00:00",
			dataFim: null,
			tipoEvento: { id: 1, nome: "Aniversários" },
			produtoMusical: { id: 3, nome: "Banda X" },
		},
	],
}));

import { NotificationBell } from "../NotificationBell";

// A finished hiring not rated yet is a pending task in the bell
describe("NotificationBell: rating reminder", () => {
	it("counts it and opens the rating page", () => {
		render(<NotificationBell />);

		expect(screen.getByText("1")).toBeTruthy();
		fireEvent.click(screen.getByLabelText("Notificações"));
		expect(screen.getByText("Aniversários · Banda X")).toBeTruthy();

		fireEvent.click(screen.getByText(/Como foi o evento de 28\/11\/2026/));

		expect(navigate).toHaveBeenCalledWith({
			to: "/avaliar/$id",
			params: { id: "abc" },
		});
	});
});

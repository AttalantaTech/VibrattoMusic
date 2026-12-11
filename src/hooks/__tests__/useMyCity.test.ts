import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MY_CITY_STORAGE, readMyCity, useMyCity } from "../useMyCity";

const table = [
	[3509502, "Campinas - SP", -22.9056, -47.0608],
	[3550308, "São Paulo - SP", -23.5329, -46.6395],
];

const mockGeolocation = (
	getCurrentPosition: (
		success: PositionCallback,
		failure: PositionErrorCallback
	) => void
) => {
	Object.defineProperty(navigator, "geolocation", {
		configurable: true,
		value: { getCurrentPosition },
	});
};

// "Encontre profissionais na sua cidade": which city, and remembering it
describe("my city on the Home", () => {
	beforeEach(() => {
		localStorage.clear();
		vi.stubGlobal(
			"fetch",
			vi.fn(() =>
				Promise.resolve({ ok: true, json: () => Promise.resolve(table) })
			)
		);
	});

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it("nothing is asked on page load", () => {
		const getCurrentPosition = vi.fn();
		mockGeolocation(getCurrentPosition);
		const { result } = renderHook(() => useMyCity());
		expect(result.current.city).toBeNull();
		expect(result.current.status).toBe("idle");
		expect(getCurrentPosition).not.toHaveBeenCalled();
	});

	it("allowing the location finds the nearest city and remembers it", async () => {
		mockGeolocation((success) => {
			success({
				coords: { latitude: -22.91, longitude: -47.05 },
			} as GeolocationPosition);
		});
		const { result } = renderHook(() => useMyCity());
		await act(() => result.current.locate());
		expect(result.current.city).toEqual({
			value: "3509502",
			label: "Campinas - SP",
		});
		expect(readMyCity()?.label).toBe("Campinas - SP");
	});

	it("saying no shows the 'denied' message and keeps no city", async () => {
		mockGeolocation((_success, failure) => {
			failure({ code: 1 } as GeolocationPositionError);
		});
		const { result } = renderHook(() => useMyCity());
		await act(() => result.current.locate());
		expect(result.current.status).toBe("denied");
		expect(result.current.city).toBeNull();
	});

	it("a timeout is 'unavailable', not 'denied'", async () => {
		mockGeolocation((_success, failure) => {
			failure({ code: 3 } as GeolocationPositionError);
		});
		const { result } = renderHook(() => useMyCity());
		await act(() => result.current.locate());
		expect(result.current.status).toBe("unavailable");
	});

	it("a city picked from the list comes back on the next visit", () => {
		const first = renderHook(() => useMyCity());
		act(() => {
			first.result.current.setCity({ value: "3550308", label: "São Paulo - SP" });
		});
		const next = renderHook(() => useMyCity());
		expect(next.result.current.city?.label).toBe("São Paulo - SP");
	});

	it("a corrupted saved value is ignored", () => {
		localStorage.setItem(MY_CITY_STORAGE, "{oops");
		expect(readMyCity()).toBeNull();
	});
});

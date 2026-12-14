import { useCallback, useState } from "react";
import {
	findNearestCity,
	loadMunicipalities,
	type City,
} from "@/utils/nearestCity";

export const MY_CITY_STORAGE = "my-city";

/**
 * - idle: nothing asked yet (or the city is already known)
 * - locating: waiting for the browser's permission/position
 * - denied: the person said no to sharing the location
 * - unavailable: no geolocation, timeout, or the city table failed
 */
export type LocateStatus = "idle" | "locating" | "denied" | "unavailable";

const isCity = (value: unknown): value is City => {
	if (!value || typeof value !== "object") return false;
	const entry = value as Record<string, unknown>;
	return typeof entry["value"] === "string" && typeof entry["label"] === "string";
};

export const readMyCity = (): City | null => {
	try {
		const stored: unknown = JSON.parse(
			localStorage.getItem(MY_CITY_STORAGE) ?? "null"
		);
		return isCity(stored) ? stored : null;
	} catch {
		return null;
	}
};

const saveMyCity = (city: City | null) => {
	try {
		if (city) localStorage.setItem(MY_CITY_STORAGE, JSON.stringify(city));
		else localStorage.removeItem(MY_CITY_STORAGE);
	} catch {
		// Without storage the city lasts until the page reloads
	}
};

const getPosition = () =>
	new Promise<GeolocationPosition>((resolve, reject) => {
		navigator.geolocation.getCurrentPosition(resolve, reject, {
			// The city is enough: a cached, low-accuracy fix answers faster
			enableHighAccuracy: false,
			timeout: 15000,
			maximumAge: 30 * 60 * 1000,
		});
	});

/**
 * "Encontre profissionais na sua cidade": the person's city, remembered on
 * this browser (it is where they are, not who they are, so visitors and every
 * account on the device share it). The browser only asks for the location
 * when locate() runs, i.e. after a click — never on page load
 */
export const useMyCity = () => {
	const [city, setCityState] = useState<City | null>(readMyCity);
	const [status, setStatus] = useState<LocateStatus>("idle");

	const setCity = useCallback((next: City | null) => {
		saveMyCity(next);
		setCityState(next);
		setStatus("idle");
	}, []);

	const locate = useCallback(async () => {
		if (!("geolocation" in navigator)) {
			setStatus("unavailable");
			return;
		}
		setStatus("locating");
		try {
			// Both at once: the table downloads while the person decides
			const [position, municipalities] = await Promise.all([
				getPosition(),
				loadMunicipalities(),
			]);
			const nearest = findNearestCity(
				position.coords.latitude,
				position.coords.longitude,
				municipalities
			);
			if (!nearest) {
				setStatus("unavailable");
				return;
			}
			setCity(nearest);
		} catch (error) {
			const denied =
				typeof error === "object" &&
				error !== null &&
				"code" in error &&
				(error as GeolocationPositionError).code === 1; // PERMISSION_DENIED
			setStatus(denied ? "denied" : "unavailable");
		}
	}, [setCity]);

	return { city, setCity, locate, status };
};

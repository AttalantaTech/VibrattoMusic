import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
	distanceKm,
	findNearestCity,
	type Municipality,
} from "../nearestCity";

// The real table shipped in public/, so a broken file fails here too
const municipalities = JSON.parse(
	readFileSync(resolve(__dirname, "../../../public/data/municipios.json"), "utf-8")
) as Array<Municipality>;

// "Encontre profissionais na sua cidade": coordinates → city, in the browser
describe("nearest city from the browser location", () => {
	it("the table has every municipality, with the IBGE code the API uses", () => {
		expect(municipalities.length).toBeGreaterThanOrEqual(5570);
		expect(municipalities).toContainEqual([
			3509502,
			"Campinas - SP",
			expect.any(Number),
			expect.any(Number),
		]);
	});

	it("a point in downtown Campinas is Campinas", () => {
		expect(findNearestCity(-22.9056, -47.0608, municipalities)).toEqual({
			value: "3509502",
			label: "Campinas - SP",
		});
	});

	it("Avenida Paulista is São Paulo", () => {
		expect(findNearestCity(-23.5614, -46.6559, municipalities)?.label).toBe(
			"São Paulo - SP"
		);
	});

	it("works in the north too (Manaus)", () => {
		expect(findNearestCity(-3.119, -60.0217, municipalities)?.label).toBe(
			"Manaus - AM"
		);
	});

	it("no table, no city", () => {
		expect(findNearestCity(-22.9, -47.06, [])).toBeNull();
	});

	it("distance São Paulo → Rio is about 360 km", () => {
		const km = distanceKm(-23.5505, -46.6333, -22.9068, -43.1729);
		expect(km).toBeGreaterThan(340);
		expect(km).toBeLessThan(380);
	});
});

import { beforeEach, describe, expect, it } from "vitest";
import type { MusicalProductApiResponse } from "@/api/types";
import {
	RECENTLY_VIEWED_LIMIT,
	mergeRecentlyViewed,
	readRecentlyViewed,
	recentlyViewedKey,
	toRecentlyViewed,
	useRecentlyViewedStore,
	type RecentlyViewedProfile,
} from "../useRecentlyViewed";

const seen = (id: number, minute: number): RecentlyViewedProfile => ({
	id,
	nome: `Banda ${id}`,
	descricao: "",
	generoMusical: [],
	cidade: { id: 1, nome: "São Paulo - SP" },
	avaliacao: null,
	fotoPerfil: null,
	viewedAt: new Date(Date.UTC(2026, 11, 7, 10, minute)).toISOString(),
});

const store = () => useRecentlyViewedStore.getState();

// "Vistos recentemente" on the Home
describe("recently viewed profiles", () => {
	beforeEach(() => {
		localStorage.clear();
		useRecentlyViewedStore.setState({ owner: undefined, profiles: [] });
	});

	it("the last profile opened comes first", () => {
		store().view(null, seen(1, 0));
		store().view(null, seen(2, 1));
		expect(store().profiles.map((p) => p.id)).toEqual([2, 1]);
	});

	it("opening a profile again moves it to the front, without repeating it", () => {
		store().view(null, seen(1, 0));
		store().view(null, seen(2, 1));
		store().view(null, seen(1, 2));
		expect(readRecentlyViewed(null).map((p) => p.id)).toEqual([1, 2]);
	});

	it(`keeps only the last ${RECENTLY_VIEWED_LIMIT}`, () => {
		for (let id = 1; id <= RECENTLY_VIEWED_LIMIT + 3; id++) {
			store().view(null, seen(id, id));
		}
		const ids = readRecentlyViewed(null).map((p) => p.id);
		expect(ids).toHaveLength(RECENTLY_VIEWED_LIMIT);
		expect(ids[0]).toBe(RECENTLY_VIEWED_LIMIT + 3);
		expect(ids).not.toContain(1);
	});

	it("each person on the same browser has their own list", () => {
		store().view(7, seen(1, 0));
		store().view(8, seen(2, 0));
		expect(readRecentlyViewed(7).map((p) => p.id)).toEqual([1]);
		expect(readRecentlyViewed(8).map((p) => p.id)).toEqual([2]);
	});

	it("what a visitor saw joins their list when they log in", () => {
		store().view(7, seen(1, 0));
		store().view(null, seen(2, 5));
		store().view(null, seen(1, 9));
		store().load(7);
		expect(store().profiles.map((p) => p.id)).toEqual([1, 2]);
		// The visitor list is emptied, so the next visitor does not see it
		expect(localStorage.getItem(recentlyViewedKey(null))).toBeNull();
	});

	it("a removed or deactivated profile leaves the list", () => {
		store().view(null, seen(1, 0));
		store().view(null, seen(2, 1));
		store().remove(null, 1);
		expect(readRecentlyViewed(null).map((p) => p.id)).toEqual([2]);
	});

	it("clearing empties the list, and undoing brings it back", () => {
		store().view(null, seen(1, 0));
		const previous = store().profiles;
		store().replace(null, []);
		expect(readRecentlyViewed(null)).toEqual([]);
		store().replace(null, previous);
		expect(readRecentlyViewed(null).map((p) => p.id)).toEqual([1]);
	});

	it("a corrupted value counts as nothing seen", () => {
		localStorage.setItem(recentlyViewedKey(null), "{not json");
		expect(readRecentlyViewed(null)).toEqual([]);
		localStorage.setItem(
			recentlyViewedKey(null),
			JSON.stringify([{ id: "x" }, seen(3, 0)])
		);
		expect(readRecentlyViewed(null).map((p) => p.id)).toEqual([3]);
	});

	it("keeps only what the card shows, not private data", () => {
		const product = {
			...seen(4, 0),
			cpf: "123.456.789-00",
			telefone: "11999999999",
			usuario: { id: 9, nome: "Dono" },
		} as unknown as MusicalProductApiResponse;
		const stored = toRecentlyViewed(product, new Date(0));
		expect(stored).not.toHaveProperty("cpf");
		expect(stored).not.toHaveProperty("telefone");
		expect(stored.viewedAt).toBe(new Date(0).toISOString());
	});

	it("merging keeps the newest visit of each profile", () => {
		const merged = mergeRecentlyViewed(
			[seen(1, 0)],
			[seen(1, 30), seen(2, 10)]
		);
		expect(merged.map((p) => [p.id, p.viewedAt])).toEqual([
			[1, seen(1, 30).viewedAt],
			[2, seen(2, 10).viewedAt],
		]);
	});
});

import { useCallback, useEffect } from "react";
import { create } from "zustand";
import { toast } from "sonner";
import type { MusicalProductApiResponse } from "@/api/types";
import type { ArtistCardProduct } from "@/components/cards/ArtistCard/ArtistCardWithFavorites";
import { useAuthStore } from "@/store/authStore";

export const RECENTLY_VIEWED_STORAGE = "recently-viewed";
export const RECENTLY_VIEWED_LIMIT = 10;

/** What the Home card needs, plus when the profile was opened */
export type RecentlyViewedProfile = ArtistCardProduct & { viewedAt: string };

type Owner = number | null; // null = visitor (not logged in)

/** One list per person on the same browser; visitors share "guest" */
export const recentlyViewedKey = (owner: Owner) =>
	`${RECENTLY_VIEWED_STORAGE}:${owner ?? "guest"}`;

const isProfile = (value: unknown): value is RecentlyViewedProfile => {
	if (!value || typeof value !== "object") return false;
	const entry = value as Record<string, unknown>;
	return (
		typeof entry["id"] === "number" &&
		typeof entry["nome"] === "string" &&
		typeof entry["viewedAt"] === "string"
	);
};

export const readRecentlyViewed = (
	owner: Owner
): Array<RecentlyViewedProfile> => {
	try {
		const stored: unknown = JSON.parse(
			localStorage.getItem(recentlyViewedKey(owner)) ?? "[]"
		);
		return Array.isArray(stored) ? stored.filter(isProfile) : [];
	} catch {
		// Storage blocked or corrupted: nothing seen yet
		return [];
	}
};

const save = (owner: Owner, profiles: Array<RecentlyViewedProfile>) => {
	try {
		if (profiles.length === 0) {
			localStorage.removeItem(recentlyViewedKey(owner));
		} else {
			localStorage.setItem(recentlyViewedKey(owner), JSON.stringify(profiles));
		}
	} catch {
		// Without storage the list lasts until the page reloads
	}
};

/** Keeps only what the card shows: no CPF, phone or address in the browser */
export const toRecentlyViewed = (
	product: MusicalProductApiResponse,
	viewedAt: Date = new Date()
): RecentlyViewedProfile => ({
	id: product.id,
	nome: product.nome,
	descricao: product.descricao,
	generoMusical: product.generoMusical ?? [],
	cidade: product.cidade,
	avaliacao: product.avaliacao,
	fotoPerfil: product.fotoPerfil,
	viewedAt: viewedAt.toISOString(),
});

/** The newest first, each profile once, at most RECENTLY_VIEWED_LIMIT */
export const mergeRecentlyViewed = (
	...lists: Array<Array<RecentlyViewedProfile>>
): Array<RecentlyViewedProfile> => {
	const newest = new Map<number, RecentlyViewedProfile>();
	for (const profile of lists.flat()) {
		const kept = newest.get(profile.id);
		if (!kept || profile.viewedAt > kept.viewedAt) {
			newest.set(profile.id, profile);
		}
	}
	return [...newest.values()]
		.sort((a, b) => b.viewedAt.localeCompare(a.viewedAt))
		.slice(0, RECENTLY_VIEWED_LIMIT);
};

interface RecentlyViewedState {
	/** Whose list is loaded; undefined until the first load */
	owner: Owner | undefined;
	profiles: Array<RecentlyViewedProfile>;
	load: (owner: Owner) => void;
	view: (owner: Owner, profile: RecentlyViewedProfile) => void;
	remove: (owner: Owner, productId: number) => void;
	replace: (owner: Owner, profiles: Array<RecentlyViewedProfile>) => void;
}

// Kept in the browser for now (there is no API for it), so it is per device.
// When the back-end stores it, only this store changes: the Home stays the same
export const useRecentlyViewedStore = create<RecentlyViewedState>((set) => ({
	owner: undefined,
	profiles: [],
	load: (owner) => {
		let profiles = readRecentlyViewed(owner);
		// What a visitor saw is kept when they log in (like big marketplaces do)
		if (owner !== null) {
			const guest = readRecentlyViewed(null);
			if (guest.length > 0) {
				profiles = mergeRecentlyViewed(profiles, guest);
				save(owner, profiles);
				save(null, []);
			}
		}
		set({ owner, profiles });
	},
	view: (owner, profile) => {
		// Read again: another tab may have opened a profile meanwhile
		const profiles = mergeRecentlyViewed([profile], readRecentlyViewed(owner));
		save(owner, profiles);
		set({ owner, profiles });
	},
	remove: (owner, productId) => {
		const profiles = readRecentlyViewed(owner).filter(
			(profile) => profile.id !== productId
		);
		save(owner, profiles);
		set({ owner, profiles });
	},
	replace: (owner, profiles) => {
		save(owner, profiles);
		set({ owner, profiles });
	},
}));

/**
 * The profiles the person opened lately, logged in or not ("Vistos
 * recentemente" on the Home). The profile page records each visit
 */
export const useRecentlyViewed = () => {
	const owner = useAuthStore((state) => state.user?.id ?? null);
	const {
		owner: loadedOwner,
		profiles,
		load,
		view,
		remove,
		replace,
	} = useRecentlyViewedStore();

	// Login and logout switch lists
	useEffect(() => {
		if (loadedOwner !== owner) load(owner);
	}, [owner, loadedOwner, load]);

	// Stable, so the profile page can call them from an effect
	const record = useCallback(
		(product: MusicalProductApiResponse) => {
			// Opening one's own profile is not "seeing" it
			if (owner !== null && product.usuario?.id === owner) return;
			view(owner, toRecentlyViewed(product));
		},
		[owner, view]
	);

	const forget = useCallback(
		(productId: number) => {
			remove(owner, productId);
		},
		[owner, remove]
	);

	const clear = () => {
		const previous = profiles;
		replace(owner, []);
		toast("Histórico de vistos recentemente apagado", {
			action: {
				label: "Desfazer",
				onClick: () => {
					replace(owner, previous);
				},
			},
		});
	};

	return {
		profiles: loadedOwner === owner ? profiles : [],
		record,
		forget,
		clear,
	};
};

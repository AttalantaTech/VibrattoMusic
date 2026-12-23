import { create } from "zustand";

export const ACCEPTED_PROPOSALS_STORAGE = "accepted-proposals";

/**
 * Proposals the contractor accepted with "Aceitar Proposta" but whose
 * contract wasn't signed yet. The API has no such step (its acceptance is the
 * signature: it sends the D4Sign e-mails), so it is kept in the browser, per
 * user: the contract stays open to be read and the proposal can no longer be
 * accepted or rejected there. Signing makes it "Aceita" in the API.
 */
type Stored = Record<string, Array<number>>;

const read = (): Stored => {
	try {
		const stored: unknown = JSON.parse(
			localStorage.getItem(ACCEPTED_PROPOSALS_STORAGE) ?? "{}"
		);
		if (!stored || typeof stored !== "object" || Array.isArray(stored)) {
			return {};
		}
		return Object.fromEntries(
			Object.entries(stored as Record<string, unknown>).map(([user, ids]) => [
				user,
				Array.isArray(ids)
					? ids.filter((id): id is number => typeof id === "number")
					: [],
			])
		);
	} catch {
		// Storage blocked or corrupted: nothing was accepted
		return {};
	}
};

const save = (stored: Stored) => {
	try {
		localStorage.setItem(ACCEPTED_PROPOSALS_STORAGE, JSON.stringify(stored));
	} catch {
		// Without storage it lasts until the page reloads
	}
};

interface AcceptedProposalsState {
	accepted: Stored;
	accept: (userId: number, proposalId: number) => void;
}

export const useAcceptedProposals = create<AcceptedProposalsState>((set) => ({
	accepted: read(),
	accept: (userId, proposalId) => {
		// Read again: another tab may have accepted one meanwhile
		const stored = read();
		const key = String(userId);
		stored[key] = [...new Set([...(stored[key] ?? []), proposalId])];
		save(stored);
		set({ accepted: stored });
	},
}));

/** Whether this user accepted the proposal (and still has to sign it) */
export const isProposalAccepted = (
	accepted: Stored,
	userId: number | undefined,
	proposalId: number | undefined
): boolean =>
	!!userId &&
	!!proposalId &&
	(accepted[String(userId)] ?? []).includes(proposalId);

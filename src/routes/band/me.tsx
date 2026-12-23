import { createFileRoute } from "@tanstack/react-router";
import { BandProfile } from "../../pages/Band/Profile";
import { AuthGuard } from "../../components/auth/AuthGuard";
import { z } from "zod";

const bandProfileSearchSchema = z.object({
	tab: z
		.enum([
			"account",
			"bookings",
			"messages",
			"sales",
			"events",
			"hires",
			"proposals",
			"contracts",
			"ratings",
			"checklist",
			"checklist-pdf",
			"favorites",
			"settings",
		])
		.optional()
		.default("messages"), // Changed default to messages
	// Proposal to open, from the "Ver proposta" link of a chat message
	id: z.coerce.number().int().positive().optional().catch(undefined),
	// Event open in Meus shows > Eventos (the proposal's number)
	evento: z.coerce.number().int().positive().optional().catch(undefined),
	// Conversation open in the chat, so the back button closes it
	conversa: z.coerce.number().int().positive().optional().catch(undefined),
});

const ProtectedBandProfile = () => (
	<AuthGuard>
		<BandProfile />
	</AuthGuard>
);

export const Route = createFileRoute("/band/me")({
	component: ProtectedBandProfile,
	validateSearch: bandProfileSearchSchema,
});

import { createFileRoute } from "@tanstack/react-router";
import z from "zod";
import { UserTypeSelection } from "../pages/UserTypeSelection";

export const Route = createFileRoute("/welcome")({
	component: UserTypeSelection,
	// ?tipo= comes from the Home banners: the role starts ticked. Anything
	// else is ignored, so an old or typed link still opens the page
	validateSearch: z.object({
		tipo: z.enum(["contratante", "musico"]).optional().catch(undefined),
	}),
});

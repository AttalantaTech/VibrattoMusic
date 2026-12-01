import { createFileRoute, useParams } from "@tanstack/react-router";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { EventRatingPage } from "@/features/EventRating/EventRatingPage";

// The rating e-mail's link: $id is the proposal's identificadorUnico
const ProtectedEventRating = () => {
	const { id } = useParams({ from: "/avaliar/$id" });

	return (
		<AuthGuard>
			<EventRatingPage identificadorUnico={id} />
		</AuthGuard>
	);
};

export const Route = createFileRoute("/avaliar/$id")({
	component: ProtectedEventRating,
});

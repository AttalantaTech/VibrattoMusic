import { useNavigate } from "@tanstack/react-router";
import { ArtistCardWithFavorites } from "@/components/cards/ArtistCard/ArtistCardWithFavorites";
import { useRecentlyViewed } from "@/hooks/useRecentlyViewed";

/**
 * "Vistos recentemente": the profiles this person opened lately, newest
 * first, for visitors too. Hidden while there is none
 */
export const RecentlyViewed = () => {
	const navigate = useNavigate();
	const { profiles, clear } = useRecentlyViewed();

	if (profiles.length === 0) return null;

	return (
		<section
			aria-labelledby="recently-viewed-title"
			className="w-full flex flex-col py-8 px-4 sm:px-8 lg:px-12 xl:px-16 gap-5 max-w-9xl mx-auto"
		>
			<div className="flex w-full justify-between items-center gap-4">
				<h2
					id="recently-viewed-title"
					className="font-bold text-xl sm:text-2xl lg:text-3xl"
				>
					Vistos recentemente
				</h2>
				<button
					type="button"
					onClick={clear}
					className="shrink-0 text-sm font-medium text-gray-500 hover:text-gray-700 hover:underline"
				>
					Limpar histórico
				</button>
			</div>

			{/* A sideways row at every width: up to 10 cards would make a tall grid */}
			<div className="flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory">
				{profiles.map((profile) => (
					<div key={profile.id} className="flex-none w-64 snap-start">
						<ArtistCardWithFavorites
							product={profile}
							onProfileClick={() =>
								navigate({
									to: "/band/profile/$id",
									params: { id: profile.id.toString() },
								})
							}
						/>
					</div>
				))}
			</div>
		</section>
	);
};

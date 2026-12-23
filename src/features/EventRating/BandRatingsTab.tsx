import { useMemo } from "react";
import { Star, ThumbsUp } from "lucide-react";
import { useFilteredProposals } from "@/hooks/useProposals";
import { useMusicalProductStore } from "@/store/musicalProduct/useMusicalProductStore";
import { RatingBars } from "@/components/RatingBars/RatingBars";
import {
	EmptyState,
	ErrorState,
	TableSkeleton,
} from "@/components/ui/LoadingStates";
import { DemoBanner } from "@/components/ui/DemoBanner/DemoBanner";
import { DEMO_TEXTS } from "@/components/ui/DemoBanner/demoTexts";
import { RatingSummary } from "./components/RatingSummary";
import { StarRating } from "./components/StarRating";
import { eventLabel, raterName } from "./utils/eventLabel";
import { canRateEvent, summarizeRatings } from "./utils/ratingDemo";
import { useRatingsReceived } from "@/hooks/useEventRatings";

// "4,3"
const decimal = (value: number) =>
	value.toLocaleString("pt-BR", {
		minimumFractionDigits: 1,
		maximumFractionDigits: 1,
	});

/**
 * The band's ratings: the overview (overall average, each criterion, how many
 * recommend) and every rating received, with everything that was answered.
 * Provisionally under Vendas; it moves when the menu becomes "Meus shows".
 * Demonstration: only the ratings sent in this browser show
 */
export const BandRatingsTab = () => {
	const { activeProduct } = useMusicalProductStore();
	const {
		data: concluded,
		isLoading: proposalsLoading,
		error: proposalsError,
		refetch: refetchProposals,
	} = useFilteredProposals({
		status: ["ContratacaoConcluida"],
		IdProdutoMusical: activeProduct?.id,
		enabled: !!activeProduct,
	});
	const {
		data: received,
		isLoading: ratingsLoading,
		error: ratingsError,
		refetch: refetchRatings,
	} = useRatingsReceived(activeProduct?.id);

	const isLoading = proposalsLoading || ratingsLoading;
	const error = proposalsError ?? ratingsError;
	const refetch = () => {
		void refetchProposals();
		void refetchRatings();
	};

	// Most recent rating first
	const rated = useMemo(
		() =>
			(concluded?.data ?? [])
				.filter((proposal) => canRateEvent(proposal))
				.flatMap((proposal) => {
					const rating = received?.[proposal.identificadorUnico];
					return rating ? [{ proposal, rating }] : [];
				})
				.sort((a, b) => b.rating.data.localeCompare(a.rating.data)),
		[concluded?.data, received]
	);

	const overview = useMemo(
		() => summarizeRatings(rated.map(({ rating }) => rating)),
		[rated]
	);

	return (
		<div className="flex w-full flex-col gap-4">
			<div>
				<h1 className="text-2xl font-bold">Avaliações</h1>
				<p className="mt-1 text-gray-600">
					O que os contratantes acharam dos seus eventos
				</p>
			</div>
			<hr className="w-full" />

			<DemoBanner text={DEMO_TEXTS.ratings} />

			{isLoading && <TableSkeleton />}
			{error && !isLoading && (
				<ErrorState
					message="Erro ao carregar as avaliações"
					onRetry={refetch}
				/>
			)}

			{!isLoading && !error && rated.length === 0 && (
				<EmptyState
					icon={<Star className="h-12 w-12 text-gray-400" />}
					title="Nenhuma avaliação ainda"
					message="Depois de cada evento concluído, o contratante recebe um convite para avaliar. As avaliações aparecem aqui."
				/>
			)}

			{rated.length > 0 && (
				<>
					{/* Overview */}
					<section
						aria-label="Resumo das avaliações"
						className="grid gap-6 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6 md:grid-cols-3"
					>
						<div className="flex flex-col items-center justify-center gap-2 text-center">
							<p className="text-5xl font-bold text-gray-900">
								{decimal(overview.average)}
							</p>
							<StarRating
								value={Math.round(overview.average)}
								label="Nota geral média"
							/>
							<p className="text-sm text-gray-600">
								{overview.total === 1
									? "1 avaliação"
									: `${overview.total} avaliações`}
							</p>
							{overview.recommend.answered > 0 && (
								<p className="flex items-center gap-1.5 text-sm text-green-700">
									<ThumbsUp size={14} />
									{overview.recommend.yes} de {overview.recommend.answered}{" "}
									recomendam
								</p>
							)}
						</div>

						<RatingBars
							title="Nota geral"
							totalRatings={overview.total}
							ratingDistribution={{
								fiveStars: overview.distribution[4],
								fourStars: overview.distribution[3],
								threeStars: overview.distribution[2],
								twoStars: overview.distribution[1],
								oneStar: overview.distribution[0],
							}}
						/>

						<div className="flex flex-col gap-2">
							<h3 className="font-semibold text-gray-600">Por critério</h3>
							<dl className="flex flex-col gap-2">
								{overview.criteria.map((criterion) => (
									<div
										key={criterion.key}
										className="flex items-center justify-between gap-3"
									>
										<dt className="text-sm text-gray-700">{criterion.label}</dt>
										<dd className="flex items-center gap-2">
											{criterion.count ? (
												<>
													<StarRating
														value={Math.round(criterion.average)}
														label={`${criterion.label}, média`}
													/>
													<span className="w-8 text-right text-sm font-medium text-gray-900">
														{decimal(criterion.average)}
													</span>
												</>
											) : (
												<span className="text-xs text-gray-400">Sem nota</span>
											)}
										</dd>
									</div>
								))}
							</dl>
						</div>
					</section>

					{/* Every rating, with everything answered */}
					<section className="flex flex-col gap-3">
						<h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
							Avaliações por evento
						</h2>
						{rated.map(({ proposal, rating }) => (
							<RatingSummary
								key={proposal.identificadorUnico}
								rating={rating}
								raterName={raterName(proposal)}
								eventLabel={eventLabel(proposal)}
							/>
						))}
					</section>
				</>
			)}
		</div>
	);
};

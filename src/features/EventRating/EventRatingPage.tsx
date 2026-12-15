import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { format, parseISO } from "date-fns";
import {
	CalendarDays,
	CheckCircle2,
	Clock,
	Info,
	Loader2,
	MapPin,
	Music,
	RotateCcw,
	ThumbsDown,
	ThumbsUp,
} from "lucide-react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/Button/Button";
import { Textarea } from "@/components/ui/Textarea/Textarea";
import { LazyImage } from "@/components/ui/LazyImage/LazyImage";
import { useProposalById } from "@/hooks/useProposals";
import { useMusicalProduct } from "@/hooks/useMusicalProducts";
import { useAuthStore } from "@/store/authStore";
import { cn } from "@/lib/utils/cn";
import { StarRating } from "./components/StarRating";
import {
	COMMENT_MAX,
	CRITERIA,
	type CriterionKey,
	type EventRating,
	canRateEvent,
	clearDemoRating,
	eventHasHappened,
	getDemoRating,
	saveDemoRating,
} from "./utils/ratingDemo";

// Day only: a bare date would shift a day back in UTC-3
const formatDay = (date: string | null | undefined) =>
	date ? format(parseISO(date.slice(0, 10)), "dd/MM/yyyy") : "-";

const DemoBanner = () => (
	<div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
		<Info size={18} className="mt-0.5 shrink-0" />
		<p>
			<strong>Versão de demonstração.</strong> A avaliação fica só neste
			navegador e não é enviada ao servidor.
		</p>
	</div>
);

interface EventRatingPageProps {
	identificadorUnico: string;
}

export const EventRatingPage = ({
	identificadorUnico,
}: EventRatingPageProps) => {
	const navigate = useNavigate();
	const { user } = useAuthStore();
	const {
		data: proposal,
		isLoading,
		error,
	} = useProposalById(identificadorUnico);
	const artistId = proposal?.produtoMusical?.id ?? 0;
	const { data: artistList } = useMusicalProduct(artistId, artistId > 0);
	const artist = artistList?.[0];

	const [saved, setSaved] = useState<EventRating | null>(() =>
		getDemoRating(identificadorUnico)
	);
	const [nota, setNota] = useState(0);
	const [criterios, setCriterios] = useState<
		Partial<Record<CriterionKey, number>>
	>({});
	const [comentario, setComentario] = useState("");
	const [recomenda, setRecomenda] = useState<boolean | null>(null);
	const [showError, setShowError] = useState(false);

	const artistName = proposal?.produtoMusical?.nome ?? "o artista";

	const handleSubmit = (event: React.FormEvent) => {
		event.preventDefault();
		if (!nota) {
			setShowError(true);
			return;
		}
		const rating: EventRating = {
			nota,
			criterios,
			comentario: comentario.trim(),
			recomenda,
			data: new Date().toISOString(),
		};
		saveDemoRating(identificadorUnico, rating);
		setSaved(rating);
		window.scrollTo({ top: 0, behavior: "smooth" });
	};

	const resetDemo = () => {
		clearDemoRating(identificadorUnico);
		setSaved(null);
		setNota(0);
		setCriterios({});
		setComentario("");
		setRecomenda(null);
		setShowError(false);
	};

	if (isLoading) {
		return (
			<MainLayout>
				<div className="flex min-h-[60vh] items-center justify-center">
					<Loader2 className="h-8 w-8 animate-spin text-primary-600" />
				</div>
			</MainLayout>
		);
	}

	if (error || !proposal) {
		return (
			<MainLayout>
				<div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
					<h1 className="text-xl font-semibold text-gray-900">
						Evento não encontrado
					</h1>
					<p className="text-gray-600">
						Não encontramos o evento deste link. Confira se você entrou com a
						conta que fez a contratação.
					</p>
					<Button onClick={() => void navigate({ to: "/" })}>
						Ir para a página inicial
					</Button>
				</div>
			</MainLayout>
		);
	}

	const canRate = canRateEvent(proposal);
	const happened = eventHasHappened(proposal.dataFim, proposal.dataInicio);

	const eventCard = (
		<div className="flex gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
			<LazyImage
				src={artist?.fotoPerfil}
				alt={artistName}
				className="h-20 w-20 shrink-0 rounded-lg object-cover"
			/>
			<div className="flex min-w-0 flex-col gap-1">
				<p className="truncate text-lg font-semibold text-gray-900">
					{artistName}
				</p>
				<p className="flex items-center gap-1.5 text-sm text-gray-600">
					<Music size={14} className="shrink-0" />
					{proposal.tipoEvento?.nome ?? "Evento"}
				</p>
				<p className="flex items-center gap-1.5 text-sm text-gray-600">
					<CalendarDays size={14} className="shrink-0" />
					{formatDay(proposal.dataInicio)}
					{proposal.horaInicio && (
						<>
							<Clock size={14} className="ml-2 shrink-0" />
							{proposal.horaInicio.slice(0, 5)}
						</>
					)}
				</p>
				{proposal.local && (
					<p className="flex items-center gap-1.5 text-sm text-gray-600">
						<MapPin size={14} className="shrink-0" />
						<span className="truncate">{proposal.local}</span>
					</p>
				)}
			</div>
		</div>
	);

	return (
		<MainLayout>
			<div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-8 sm:px-6">
				<DemoBanner />

				{saved ? (
					<>
						<div className="flex flex-col items-center gap-3 text-center">
							<CheckCircle2 size={48} className="text-green-600" />
							<h1 className="text-2xl font-semibold text-gray-900">
								Obrigado pela sua avaliação!
							</h1>
							<p className="text-gray-600">
								Ela ajuda outras pessoas a escolher e ajuda {artistName} a saber
								o que deu certo.
							</p>
						</div>

						{eventCard}

						<section className="flex flex-col gap-3">
							<h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
								Assim ela aparece no perfil de {artistName}
							</h2>
							<div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
								<div className="flex items-center justify-between gap-3">
									<div>
										<p className="font-semibold text-gray-900">
											{user?.nome ?? "Você"}
										</p>
										<p className="text-xs text-gray-500">
											{proposal.tipoEvento?.nome ?? "Evento"} ·{" "}
											{formatDay(proposal.dataInicio)}
										</p>
									</div>
									<StarRating value={saved.nota} label="Nota geral" />
								</div>
								{saved.comentario && (
									<p className="whitespace-pre-line text-sm text-gray-800">
										{saved.comentario}
									</p>
								)}
								{saved.recomenda && (
									<p className="flex items-center gap-1.5 text-sm text-green-700">
										<ThumbsUp size={14} /> Recomenda
									</p>
								)}
							</div>
							<p className="text-xs text-gray-500">
								A avaliação não pode ser refeita depois de enviada.
							</p>
						</section>

						<div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
							<Button
								variant="transparent"
								size="sm"
								onClick={resetDemo}
								className="flex items-center gap-2"
							>
								<RotateCcw size={16} />
								Apagar e avaliar de novo (demonstração)
							</Button>
							<Button
								size="sm"
								onClick={() =>
									void navigate({ to: "/band/me", search: { tab: "hires" } })
								}
							>
								Ver minhas contratações
							</Button>
						</div>
					</>
				) : (
					<>
						<div className="flex flex-col gap-2">
							<h1 className="text-2xl font-semibold text-gray-900">
								Como foi o seu evento?
							</h1>
							<p className="text-gray-600">
								Conte como foi com {artistName}. Leva poucos minutos.
							</p>
						</div>

						{eventCard}

						{!canRate ? (
							<div className="rounded-xl border border-gray-200 bg-gray-50 p-6 text-center text-gray-700">
								{happened
									? "Só é possível avaliar eventos com a contratação concluída."
									: "A avaliação fica disponível no dia seguinte ao evento."}
							</div>
						) : (
							<form
								onSubmit={handleSubmit}
								className="flex flex-col gap-6 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6"
								noValidate
							>
								<fieldset className="flex flex-col gap-2">
									<legend className="mb-2 font-semibold text-gray-900">
										Nota geral <span className="text-primary-600">*</span>
									</legend>
									<StarRating
										value={nota}
										onChange={(value) => {
											setNota(value);
											setShowError(false);
										}}
										label="Nota geral"
										size="lg"
										showLabel
									/>
									{showError && (
										<p className="text-sm text-red-600" role="alert">
											Escolha uma nota de 1 a 5 estrelas.
										</p>
									)}
								</fieldset>

								<fieldset className="flex flex-col gap-3">
									<legend className="mb-1 font-semibold text-gray-900">
										Avalie também{" "}
										<span className="text-sm font-normal text-gray-500">
											(opcional)
										</span>
									</legend>
									{CRITERIA.map((criterion) => (
										<div
											key={criterion.key}
											className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between"
										>
											<span className="text-sm text-gray-700">
												{criterion.label}
											</span>
											<StarRating
												value={criterios[criterion.key] ?? 0}
												onChange={(value) => {
													setCriterios((current) => ({
														...current,
														[criterion.key]: value,
													}));
												}}
												label={criterion.label}
											/>
										</div>
									))}
								</fieldset>

								<fieldset className="flex flex-col gap-2">
									<legend className="mb-1 font-semibold text-gray-900">
										Você recomendaria {artistName}?{" "}
										<span className="text-sm font-normal text-gray-500">
											(opcional)
										</span>
									</legend>
									<div className="flex gap-3">
										{[
											{ value: true, label: "Sim", Icon: ThumbsUp },
											{ value: false, label: "Não", Icon: ThumbsDown },
										].map(({ value, label, Icon }) => (
											<button
												key={label}
												type="button"
												aria-pressed={recomenda === value}
												onClick={() => {
													setRecomenda(recomenda === value ? null : value);
												}}
												className={cn(
													"flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors",
													recomenda === value
														? "border-primary-600 bg-primary-50 text-primary-700"
														: "border-gray-300 text-gray-700 hover:bg-gray-50"
												)}
											>
												<Icon size={16} />
												{label}
											</button>
										))}
									</div>
								</fieldset>

								<div className="flex flex-col gap-2">
									<label
										htmlFor="rating-comment"
										className="font-semibold text-gray-900"
									>
										Comentário{" "}
										<span className="text-sm font-normal text-gray-500">
											(opcional)
										</span>
									</label>
									<Textarea
										id="rating-comment"
										value={comentario}
										maxLength={COMMENT_MAX}
										rows={4}
										placeholder="O que deu certo? O que poderia ser melhor?"
										onChange={(event) => {
											setComentario(event.target.value);
										}}
									/>
									<p className="self-end text-xs text-gray-500">
										{comentario.length}/{COMMENT_MAX}
									</p>
								</div>

								<div className="flex flex-col gap-3 border-t border-gray-100 pt-4">
									<p className="text-sm text-gray-600">
										Você avalia uma vez só: depois de enviada, a avaliação não
										pode ser refeita.
									</p>
									<Button
										type="submit"
										className="w-full sm:w-auto sm:self-end"
									>
										Enviar avaliação
									</Button>
								</div>
							</form>
						)}
					</>
				)}
			</div>
		</MainLayout>
	);
};

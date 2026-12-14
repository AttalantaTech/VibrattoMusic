import { useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Loader, MapPin } from "lucide-react";
import type { MusicalProductSearchRequest } from "@/api/types";
import { ArtistCardWithFavorites } from "@/components/cards/ArtistCard/ArtistCardWithFavorites";
import { Button } from "@/components/ui/Button/Button";
import { DropdownSelect } from "@/components/ui/DropdownSelect/DropdownSelect";
import { useFilterLookup } from "@/features/MusicalProfile/hooks/useFilterLookup";
import { useSearchMusicalProducts } from "@/hooks/useMusicalProducts";
import { useMyCity, type LocateStatus } from "@/hooks/useMyCity";

const STATUS_MESSAGE: Partial<Record<LocateStatus, string>> = {
	denied:
		"Você não permitiu o acesso à localização. Escolha sua cidade na lista.",
	unavailable:
		"Não conseguimos descobrir sua localização. Escolha sua cidade na lista.",
};

/** City picker from the API, the same one as the Home "Localização" filter */
const CityPicker = ({
	onPick,
}: {
	onPick: (city: { value: string; label: string }) => void;
}) => {
	const [searchCity, setSearchCity] = useState("");
	const [cityPage, setCityPage] = useState(1);
	const [hasMoreCities, setHasMoreCities] = useState(true);
	const { cityOptions, isFetchingCities } = useFilterLookup({
		cityPage,
		setCityPage,
		hasMoreCities,
		setHasMoreCities,
		cityPageSize: 20,
		searchCityByName: searchCity,
	});

	return (
		<DropdownSelect
			icon={<MapPin size={18} />}
			id="nearby-city"
			label="Escolher cidade"
			options={cityOptions}
			selectedOption={null}
			setSelectedOption={(option) => {
				if (option) onPick(option);
			}}
			searchTerm={searchCity}
			setSearchTerm={setSearchCity}
			onReachEnd={() => {
				if (!hasMoreCities || isFetchingCities) return;
				setCityPage((previous) => previous + 1);
			}}
			isLoading={isFetchingCities}
		/>
	);
};

const LocateButton = ({
	status,
	onClick,
}: {
	status: LocateStatus;
	onClick: () => void;
}) => (
	<Button
		type="button"
		size="sm"
		className="flex items-center gap-2"
		disabled={status === "locating"}
		onClick={onClick}
	>
		{status === "locating" ? (
			<Loader size={16} className="animate-spin" />
		) : (
			<MapPin size={16} />
		)}
		{status === "locating" ? "Localizando..." : "Usar minha localização"}
	</Button>
);

/**
 * "Encontre profissionais na sua cidade" on the Home, for visitors too. The
 * city comes from the browser's location (asked only on click) or from the
 * list, and stays remembered on this browser. All categories show
 */
export const NearbyProfessionals = () => {
	const navigate = useNavigate();
	const { city, setCity, locate, status } = useMyCity();
	const [isChanging, setIsChanging] = useState(false);

	const request = useMemo<MusicalProductSearchRequest>(
		() => ({
			codigoMunicipio: city ? Number(city.value) : undefined,
			limite: 10,
			ordenarPorAvaliacao: true,
			tamanhoPagina: 10,
			pagina: 1,
		}),
		[city]
	);
	const { data, isLoading } = useSearchMusicalProducts(request, !!city);
	const professionals = data?.dados ?? [];

	const pickCity = (next: { value: string; label: string }) => {
		setCity(next);
		setIsChanging(false);
	};

	const message = STATUS_MESSAGE[status];
	const showChooser = !city || isChanging;

	return (
		<section
			aria-labelledby="nearby-title"
			className="w-full flex flex-col py-8 px-4 sm:px-8 lg:px-12 xl:px-16 gap-5 max-w-9xl mx-auto"
		>
			<div className="flex w-full justify-between items-center gap-4 flex-col sm:flex-row">
				<div className="flex flex-col gap-1 text-center sm:text-left">
					<h2
						id="nearby-title"
						className="font-bold text-xl sm:text-2xl lg:text-3xl"
					>
						{city
							? `Profissionais em ${city.label}`
							: "Encontre profissionais na sua cidade"}
					</h2>
					{city && !isChanging ? (
						<button
							type="button"
							className="self-center sm:self-start text-sm font-medium text-gray-500 hover:text-gray-700 hover:underline"
							onClick={() => {
								setIsChanging(true);
							}}
						>
							Trocar cidade
						</button>
					) : null}
				</div>
				{city && professionals.length > 0 ? (
					<Link
						to="/search"
						search={{ codigoMunicipio: city }}
						className="flex items-center gap-2 font-semibold text-primary-700 text-base sm:text-lg whitespace-nowrap hover:underline"
					>
						Ver todos
						<ArrowRight size={18} />
					</Link>
				) : null}
			</div>

			{showChooser ? (
				<div className="flex flex-col items-center gap-4 rounded-lg border border-primary-200 bg-primary-50/30 p-6 text-center">
					<p className="text-gray-700">
						{city
							? "Escolha outra cidade ou use sua localização."
							: "Veja quem toca perto de você."}
					</p>
					<div className="flex flex-col sm:flex-row items-center gap-3">
						<LocateButton status={status} onClick={() => void locate()} />
						<span className="text-sm text-gray-500">ou</span>
						<CityPicker onPick={pickCity} />
					</div>
					{message ? (
						<p role="status" className="text-sm text-gray-600">
							{message}
						</p>
					) : null}
					{isChanging ? (
						<button
							type="button"
							className="text-sm font-medium text-gray-500 hover:underline"
							onClick={() => {
								setIsChanging(false);
							}}
						>
							Cancelar
						</button>
					) : null}
				</div>
			) : isLoading ? (
				<div className="flex gap-4 overflow-x-hidden pb-4">
					{Array.from({ length: 4 }).map((_, index) => (
						<div key={index} className="flex-none w-64 animate-pulse">
							<div className="bg-gray-300 h-48 rounded-lg mb-4" />
							<div className="bg-gray-300 h-4 rounded w-3/4 mb-2" />
							<div className="bg-gray-300 h-4 rounded w-1/2" />
						</div>
					))}
				</div>
			) : professionals.length > 0 ? (
				<div className="flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory">
					{professionals.map((professional) => (
						<div key={professional.id} className="flex-none w-64 snap-start">
							<ArtistCardWithFavorites
								product={professional}
								onProfileClick={() =>
									navigate({
										to: "/band/profile/$id",
										params: { id: professional.id.toString() },
									})
								}
							/>
						</div>
					))}
				</div>
			) : (
				<div className="flex flex-col items-center gap-4 rounded-lg border border-gray-200 p-6 text-center">
					<p className="text-gray-700">
						Ainda não temos profissionais em {city?.label}.
					</p>
					<div className="flex flex-col sm:flex-row gap-3">
						<Button
							type="button"
							variant="outline"
							size="sm"
							onClick={() => {
								setIsChanging(true);
							}}
						>
							Escolher outra cidade
						</Button>
						<Link to="/search">
							<Button type="button" size="sm">
								Ver todos os profissionais
							</Button>
						</Link>
					</div>
				</div>
			)}
		</section>
	);
};

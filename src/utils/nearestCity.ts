/**
 * Finds the city a person is in from the browser's coordinates, without
 * sending them anywhere: public/data/municipios.json holds every Brazilian
 * municipality (IBGE code, "Nome - UF", latitude, longitude of its seat) and
 * the nearest seat wins. The IBGE code is the same id the API uses for cities
 * (codigoMunicipio), so the result goes straight into the search
 */

/** [IBGE code, "Nome - UF", latitude, longitude] */
export type Municipality = [number, string, number, number];

export type City = { value: string; label: string };

export const MUNICIPALITIES_URL = "/data/municipios.json";

const EARTH_RADIUS_KM = 6371;
const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/** Great-circle distance in km (haversine) */
export const distanceKm = (
	latitudeA: number,
	longitudeA: number,
	latitudeB: number,
	longitudeB: number
): number => {
	const deltaLatitude = toRadians(latitudeB - latitudeA);
	const deltaLongitude = toRadians(longitudeB - longitudeA);
	const a =
		Math.sin(deltaLatitude / 2) ** 2 +
		Math.cos(toRadians(latitudeA)) *
			Math.cos(toRadians(latitudeB)) *
			Math.sin(deltaLongitude / 2) ** 2;
	return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
};

/**
 * The municipality whose seat is closest. Near a border it may pick the
 * neighbour, which is why the section always lets the person change the city
 */
export const findNearestCity = (
	latitude: number,
	longitude: number,
	municipalities: ReadonlyArray<Municipality>
): City | null => {
	let nearest: Municipality | null = null;
	let shortest = Infinity;
	for (const municipality of municipalities) {
		const distance = distanceKm(
			latitude,
			longitude,
			municipality[2],
			municipality[3]
		);
		if (distance < shortest) {
			shortest = distance;
			nearest = municipality;
		}
	}
	return nearest ? { value: String(nearest[0]), label: nearest[1] } : null;
};

let municipalitiesRequest: Promise<Array<Municipality>> | null = null;

/** Downloaded only when someone asks for their location, then kept */
export const loadMunicipalities = (): Promise<Array<Municipality>> => {
	municipalitiesRequest ??= fetch(MUNICIPALITIES_URL)
		.then((response) => {
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			return response.json() as Promise<Array<Municipality>>;
		})
		.catch((error: unknown) => {
			// Let the next click try again
			municipalitiesRequest = null;
			throw error;
		});
	return municipalitiesRequest;
};

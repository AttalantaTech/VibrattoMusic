import type { MusicalProduct } from "@/api/types";
import type { ProfileReadiness } from "../types";

/** What the profile already has, for the automatic items of every event */
export const profileReadiness = (
	product: MusicalProduct | null | undefined
): ProfileReadiness => ({
	rider: !!(product?.rider || product?.riderTexto),
	stageMap: !!(product?.mapaPalcoLink || product?.mapaPalco?.length),
	dressingRoom: !!(
		product?.camarimIncluso ||
		product?.infraCamarim ||
		product?.infraCamarimTexto
	),
});

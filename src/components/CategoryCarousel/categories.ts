import banda from "@/assets/images/categories/banda.webp";
import duoTrio from "@/assets/images/categories/duo-trio.webp";
import engenheiroAudio from "@/assets/images/categories/engenheiro-audio.webp";
import instrumentista from "@/assets/images/categories/instrumentista.webp";
import produtorStaff from "@/assets/images/categories/produtor-staff.webp";
import type { Option } from "@/components/forms/Select/Select";

export type HomeCategory = {
	/** React key and image name */
	key: string;
	/**
	 * Categories of filtro/Categoria the card covers, with the API names: a
	 * card may join several (Duo + Trio), and the Search page filters by all
	 */
	categories: ReadonlyArray<Option>;
	/** The category name, the same pattern on every card */
	title: string;
	text: string;
	image: string;
};

/**
 * The Home carousel (prototype, 11/12/2026): 5 cards, some joining two API
 * categories. Images, titles and texts by Danilo; ids checked against
 * filtro/Categoria. DJ and Coletivo are left out of the Home on purpose
 */
export const HOME_CATEGORIES: ReadonlyArray<HomeCategory> = [
	{
		key: "banda",
		categories: [{ value: "1", label: "Banda" }],
		title: "Bandas de Diversos Estilos",
		text: "Garanta a animação da sua festa, encontre o artista ideal para seu evento.",
		image: banda,
	},
	{
		key: "duo-trio",
		categories: [
			{ value: "3", label: "Duo" },
			{ value: "2", label: "Trio" },
		],
		title: "Duos e Trios",
		text: "Música de qualidade em formato reduzido para cerimônias, aniversários, confraternizações e muito mais.",
		image: duoTrio,
	},
	{
		key: "instrumentista",
		categories: [{ value: "5", label: "Instrumentista Solo" }],
		title: "Instrumentistas Solo",
		text: "Encontre músicos de diversos instrumentos para sua banda ou para seu evento.",
		image: instrumentista,
	},
	{
		key: "engenheiro-audio",
		categories: [{ value: "8", label: "Engenheiro de Áudio" }],
		title: "Engenheiros de Áudio",
		text: "Som perfeito em cada detalhe. Engenheiros de áudio que garantem o som perfeito do seu evento.",
		image: engenheiroAudio,
	},
	{
		key: "produtor-staff",
		categories: [
			{ value: "7", label: "Produtor" },
			{ value: "9", label: "Staff (Roadie)" },
		],
		title: "Produtores e Staffs",
		text: "Faça seu evento e seu show acontecer com organização e eficiência.",
		image: produtorStaff,
	},
];

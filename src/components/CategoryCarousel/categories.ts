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
		title: "Sua festa merece som ao vivo",
		text: "Bandas para casamentos, formaturas e shows. Clique e encontre a sua!",
		image: banda,
	},
	{
		key: "duo-trio",
		categories: [
			{ value: "3", label: "Duo" },
			{ value: "2", label: "Trio" },
		],
		title: "Formações intimistas, clima inesquecível",
		text: "Duos e trios de MPB, forró, sertanejo e muito mais. Clique e descubra!",
		image: duoTrio,
	},
	{
		key: "instrumentista",
		categories: [{ value: "5", label: "Instrumentista Solo" }],
		title: "Um instrumento, muita emoção",
		text: "Sax, violino, piano e mais para momentos especiais. Clique e encontre!",
		image: instrumentista,
	},
	{
		key: "engenheiro-audio",
		categories: [{ value: "8", label: "Engenheiro de Áudio" }],
		title: "Som perfeito em cada detalhe",
		text: "Engenheiros de áudio que garantem a qualidade do seu evento. Clique e veja!",
		image: engenheiroAudio,
	},
	{
		key: "produtor-staff",
		categories: [
			{ value: "7", label: "Produtor" },
			{ value: "9", label: "Staff (Roadie)" },
		],
		title: "Bastidores em boas mãos",
		text: "Produtores, roadies e equipe técnica para seu evento acontecer. Clique e confira!",
		image: produtorStaff,
	},
];

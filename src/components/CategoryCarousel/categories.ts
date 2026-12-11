import banda from "@/assets/images/categories/banda.webp";
import coletivo from "@/assets/images/categories/coletivo.webp";
import dj from "@/assets/images/categories/dj.webp";
import duo from "@/assets/images/categories/duo.webp";
import engenheiroAudio from "@/assets/images/categories/engenheiro-audio.webp";
import instrumentista from "@/assets/images/categories/instrumentista.webp";
import produtor from "@/assets/images/categories/produtor.webp";
import staff from "@/assets/images/categories/staff.webp";
import trio from "@/assets/images/categories/trio.webp";

export type HomeCategory = {
	/** Id in filtro/Categoria — the Search page filters by it */
	id: number;
	/** Name as the API returns it, shown in the Search filter */
	name: string;
	title: string;
	text: string;
	image: string;
};

/**
 * The Home carousel, in the order agreed on 11/12/2026. Images, titles and
 * texts by Danilo; ids checked against filtro/Categoria
 */
export const HOME_CATEGORIES: ReadonlyArray<HomeCategory> = [
	{
		id: 1,
		name: "Banda",
		title: "Sua festa merece som ao vivo",
		text: "Bandas para casamentos, formaturas e shows. Clique e encontre a sua!",
		image: banda,
	},
	{
		id: 6,
		name: "DJ",
		title: "A pista cheia do começo ao fim",
		text: "DJs que leem o público e fazem todo mundo dançar. Clique e confira!",
		image: dj,
	},
	{
		id: 5,
		name: "Instrumentista Solo",
		title: "Um instrumento, muita emoção",
		text: "Sax, violino, piano e mais para momentos especiais. Clique e encontre!",
		image: instrumentista,
	},
	{
		id: 7,
		name: "Produtor",
		title: "Da ideia ao som profissional",
		text: "Produtores musicais para dar vida ao seu projeto. Clique e conheça!",
		image: produtor,
	},
	{
		id: 8,
		name: "Engenheiro de Áudio",
		title: "Som perfeito em cada detalhe",
		text: "Engenheiros de áudio que garantem a qualidade do seu evento. Clique e veja!",
		image: engenheiroAudio,
	},
	{
		id: 3,
		name: "Duo",
		title: "Dois talentos, o clima perfeito",
		text: "Duos para cerimônias, jantares e bares. Clique e escolha o seu!",
		image: duo,
	},
	{
		id: 2,
		name: "Trio",
		title: "Três vozes, uma só harmonia",
		text: "Trios de forró, MPB, samba e muito mais. Clique e descubra!",
		image: trio,
	},
	{
		id: 10,
		name: "Coletivo",
		title: "Vários talentos, uma só energia",
		text: "Coletivos que transformam seu evento em experiência. Clique e conheça!",
		image: coletivo,
	},
	{
		id: 9,
		name: "Staff (Roadie)",
		title: "Os bastidores do seu evento em boas mãos",
		text: "Roadies e staff para montagem e estrutura. Clique e confira!",
		image: staff,
	},
];

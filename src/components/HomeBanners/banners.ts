import contratanteDesktop from "@/assets/images/banners/contratante-desktop.webp";
import contratanteCelular from "@/assets/images/banners/contratante-celular.webp";
import profissionalDesktop from "@/assets/images/banners/profissional-desktop.webp";
import profissionalCelular from "@/assets/images/banners/profissional-celular.webp";

/** Who the banner talks to; also the role the sign-up page starts with */
export type BannerAudience = "contratante" | "musico";

export interface HomeBanner {
	audience: BannerAudience;
	/** 2880×800 art, from 768px up */
	desktop: string;
	/** 1080×1080 art, below 768px */
	mobile: string;
	/** The text drawn inside the image, for screen readers */
	alt: string;
}

// Order agreed with Felipe (10/12): hirer first, then professional
export const HOME_BANNERS: Array<HomeBanner> = [
	{
		audience: "contratante",
		desktop: contratanteDesktop,
		mobile: contratanteCelular,
		alt: "Seu evento começa com a música certa. Encontre seu artista.",
	},
	{
		audience: "musico",
		desktop: profissionalDesktop,
		mobile: profissionalCelular,
		alt: "Crie o seu perfil, divulgue o seu trabalho e gerencie toda a sua carreira em um só lugar. Cadastre-se agora.",
	},
];

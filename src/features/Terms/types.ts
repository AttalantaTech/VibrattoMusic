/**
 * The terms the person accepts (back-end by Cunha, 11/2026). The code goes in
 * the address: GET termoAceite/{code}, POST termoAceite/{code}/assinar
 */
export const TERM_CODES = {
	/** Everyone with an account (client and professional) */
	use: "TERMOS_USO",
	/** Before publishing a professional profile */
	publication: "PUBLICACAOPRODUTOMUSICAL",
} as const;

export type TermCode = (typeof TERM_CODES)[keyof typeof TERM_CODES];

/**
 * What GET termoAceite/{code} answers. Already accepted: only
 * { assinado: true }. Not accepted (or a new version): the version to accept
 * and its text, in HTML
 */
export interface TermStatus {
	assinado: boolean;
	versao?: number;
	texto?: string;
}

/** The words of the dialog for each term */
export const TERM_COPY: Record<
	TermCode,
	{ title: string; check: string; intro: string }
> = {
	TERMOS_USO: {
		title: "Termos de Uso da Vibratto",
		intro: "Para continuar usando a Vibratto, leia e aceite os termos de uso.",
		check:
			"Li e aceito os Termos de Uso e a Política de Privacidade da Vibratto e declaro ter 18 anos ou mais.",
	},
	PUBLICACAOPRODUTOMUSICAL: {
		title: "Termo de Publicação do Perfil Profissional",
		intro:
			"Antes de publicar o seu perfil, leia e aceite o termo de publicação.",
		check:
			"Declaro que as informações e mídias deste perfil são verdadeiras, que tenho autorização de todos os integrantes e os direitos sobre o conteúdo publicado, e concordo com o Termo de Publicação de Perfil.",
	},
};

import { showApiError } from "@/utils/showApiError";

/** Saves the contract's PDF as "contrato.pdf" */
export const downloadContract = (pdfUrl: string) => {
	try {
		const link = document.createElement("a");
		link.href = pdfUrl;
		link.download = "contrato.pdf";
		document.body.appendChild(link);
		link.click();
		document.body.removeChild(link);
	} catch (error) {
		showApiError(error, "Erro ao baixar contrato");
	}
};

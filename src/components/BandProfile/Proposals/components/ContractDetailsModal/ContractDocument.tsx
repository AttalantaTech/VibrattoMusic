import { FileText } from "lucide-react";
import { PdfViewer } from "@/components/PdfViewer/PdfViewer";
import { useContractSections } from "@/hooks/useContracts";

interface ContractDocumentProps {
	proposalId: number;
	/** The contract's PDF, from useContractPDF */
	pdfUrl?: string | null;
	pdfLoading?: boolean;
}

/**
 * The contract itself: its clauses when the API sends them, else the PDF.
 * Shared by the contract dialog and the Contrato tab of an event (Meus shows)
 */
export const ContractDocument = ({
	proposalId,
	pdfUrl,
	pdfLoading = false,
}: ContractDocumentProps) => {
	const { data: contractSections } = useContractSections(proposalId);

	return (
		<div className="rounded-lg border border-gray-200">
			{contractSections && contractSections.length > 0 ? (
				<div className="max-h-[60vh] space-y-4 overflow-y-auto p-4">
					{contractSections.map((section) => (
						<div
							key={section.numero}
							className="rounded-lg border bg-gray-50 p-4"
						>
							<h3 className="mb-2 font-semibold text-gray-900">
								{section.numero}. {section.titulo}
							</h3>
							<pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-gray-700">
								{section.texto}
							</pre>
						</div>
					))}
				</div>
			) : pdfUrl ? (
				<PdfViewer
					src={`${pdfUrl}#toolbar=0`}
					className="h-[60dvh] w-full border-0 sm:h-[700px]"
					title="Contrato PDF"
				/>
			) : (
				<div className="py-12 text-center text-gray-500">
					<FileText className="mx-auto mb-3 h-10 w-10 text-gray-400" />
					<p>
						{pdfLoading
							? "Carregando contrato..."
							: "O contrato ainda não está disponível."}
					</p>
				</div>
			)}
		</div>
	);
};

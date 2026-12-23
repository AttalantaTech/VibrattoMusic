import { useState } from "react";
import { FileSignature, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog/ConfirmDialog";

interface SignContractButtonProps {
	isLoading?: boolean;
	/** Accepts the proposal (the D4Sign e-mails go out) */
	onSign: () => Promise<void>;
}

/**
 * "Assinar Contrato", confirmed first: it can't be undone and the e-mails
 * come from D4Sign, which the contractor may not know
 */
export const SignContractButton = ({
	isLoading = false,
	onSign,
}: SignContractButtonProps) => {
	const [isConfirming, setIsConfirming] = useState(false);

	return (
		<>
			<Button
				className="border-green-600 bg-green-600 hover:bg-green-700 disabled:opacity-50"
				disabled={isLoading}
				onClick={() => {
					setIsConfirming(true);
				}}
			>
				{isLoading ? (
					<Loader2 className="h-4 w-4 animate-spin" />
				) : (
					<FileSignature className="mr-2 h-4 w-4" />
				)}
				Assinar Contrato
			</Button>

			<ConfirmDialog
				open={isConfirming}
				onOpenChange={setIsConfirming}
				title="Assinar o contrato?"
				description={
					<>
						Você vai receber no e-mail cadastrado uma mensagem da{" "}
						<strong>D4Sign</strong>, a plataforma de assinatura digital, com o
						link para assinar o contrato. O profissional recebe a dele.
					</>
				}
				confirmLabel="Assinar Contrato"
				pendingLabel="Enviando..."
				confirmVariant="primary"
				onConfirm={onSign}
			/>
		</>
	);
};

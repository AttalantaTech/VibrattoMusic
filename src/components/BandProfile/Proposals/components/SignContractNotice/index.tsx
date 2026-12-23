import { FileSignature } from "lucide-react";
import { EMAIL_NOT_FOUND_HELP } from "../../utils/signatureTexts";

/**
 * The contractor, on a pending proposal, reads the contract first: signing it
 * is what accepts the proposal and sends the D4Sign e-mails
 */
export const SignContractNotice = () => (
	<div
		role="note"
		className="my-4 rounded-lg border border-primary-200 bg-primary-50 p-4"
	>
		<div className="flex gap-3">
			<FileSignature className="mt-0.5 h-5 w-5 flex-shrink-0 text-primary-600" />
			<div className="min-w-0 flex-1 text-sm text-primary-800">
				<p className="font-semibold">Leia o contrato antes de assinar</p>
				<p className="mt-1">
					Confira se está tudo certo. Ao clicar em{" "}
					<strong>Assinar Contrato</strong>, você receberá no e-mail cadastrado
					as orientações para a assinatura do contrato, enviadas pela D4Sign. O
					profissional também recebe as dele.
				</p>
				<p className="mt-2">{EMAIL_NOT_FOUND_HELP}</p>
			</div>
		</div>
	</div>
);

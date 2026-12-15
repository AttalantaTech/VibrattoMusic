import { Info } from "lucide-react";

/** While the API has no rating route, the ratings live in this browser */
export const DemoBanner = () => (
	<div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
		<Info size={18} className="mt-0.5 shrink-0" />
		<p>
			<strong>Versão de demonstração.</strong> As avaliações ficam só neste
			navegador e não são enviadas ao servidor.
		</p>
	</div>
);

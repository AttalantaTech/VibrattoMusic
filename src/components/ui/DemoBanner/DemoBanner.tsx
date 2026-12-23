import { FlaskConical } from "lucide-react";

/**
 * The checklist and the rating are demonstrations until the back-end keeps
 * their data: every screen of them says so, the same way
 */
export const DemoBanner = ({ text }: { text: string }) => (
	<div
		role="note"
		className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900"
	>
		<FlaskConical size={18} className="mt-0.5 shrink-0" />
		<p>
			<strong>DEMONSTRAÇÃO.</strong> {text}
		</p>
	</div>
);

/** The small mark next to a menu item or a tab */
export const DemoTag = ({ className = "" }: { className?: string }) => (
	<span
		className={`rounded bg-amber-100 px-1.5 text-[11px] font-semibold uppercase leading-4 text-amber-800 ${className}`}
	>
		Demo
	</span>
);

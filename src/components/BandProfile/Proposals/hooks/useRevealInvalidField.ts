import { useCallback, useRef, type Dispatch, type SetStateAction } from "react";
import type { FieldErrors, FieldValues } from "react-hook-form";
import {
	type ProposalSection,
	sectionsWithErrors,
} from "../utils/fieldSections";

type ExpandedSections = Record<ProposalSection, boolean>;

const FOCUSABLE =
	"input:not([type=hidden]):not([disabled]), textarea:not([disabled]), select:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex='-1'])";

/**
 * "Enviar Proposta" with something missing: the closed sections that hold the
 * missing fields open, and the first one (top to bottom) gets the focus.
 * Before, nothing happened when the field was inside a closed section.
 */
export const useRevealInvalidField = (
	setExpandedSections: Dispatch<SetStateAction<ExpandedSections>>
) => {
	const formRef = useRef<HTMLFormElement>(null);

	const onInvalid = useCallback(
		(errors: FieldErrors<FieldValues>) => {
			const toOpen = sectionsWithErrors(Object.keys(errors));
			setExpandedSections((previous) => {
				const next = { ...previous };
				for (const section of toOpen) next[section] = true;
				return next;
			});

			// The opened sections render on the next frame; their error messages
			// (red text under each field) say where the first missing field is
			window.requestAnimationFrame(() => {
				window.requestAnimationFrame(() => {
					// The messages are divs; the red "*" of required labels is a span
					const message =
						formRef.current?.querySelector<HTMLElement>("div.text-red-500");
					const field =
						message?.parentElement?.querySelector<HTMLElement>(FOCUSABLE) ??
						message?.parentElement?.parentElement?.querySelector<HTMLElement>(
							FOCUSABLE
						);
					const target = field ?? message;
					target?.scrollIntoView({ behavior: "smooth", block: "center" });
					field?.focus({ preventScroll: true });
				});
			});
		},
		[setExpandedSections]
	);

	return { formRef, onInvalid };
};

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button/Button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";

interface ConfirmDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	title: string;
	description: ReactNode;
	confirmLabel?: string;
	/** Runs on confirm; the dialog waits for it and closes when it's done */
	onConfirm: () => void | Promise<void>;
}

/**
 * Asks before a destructive action (delete, remove). The browser's
 * confirm() looks out of place and can't be styled, so use this instead
 */
export const ConfirmDialog = ({
	open,
	onOpenChange,
	title,
	description,
	confirmLabel = "Excluir",
	onConfirm,
}: ConfirmDialogProps) => {
	const [isPending, setIsPending] = useState(false);

	const confirm = async () => {
		setIsPending(true);
		try {
			await onConfirm();
			onOpenChange(false);
		} finally {
			setIsPending(false);
		}
	};

	return (
		<Dialog
			open={open}
			onOpenChange={(next) => {
				if (!isPending) onOpenChange(next);
			}}
		>
			<DialogContent className="max-w-md">
				<DialogHeader>
					<DialogTitle>{title}</DialogTitle>
					<DialogDescription className="pt-2">{description}</DialogDescription>
				</DialogHeader>
				<DialogFooter className="gap-2 pt-2 sm:space-x-0">
					<Button
						type="button"
						size="sm"
						variant="secondary"
						disabled={isPending}
						onClick={() => {
							onOpenChange(false);
						}}
					>
						Cancelar
					</Button>
					<Button
						type="button"
						size="sm"
						variant="danger"
						disabled={isPending}
						onClick={() => {
							void confirm();
						}}
					>
						{isPending ? "Excluindo..." : confirmLabel}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
};

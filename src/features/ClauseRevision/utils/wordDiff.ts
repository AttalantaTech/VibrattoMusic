export type DiffPart = { type: "same" | "added" | "removed"; text: string };

// Words and the spaces after them, so joining the parts gives the text back
const tokens = (text: string): Array<string> => text.match(/\S+\s*|\s+/g) ?? [];

const sameWord = (a: string, b: string) => a.trim() === b.trim();

/**
 * Word by word difference between the current clause and the suggestion
 * (longest common subsequence): what stays, what goes and what comes in.
 * Clauses are a few hundred words, well within the table's size.
 */
export const wordDiff = (before: string, after: string): Array<DiffPart> => {
	const a = tokens(before);
	const b = tokens(after);
	const lengths: Array<Array<number>> = Array.from(
		{ length: a.length + 1 },
		() => new Array<number>(b.length + 1).fill(0)
	);
	for (let row = a.length - 1; row >= 0; row--) {
		for (let column = b.length - 1; column >= 0; column--) {
			lengths[row]![column] = sameWord(a[row]!, b[column]!)
				? lengths[row + 1]![column + 1]! + 1
				: Math.max(lengths[row + 1]![column]!, lengths[row]![column + 1]!);
		}
	}

	const parts: Array<DiffPart> = [];
	const push = (type: DiffPart["type"], text: string) => {
		const last = parts.at(-1);
		if (last?.type === type) last.text += text;
		else parts.push({ type, text });
	};

	let row = 0;
	let column = 0;
	while (row < a.length && column < b.length) {
		if (sameWord(a[row]!, b[column]!)) {
			push("same", b[column]!);
			row++;
			column++;
		} else if (lengths[row + 1]![column]! >= lengths[row]![column + 1]!) {
			push("removed", a[row]!);
			row++;
		} else {
			push("added", b[column]!);
			column++;
		}
	}
	while (row < a.length) push("removed", a[row++]!);
	while (column < b.length) push("added", b[column++]!);
	return parts;
};

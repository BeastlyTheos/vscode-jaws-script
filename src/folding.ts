import { LineSource, maskLine } from './context';

export function foldingRanges(document: LineSource): { start: number; end: number }[] {
    const stack: { kind: string; line: number }[] = [];
    const ranges: { start: number; end: number }[] = [];
    let inBlockComment = false;
    for (let line = 0; line < document.lineCount; line++) {
        const masked = maskLine(document.lineAt(line).text, inBlockComment);
        inBlockComment = masked.inBlockComment;
        const { code } = masked;
        const close = /^\s*end(script|function|if|foreach|for|while)\b/i.exec(code);
        if (close) {
            const kind = close[1].toLowerCase();
            const index = stack.map((item) => item.kind).lastIndexOf(kind);
            if (index >= 0) {
                const open = stack[index];
                stack.length = index;
                if (line > open.line) {
                    ranges.push({ start: open.line, end: line });
                }
            }
            continue;
        }
        const open = /^\s*(?:(?:\w+\s+)?(function)|(script|if|foreach|for|while))\b/i.exec(code);
        if (open) {
            stack.push({ kind: (open[1] || open[2]).toLowerCase(), line });
        }
    }
    return ranges;
}

export type InlineToken =
  | {readonly type: 'text'; readonly text: string}
  | {readonly type: 'bold'; readonly text: string}
  | {readonly type: 'italic'; readonly text: string}
  | {readonly type: 'link'; readonly label: string; readonly href: string};

export type BlockToken =
  | {readonly type: 'paragraph'; readonly lines: readonly (readonly InlineToken[])[]}
  | {readonly type: 'list'; readonly items: readonly (readonly InlineToken[])[]};

const INLINE_PATTERN = /\*\*([^*\n]+)\*\*|\*([^*\n]+)\*|\[([^\]\n]+)\]\((https:\/\/[^\s)]+)\)/g;
const LIST_ITEM_PATTERN = /^\s*[-*]\s+(.+)$/;

export function parseInlineTokens(input: string): readonly InlineToken[] {
  const tokens: InlineToken[] = [];
  let lastIndex = 0;
  INLINE_PATTERN.lastIndex = 0;

  let match = INLINE_PATTERN.exec(input);
  while (match !== null) {
    if (match.index > lastIndex) {
      tokens.push({type: 'text', text: input.slice(lastIndex, match.index)});
    }
    if (match[1] !== undefined) {
      tokens.push({type: 'bold', text: match[1]});
    } else if (match[2] !== undefined) {
      tokens.push({type: 'italic', text: match[2]});
    } else if (match[3] !== undefined && match[4] !== undefined) {
      tokens.push({type: 'link', label: match[3], href: match[4]});
    }
    lastIndex = INLINE_PATTERN.lastIndex;
    match = INLINE_PATTERN.exec(input);
  }

  if (lastIndex < input.length) {
    tokens.push({type: 'text', text: input.slice(lastIndex)});
  }

  return tokens;
}

export function parseFormattedText(raw: string | null | undefined): readonly BlockToken[] {
  if (!raw) {
    return [];
  }

  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  const blocks: BlockToken[] = [];
  let paragraphLines: (readonly InlineToken[])[] = [];
  let listItems: (readonly InlineToken[])[] = [];

  const flushParagraph = (): void => {
    if (paragraphLines.length > 0) {
      blocks.push({type: 'paragraph', lines: paragraphLines});
      paragraphLines = [];
    }
  };

  const flushList = (): void => {
    if (listItems.length > 0) {
      blocks.push({type: 'list', items: listItems});
      listItems = [];
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.length === 0) {
      flushParagraph();
      flushList();
      continue;
    }

    const listMatch = LIST_ITEM_PATTERN.exec(line);
    if (listMatch) {
      flushParagraph();
      listItems.push(parseInlineTokens(listMatch[1]));
    } else {
      flushList();
      paragraphLines.push(parseInlineTokens(line));
    }
  }

  flushParagraph();
  flushList();

  return blocks;
}

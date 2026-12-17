import {parseFormattedText, parseInlineTokens} from './formatted-text.util';

describe('formatted-text.util', () => {
  it('parses bold, italic, and https links safely', () => {
    const tokens = parseInlineTokens('Hello **world** and *italic* with [Docs](https://example.com/docs)');
    expect(tokens).toEqual([
      {type: 'text', text: 'Hello '},
      {type: 'bold', text: 'world'},
      {type: 'text', text: ' and '},
      {type: 'italic', text: 'italic'},
      {type: 'text', text: ' with '},
      {type: 'link', label: 'Docs', href: 'https://example.com/docs'}
    ]);
  });

  it('ignores non-https links (javascript:, http:) as plain text to prevent XSS', () => {
    const tokens = parseInlineTokens('Click [bad](javascript:alert(1)) or [http](http://example.com)');
    expect(tokens).toEqual([{type: 'text', text: 'Click [bad](javascript:alert(1)) or [http](http://example.com)'}]);
  });

  it('parses paragraphs and bullet lists into blocks', () => {
    const blocks = parseFormattedText('Intro line\n\n- First **item**\n- Second *item*');
    expect(blocks).toEqual([
      {type: 'paragraph', lines: [[{type: 'text', text: 'Intro line'}]]},
      {
        type: 'list',
        items: [
          [
            {type: 'text', text: 'First '},
            {type: 'bold', text: 'item'}
          ],
          [
            {type: 'text', text: 'Second '},
            {type: 'italic', text: 'item'}
          ]
        ]
      }
    ]);
  });
});

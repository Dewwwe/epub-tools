import type { Rule, RuleResult, CleanContext } from '../types.js';

/**
 * Cleans up HTML markup quality issues:
 * - Joins soft line-wraps inside <p> tags (Word wraps at ~80 chars in source)
 * - Collapses multiple spaces inside paragraphs
 */
export const cleanMarkupRule: Rule = {
  id: 'clean-markup',
  name: 'Clean Markup',
  description: 'Joins wrapped lines inside paragraphs and collapses extra whitespace',

  appliesTo: (filename) => /\.(htm|html|xhtml)$/.test(filename),

  apply(_filename, content, _ctx): RuleResult {
    const changes: string[] = [];
    let result = content;

    // Join soft-wrapped lines inside <p>...</p> blocks.
    // A soft wrap is a newline between two text characters (not between tags).
    // Pattern: non-'>' char, then newline, then non-'<' char.
    const before = result;
    result = result.replace(/<p([^>]*)>([\s\S]*?)<\/p>/gi, (_match, attrs, inner) => {
      const joined = inner
        .replace(/([^>])\n([^<])/g, '$1 $2')  // join wrapped text lines
        .replace(/[ \t]{2,}/g, ' ');            // collapse multiple spaces
      return `<p${attrs}>${joined}</p>`;
    });

    if (result !== before) changes.push('Joined soft-wrapped lines in paragraphs');

    return { content: result, changes };
  },
};
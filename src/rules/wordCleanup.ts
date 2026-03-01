import type { Rule, RuleResult, CleanContext } from '../types.js';

/**
 * Removes Microsoft Word conversion artifacts from HTML files:
 * - The large inline <style> block with @font-face / panose-1 declarations
 * - Word generator <meta> tag
 * - Deprecated link/vlink/hspace attributes
 */
export const wordCleanupRule: Rule = {
  id: 'word-cleanup',
  name: 'Word Cleanup',
  description: 'Removes Microsoft Word artifacts from HTML files',

  appliesTo: (filename) => /\.(htm|html|xhtml)$/.test(filename),

  apply(_filename, content, _ctx): RuleResult {
    const changes: string[] = [];
    let result = content;

    // Remove the Word-generated inline <style> block.
    // Identified by the presence of 'panose-1' which is Word-only.
    const before1 = result;
    result = result.replace(/<style[^>]*>[\s\S]*?panose-1[\s\S]*?<\/style>\s*/gi, '');
    if (result !== before1) changes.push('Removed Word @font-face inline style block');

    // Remove Word generator meta tag
    const before2 = result;
    result = result.replace(/\s*<meta[^>]*Microsoft Word[^>]*\/?>\s*/gi, '\n');
    if (result !== before2) changes.push('Removed Microsoft Word generator meta tag');

    // Remove deprecated link/vlink attributes from <body>
    const before3 = result;
    result = result.replace(/(<body[^>]*?)\s+link="[^"]*"/gi, '$1');
    result = result.replace(/(<body[^>]*?)\s+vlink="[^"]*"/gi, '$1');
    if (result !== before3) changes.push('Removed deprecated link/vlink from <body>');

    // Remove deprecated hspace attribute from <img>
    const before4 = result;
    result = result.replace(/\s+hspace="[^"]*"/gi, '');
    if (result !== before4) changes.push('Removed deprecated hspace from <img>');

    return { content: result, changes };
  },
};
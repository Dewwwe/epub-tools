import type { Rule, RuleResult, CleanContext } from '../types.js';

/**
 * Fixes incorrect language declarations using the language detected from the OPF.
 *
 * Targets:
 * - xml:lang="UND" in NCX files
 * - xml:lang / lang on the root <html> element when it doesn't match the OPF language
 */
export const fixLangRule: Rule = {
  id: 'fix-lang',
  name: 'Fix Language',
  description: 'Corrects xml:lang attributes using the language declared in the OPF',

  appliesTo: (filename) => /\.(htm|html|xhtml|ncx)$/.test(filename),

  apply(_filename, content, ctx): RuleResult {
    const changes: string[] = [];
    let result = content;
    const lang = ctx.language;

    // Fix xml:lang="UND" (undetermined) — common Calibre artifact in NCX files
    const before1 = result;
    result = result.replace(/\bxml:lang="UND"/gi, `xml:lang="${lang}"`);
    if (result !== before1) changes.push(`Fixed xml:lang="UND" → "${lang}"`);

    // Fix wrong lang on the root <html> tag only (not inline spans)
    const before2 = result;
    result = result.replace(
      /(<html\b[^>]*?)\bxml:lang="(?!fr")[^"]*"([^>]*>)/gi,
      `$1xml:lang="${lang}"$2`,
    );
    result = result.replace(
      /(<html\b[^>]*?)\blang="(?!fr")[^"]*"([^>]*>)/gi,
      `$1lang="${lang}"$2`,
    );
    if (result !== before2) changes.push(`Fixed html lang → "${lang}"`);

    return { content: result, changes };
  },
};
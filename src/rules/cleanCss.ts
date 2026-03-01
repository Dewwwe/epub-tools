import type { Rule, RuleResult, CleanContext } from '../types.js';

/**
 * Cleans up Word/Calibre CSS artifacts in stylesheet.css:
 * - color: windowtext → color: inherit  (Windows-only value)
 * - mso-style-link property → removed   (Office-only)
 * - page: Section1 → removed            (Word-only)
 * - Unitless dimension values → add px  (invalid CSS)
 */
export const cleanCssRule: Rule = {
  id: 'clean-css',
  name: 'Clean CSS',
  description: 'Removes Word/Office-specific CSS properties and fixes invalid values',

  appliesTo: (filename) => filename.endsWith('.css'),

  apply(_filename, content, _ctx): RuleResult {
    const changes: string[] = [];
    let result = content;

    // color: windowtext → color: inherit
    const before1 = result;
    result = result.replace(/\bcolor:\s*windowtext\b/gi, 'color: inherit');
    if (result !== before1) changes.push('Replaced color: windowtext → color: inherit');

    // Remove mso-style-link declarations
    const before2 = result;
    result = result.replace(/\s*mso-style-link\s*:[^;]+;/gi, '');
    if (result !== before2) changes.push('Removed mso-style-link properties');

    // Remove Word page: Section rule
    const before3 = result;
    result = result.replace(/\s*page\s*:\s*[^;]+;/gi, '');
    if (result !== before3) changes.push('Removed Word page: declarations');

    // Fix unitless dimension values (height: 189 → height: 189px)
    const before4 = result;
    result = result.replace(
      /\b(height|width)\s*:\s*(\d+)\s*;/gi,
      (_, prop, val) => `${prop}: ${val}px;`,
    );
    if (result !== before4) changes.push('Added missing px units to dimension values');

    return { content: result, changes };
  },
};
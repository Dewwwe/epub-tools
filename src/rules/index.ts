import type { Rule } from '../types.js';
import { wordCleanupRule } from './wordCleanup.js';
import { fixLangRule } from './fixLang.js';
import { cleanCssRule } from './cleanCss.js';
import { cleanMarkupRule } from './cleanMarkup.js';

export type { Rule };

export const ALL_RULES: Rule[] = [
  wordCleanupRule,
  fixLangRule,
  cleanCssRule,
  cleanMarkupRule,
];
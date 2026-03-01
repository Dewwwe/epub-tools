export interface CleanContext {
  /** Language detected from the OPF dc:language tag (e.g. 'fr', 'en') */
  language: string;
}

export interface RuleResult {
  content: string;
  changes: string[];
}

export interface Rule {
  id: string;
  name: string;
  description: string;
  /** Return true if this rule should process the given file */
  appliesTo: (filename: string) => boolean;
  apply: (filename: string, content: string, ctx: CleanContext) => RuleResult;
}

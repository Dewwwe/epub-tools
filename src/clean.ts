import { copyFile } from 'fs/promises';
import { Epub } from './epub.js';
import { ALL_RULES } from './rules/index.js';
import type { CleanContext } from './types.js';

export interface CleanOptions {
  dryRun: boolean;
  backup: boolean;
}

/** Extract dc:language from content.opf, fallback to 'und' */
function detectLanguage(epub: Epub): string {
  const opf = epub.getFileNames().find((f) => f.endsWith('.opf'));
  if (!opf) return 'und';
  const match = epub.getText(opf).match(/<dc:language[^>]*>([^<]+)<\/dc:language>/i);
  return match?.[1]?.trim().toLowerCase() ?? 'und';
}

/** Files that should be removed from the epub entirely (not just cleaned) */
const FILES_TO_REMOVE = ['META-INF/calibre_bookmarks.txt'];

export async function cleanEpub(inputPath: string, options: CleanOptions): Promise<void> {
  console.log(`\nLoading: ${inputPath}`);
  const epub = await Epub.load(inputPath);

  const ctx: CleanContext = { language: detectLanguage(epub) };
  console.log(`Language detected: ${ctx.language}`);

  const fileChanges: { file: string; rule: string; changes: string[] }[] = [];

  // Remove unwanted files
  for (const name of FILES_TO_REMOVE) {
    if (epub.getFileNames().includes(name)) {
      if (!options.dryRun) epub.removeFile(name);
      fileChanges.push({ file: name, rule: 'Remove file', changes: ['Removed from epub'] });
    }
  }

  // Apply rules to each text file
  for (const filename of epub.getFileNames()) {
    let content: string;
    try {
      content = epub.getText(filename);
    } catch {
      continue; // binary file — skip
    }

    let current = content;

    for (const rule of ALL_RULES) {
      if (!rule.appliesTo(filename)) continue;
      const result = rule.apply(filename, current, ctx);
      if (result.changes.length > 0) {
        fileChanges.push({ file: filename, rule: rule.name, changes: result.changes });
        current = result.content;
      }
    }

    if (!options.dryRun && current !== content) {
      epub.setText(filename, current);
    }
  }

  // Report results
  if (fileChanges.length === 0) {
    console.log('\n✓ No issues found — epub is already clean.');
    return;
  }

  console.log('');
  for (const { file, rule, changes } of fileChanges) {
    console.log(`  ${file}  [${rule}]`);
    for (const c of changes) {
      console.log(`    • ${c}`);
    }
  }

  const totalChanges = fileChanges.reduce((n, f) => n + f.changes.length, 0);
  console.log(`\n${totalChanges} change(s) across ${fileChanges.length} file(s).`);

  if (options.dryRun) {
    console.log('\n⚠  Dry run — nothing was written.');
    return;
  }

  if (options.backup) {
    const backupPath = inputPath.replace(/\.epub$/, '') + '.epub.bak';
    await copyFile(inputPath, backupPath);
    console.log(`\nBackup saved: ${backupPath}`);
  }

  await epub.save(inputPath);
  console.log(`Saved: ${inputPath}`);
}

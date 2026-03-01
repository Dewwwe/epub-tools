import { resolve } from 'path';
import { cleanEpub } from './clean.js';

const [, , command, ...rest] = process.argv;

function printUsage() {
  console.log(`
epub-tools — CLI for epub cleanup

Commands:
  clean <file.epub> [options]   Clean a single epub file

Options:
  --dry-run   Show what would change without modifying anything
  --backup    Save a .epub.bak copy before overwriting

Examples:
  npx tsx src/index.ts clean book.epub --dry-run
  npx tsx src/index.ts clean book.epub --backup
`);
}

if (command === 'clean') {
  const epubArg = rest.find((a) => !a.startsWith('--'));
  if (!epubArg) {
    console.error('Error: no epub file specified.\n');
    printUsage();
    process.exit(1);
  }

  await cleanEpub(resolve(epubArg), {
    dryRun: rest.includes('--dry-run'),
    backup: rest.includes('--backup'),
  });
} else {
  printUsage();
  if (command) {
    console.error(`Unknown command: ${command}`);
    process.exit(1);
  }
}
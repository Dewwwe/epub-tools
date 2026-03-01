import JSZip from 'jszip';
import { readFile, writeFile } from 'fs/promises';

const TEXT_EXTENSIONS = new Set([
  '.htm', '.html', '.xhtml', '.css', '.xml',
  '.ncx', '.opf', '.txt', '.json', '.js',
]);

function isTextFile(name: string): boolean {
  const lower = name.toLowerCase();
  if (lower === 'mimetype') return true;
  const dot = lower.lastIndexOf('.');
  return dot !== -1 && TEXT_EXTENSIONS.has(lower.slice(dot));
}

interface Entry {
  text: string;
  binary: null;
}
interface BinaryEntry {
  text: null;
  binary: Buffer;
}
type EpubEntry = Entry | BinaryEntry;

export class Epub {
  private entries = new Map<string, EpubEntry>();

  private constructor() {}

  static async load(path: string): Promise<Epub> {
    const data = await readFile(path);
    const zip = await JSZip.loadAsync(data);
    const epub = new Epub();

    for (const [name, file] of Object.entries(zip.files)) {
      if (file.dir) continue;
      if (isTextFile(name)) {
        epub.entries.set(name, { text: await file.async('string'), binary: null });
      } else {
        epub.entries.set(name, { text: null, binary: await file.async('nodebuffer') });
      }
    }

    return epub;
  }

  getFileNames(): string[] {
    return Array.from(this.entries.keys());
  }

  getText(name: string): string {
    const entry = this.entries.get(name);
    if (!entry || entry.text === null) throw new Error(`Not a text file: ${name}`);
    return entry.text;
  }

  setText(name: string, content: string): void {
    const entry = this.entries.get(name);
    if (!entry) throw new Error(`File not found: ${name}`);
    this.entries.set(name, { text: content, binary: null });
  }

  /** Remove a file from the epub entirely */
  removeFile(name: string): void {
    this.entries.delete(name);
  }

  async save(path: string): Promise<void> {
    const zip = new JSZip();

    // mimetype must be first and stored uncompressed per the EPUB spec
    const mimetype = this.entries.get('mimetype');
    if (mimetype?.text !== null) {
      zip.file('mimetype', mimetype!.text!, { compression: 'STORE' });
    }

    for (const [name, entry] of this.entries) {
      if (name === 'mimetype') continue;
      if (entry.text !== null) {
        zip.file(name, entry.text);
      } else {
        zip.file(name, entry.binary!);
      }
    }

    const buffer = await zip.generateAsync({
      type: 'nodebuffer',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 },
    });

    await writeFile(path, buffer);
  }
}
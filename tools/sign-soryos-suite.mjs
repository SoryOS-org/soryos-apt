#!/usr/bin/env node
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

function option(name) {
  const i = process.argv.indexOf(name);
  if (i < 0 || !process.argv[i + 1]) throw new Error(`${name} is required`);
  return path.resolve(process.argv[i + 1]);
}

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = option('--source');
const output = option('--output');
const notesArg = process.argv.indexOf('--notes-dir');
const notesDir = notesArg >= 0
  ? path.resolve(process.argv[notesArg + 1] || '')
  : path.join(repoRoot, 'metadata/soryos-release-notes');
const suite = 'soryos-stable';
const files = [
  'main/binary-amd64/Packages',
  'main/binary-amd64/Packages.gz',
  'main/binary-amd64/Packages.xz',
  'main/binary-arm64/Packages',
  'main/binary-arm64/Packages.gz',
  'main/binary-arm64/Packages.xz',
];
for (const relative of files) {
  const from = path.join(source, relative);
  const to = path.join(output, relative);
  const bytes = fs.readFileSync(from);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.writeFileSync(to, bytes);
}

// Release notes from the upstream snapshot plus SoryOS's own stanzas, keyed by
// Package+Version so a SoryOS release replaces an upstream stanza of the same version.
function splitStanzas(text) {
  return text.replace(/\r\n/g, '\n').trim().split(/\n\n+/).filter(Boolean);
}
function stanzaKey(block) {
  const pkg = /^Package: (.+)$/m.exec(block)?.[1];
  const version = /^Version: (.+)$/m.exec(block)?.[1];
  if (!pkg || !version) throw new Error('release notes stanza needs Package and Version');
  return `${pkg}\0${version}`;
}
const notes = new Map();
const upstreamNotes = path.join(source, 'main/notes/ReleaseNotes');
if (fs.existsSync(upstreamNotes)) {
  for (const block of splitStanzas(fs.readFileSync(upstreamNotes, 'utf8'))) notes.set(stanzaKey(block), block);
}
if (fs.existsSync(notesDir)) {
  for (const entry of fs.readdirSync(notesDir).sort()) {
    if (entry.startsWith('.')) continue;
    const file = path.join(notesDir, entry);
    if (!fs.statSync(file).isFile()) continue;
    for (const block of splitStanzas(fs.readFileSync(file, 'utf8'))) notes.set(stanzaKey(block), block);
  }
}
if (notes.size) {
  const text = `${[...notes.values()].join('\n\n')}\n`;
  const notesOut = path.join(output, 'main/notes/ReleaseNotes');
  fs.mkdirSync(path.dirname(notesOut), { recursive: true });
  fs.writeFileSync(notesOut, text);
  const xz = spawnSync('xz', ['-9', '-c'], { input: text });
  if (xz.status !== 0) throw new Error(`xz failed for ReleaseNotes: ${xz.stderr}`);
  fs.writeFileSync(`${notesOut}.xz`, xz.stdout);
  files.push('main/notes/ReleaseNotes', 'main/notes/ReleaseNotes.xz');
  console.log(`Prepared release notes for ${notes.size} package version(s).`);
}

const hashes = [];
for (const relative of files) {
  const bytes = fs.readFileSync(path.join(output, relative));
  hashes.push(`${crypto.createHash('sha256').update(bytes).digest('hex')} ${String(bytes.length).padStart(16)} ${relative}`);
}
const release = [
  'Origin: SoryOS',
  'Label: SoryOS',
  `Suite: ${suite}`,
  `Codename: ${suite}`,
  `Date: ${new Date().toUTCString()}`,
  'Architectures: amd64 arm64',
  'Components: main',
  'Description: SoryOS signed APT archive; packages mirrored from verified LordOS indexes',
  'SHA256:',
  ...hashes,
  '',
].join('\n');
fs.mkdirSync(output, { recursive: true });
fs.writeFileSync(path.join(output, 'Release'), release);
console.log(`Prepared ${suite} Release with ${files.length} verified metadata files.`);

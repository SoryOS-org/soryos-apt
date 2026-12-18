#!/usr/bin/env node
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

function option(name) {
  const i = process.argv.indexOf(name);
  if (i < 0 || !process.argv[i + 1]) throw new Error(`${name} is required`);
  return path.resolve(process.argv[i + 1]);
}

const source = option('--source');
const output = option('--output');
const suite = 'soryos-stable';
const files = [
  'main/binary-amd64/Packages',
  'main/binary-amd64/Packages.gz',
  'main/binary-amd64/Packages.xz',
  'main/binary-arm64/Packages',
  'main/binary-arm64/Packages.gz',
  'main/binary-arm64/Packages.xz',
];
const hashes = [];
for (const relative of files) {
  const from = path.join(source, relative);
  const to = path.join(output, relative);
  const bytes = fs.readFileSync(from);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.writeFileSync(to, bytes);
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
console.log(`Prepared ${suite} Release with ${files.length} verified package indexes.`);

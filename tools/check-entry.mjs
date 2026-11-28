// Checks the hand-in the way the competition's gate does, before entering it:
// the screenshots, the limits on game/, the files the page refers to, two runs
// of main.ts writing the same bytes, and a dossier.json equal to one rebuilt
// from the output.   node tools/check-entry.mjs
import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { buildDossier } from '../vendor/makefun-game.ts';

const repository = resolve(import.meta.dirname, '..');
const failures = [];

function report(ok, text) {
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${text}`);
  if (!ok) failures.push(text);
}

// Width and height of a PNG or JPEG, read from its header.
function imageSize(bytes) {
  if (bytes.length > 24 && bytes[0] === 0x89 && bytes[1] === 0x50) {
    return { type: 'png', width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  }
  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    let at = 2;
    while (at + 9 < bytes.length) {
      if (bytes[at] !== 0xff) {
        at += 1;
        continue;
      }
      const marker = bytes[at + 1];
      const isFrame = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
      if (isFrame) return { type: 'jpeg', height: bytes.readUInt16BE(at + 5), width: bytes.readUInt16BE(at + 7) };
      at += 2 + bytes.readUInt16BE(at + 2);
    }
  }
  return null;
}

function walk(folder) {
  const found = [];
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    const path = join(folder, entry.name);
    found.push(path);
    if (entry.isDirectory()) found.push(...walk(path));
  }
  return found;
}

function checkScreenshots() {
  const folder = join(repository, 'screenshots');
  const names = readdirSync(folder).filter((name) => !name.startsWith('.')).sort();
  report(names.length >= 3 && names.length <= 4, `screenshots: ${names.length} images, the cover is ${names[0]}`);
  for (const name of names) {
    const bytes = readFileSync(join(folder, name));
    const size = imageSize(bytes);
    const named = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name);
    const fits = size && Math.max(size.width, size.height) <= 1280 && Math.min(size.width, size.height) >= 480;
    report(named && size && fits && bytes.length <= 256 * 1024, `  ${name}: ${size ? `${size.type} ${size.width}x${size.height}` : 'not a PNG or JPEG'}, ${Math.round(bytes.length / 1024)} KiB`);
  }
}

function checkGameFolder() {
  const game = join(repository, 'game');
  const entries = walk(game);
  const files = entries.filter((path) => lstatSync(path).isFile());
  const bytes = files.reduce((sum, path) => sum + lstatSync(path).size, 0);
  const links = entries.filter((path) => lstatSync(path).isSymbolicLink());
  const longest = Math.max(...entries.map((path) => Buffer.byteLength(relative(game, path).replaceAll('\\', '/'))));
  report(entries.length <= 993, `game/: ${entries.length} files and folders (at most 993)`);
  report(bytes <= 48 * 1024 * 1024, `game/: ${Math.round(bytes / 1024)} KiB in all (at most 48 MiB)`);
  report(links.length === 0, `game/: ${links.length} symbolic links`);
  report(longest <= 1000, `game/: longest path ${longest} bytes (at most 1000)`);
  const index = join(game, 'index.html');
  report(existsSync(index) && lstatSync(index).size <= 1024 * 1024, 'game/index.html exists and is at most 1 MiB');

  // Every file the page and its modules name must be inside game/ (or a data: URI).
  const html = readFileSync(index, 'utf8');
  const named = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => ({ from: index, ref: m[1] }));
  for (const path of files.filter((p) => p.endsWith('.js'))) {
    const code = readFileSync(path, 'utf8');
    for (const m of code.matchAll(/(?:from|import)\s*\(?\s*'([^']+)'/g)) named.push({ from: path, ref: m[1] });
    report(!/https?:\/\//.test(code), `  ${relative(game, path)} names no web address`);
  }
  const broken = named.filter(({ from, ref }) => {
    if (ref.startsWith('data:')) return false;
    const target = resolve(dirname(from), ref);
    return !target.startsWith(game) || !existsSync(target);
  });
  report(broken.length === 0, `references: ${named.length} found, ${broken.length} broken ${broken.map((b) => b.ref).join(' ')}`);
}

function runHandIn(folder) {
  const started = Date.now();
  execFileSync(process.execPath, ['main.ts'], { cwd: repository, env: { ...process.env, MAKEFUN_OUTPUT_DIR: folder }, stdio: 'pipe' });
  return Date.now() - started;
}

function snapshot(folder) {
  const files = new Map();
  for (const path of walk(folder)) {
    if (lstatSync(path).isFile()) files.set(relative(folder, path), readFileSync(path));
  }
  return files;
}

function checkHandIn() {
  const first = mkdtempSync(join(tmpdir(), 'ff-out-a-'));
  const second = mkdtempSync(join(tmpdir(), 'ff-out-b-'));
  try {
    const timeA = runHandIn(first);
    const timeB = runHandIn(second);
    report(Math.max(timeA, timeB) < 10000, `main.ts ran twice in ${timeA} ms and ${timeB} ms (limit 10 s)`);
    const a = snapshot(first);
    const b = snapshot(second);
    const same = a.size === b.size && [...a].every(([path, bytes]) => b.has(path) && b.get(path).equals(bytes));
    report(same, `both runs wrote the same ${a.size} files, byte for byte`);
    const total = [...a.values()].reduce((sum, bytes) => sum + bytes.length, 0);
    report(walk(first).length <= 1000 && total <= 64 * 1024 * 1024, `output: ${walk(first).length} entries, ${Math.round(total / 1024)} KiB`);
    const written = a.get('dossier.json');
    const rebuilt = Buffer.from(buildDossier(first, {
      text_max_bytes: 163_840,
      screenshots: { max: 4, max_bytes: 256 * 1024 },
      game_max_files: 993,
      game_max_bytes: 48 * 1024 * 1024,
      game_path_max_bytes: 1000,
    }));
    report(written && written.equals(rebuilt), `dossier.json matches one rebuilt from the output (${written ? written.length : 0} bytes)`);
    report(written && written.length <= 1.5 * 1024 * 1024, 'dossier.json is at most 1.5 MiB');
    const text = written ? JSON.parse(written.toString('utf8')).text : '';
    report(!text.includes('[Cut at'), 'the dossier holds every source file whole');
  } finally {
    rmSync(first, { recursive: true, force: true });
    rmSync(second, { recursive: true, force: true });
  }
}

checkScreenshots();
checkGameFolder();
checkHandIn();
console.log(failures.length ? `\n${failures.length} problem(s) found` : '\nready to hand in');
process.exitCode = failures.length ? 1 : 0;

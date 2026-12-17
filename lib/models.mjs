import fs from 'node:fs';
import path from 'node:path';
import { duneHome } from './config.mjs';
import { DuneError } from './sh.mjs';

// Which model each helper job runs on. One small file, ~/.dune/models.md, one line per group or job.
export const GROUPS = {
  writers: ['write', 'own', 'fix', 'ship', 'tickets'],
  reviewers: ['verify', 'hunt', 'attack', 'judge', 'explain'],
};
export const MODELS = ['opus', 'sonnet', 'haiku', 'fable', 'session'];
export const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'];
export const DEFAULTS = { writers: { model: 'sonnet' }, reviewers: { model: 'opus' } };

const HEADER = '# dune models. One line per group or job: "model" or "model @ effort". Delete a line to use dune\'s default.';
const JOBS = Object.values(GROUPS).flat();
const KEYS = [...Object.keys(GROUPS), ...JOBS];

export const modelsFile = () => path.join(duneHome(), 'models.md');

// "opus", "opus @ high" or "opus@high" -> { model, effort? }
export function parseValue(text, where = text) {
  const [model, effort, ...extra] = text.split('@').map((s) => s.trim());
  if (!MODELS.includes(model) || extra.length) throw new DuneError(`${where}: "${model}" is not a model (${MODELS.join(', ')})`);
  if (effort !== undefined && !EFFORTS.includes(effort)) throw new DuneError(`${where}: "${effort}" is not an effort (${EFFORTS.join(', ')})`);
  return effort ? { model, effort } : { model };
}

function checkKey(key, where) {
  if (!KEYS.includes(key)) throw new DuneError(`${where}: "${key}" is not a group or job (${KEYS.join(', ')})`);
}

export function parse(text) {
  const entries = {};
  text.split('\n').forEach((raw, i) => {
    const line = raw.trim();
    if (!line || line.startsWith('#')) return;
    const where = `${modelsFile()} line ${i + 1}`;
    const m = line.match(/^([\w-]+)\s*:\s*(.+)$/);
    if (!m) throw new DuneError(`${where}: expected "key: model" or "key: model @ effort"`);
    checkKey(m[1], where);
    entries[m[1]] = parseValue(m[2], where);
  });
  return entries;
}

export const fmt = ({ model, effort }) => (effort ? `${model} @ ${effort}` : model);

export function format(entries) {
  const keys = KEYS.filter((k) => entries[k]);
  return `${HEADER}\n${keys.map((k) => `${k}: ${fmt(entries[k])}`).join('\n')}\n`;
}

export function read() {
  const file = modelsFile();
  return fs.existsSync(file) ? parse(fs.readFileSync(file, 'utf8')) : {};
}

// What a job runs on: its own line, else its group's line, else dune's default.
export function resolve(job, entries = {}) {
  const group = Object.keys(GROUPS).find((g) => GROUPS[g].includes(job));
  if (!group) throw new DuneError(`"${job}" is not a job (${JOBS.join(', ')})`);
  if (entries[job]) return { ...entries[job], source: `${job} line` };
  if (entries[group]) return { ...entries[group], source: `${group} line` };
  return { ...DEFAULTS[group], source: 'default' };
}

// "key=value" pairs: set a line, or remove it with key=default.
export function set(pairs) {
  const entries = read();
  for (const pair of pairs) {
    const [key, ...rest] = pair.split('=');
    checkKey(key, pair);
    const value = rest.join('=').trim();
    if (!value) throw new DuneError(`${pair}: expected key=model, key=model@effort or key=default`);
    if (value === 'default') delete entries[key];
    else entries[key] = parseValue(value, pair);
  }
  const file = modelsFile();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, format(entries));
  return entries;
}

export function report({ copilot = false } = {}) {
  const entries = read();
  const rows = Object.keys(GROUPS).map((g) => [g, GROUPS[g].join(', '), resolve(GROUPS[g][0], entries)]);
  const lines = rows.map(([g, jobs, r]) => `${g.padEnd(10)} ${fmt(r).padEnd(14)} ${(entries[g] ? 'file' : 'default').padEnd(7)}  (${jobs})`);
  for (const job of JOBS.filter((j) => entries[j])) lines.push(`${job.padEnd(10)} ${fmt(entries[job]).padEnd(14)} file     (job override)`);
  lines.push('', `file: ${modelsFile()}${fs.existsSync(modelsFile()) ? '' : ' (not written yet)'}`);
  if (copilot) lines.push('Copilot: the helper runs on the session model, so these choices do not apply.');
  return lines.join('\n');
}

// The doctor line, plus a note when writers and reviewers share a model.
export function doctorLines() {
  const file = modelsFile();
  let entries;
  try {
    entries = read();
  } catch (e) {
    return [`NOTE models: ${e.message}`];
  }
  const w = resolve('write', entries);
  const r = resolve('verify', entries);
  const overrides = JOBS.filter((j) => entries[j]).map((j) => `${j} ${fmt(entries[j])}`);
  const out = [`OK   models: writers ${fmt(w)}, reviewers ${fmt(r)}${overrides.length ? `, ${overrides.join(', ')}` : ''} (${fs.existsSync(file) ? file : 'defaults'})`];
  if (w.model === r.model) out.push('NOTE models: writers and reviewers run on the same model, so checks run on the model that wrote the code. Run `dune models reviewers=<other>`.');
  return out;
}

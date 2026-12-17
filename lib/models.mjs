import fs from 'node:fs';
import path from 'node:path';
import { duneHome } from './config.mjs';
import { DuneError } from './sh.mjs';

// Which model each kind of helper runs on. One small file, ~/.dune/models.md, one line per role.
// Lines before any heading are for Claude Code; lines under "## copilot" are for GitHub Copilot.
export const ROLES = {
  writers: ['write', 'own', 'fix', 'ship', 'tickets'],
  reviewers: ['verify', 'hunt', 'attack', 'judge'],
  explainers: ['explain'],
};
export const MODELS = ['opus', 'sonnet', 'haiku', 'fable', 'session'];
export const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'];
export const DEFAULTS = { writers: { model: 'sonnet' }, reviewers: { model: 'opus' }, explainers: { model: 'opus' } };

const HEADER = '# dune models. One line per role: "model" or "model @ effort". Delete a line to use dune\'s default.';
const NAMES = Object.keys(ROLES);
const SECTIONS = ['claude', 'copilot'];

export const modelsFile = () => path.join(duneHome(), 'models.md');

// "opus", "opus @ high" or "opus@high" -> { model, effort? }. Copilot takes any model id without spaces.
export function parseValue(text, where = text, section = 'claude') {
  const [model, effort, ...extra] = text.split('@').map((s) => s.trim());
  if (extra.length) throw new DuneError(`${where}: expected "model" or "model @ effort"`);
  if (section === 'claude' ? !MODELS.includes(model) : !model || /\s/.test(model)) {
    throw new DuneError(`${where}: "${model}" is not a ${section === 'claude' ? `model (${MODELS.join(', ')})` : 'Copilot model id (copy it from the model picker) or session'}`);
  }
  if (effort !== undefined && !EFFORTS.includes(effort)) throw new DuneError(`${where}: "${effort}" is not an effort (${EFFORTS.join(', ')})`);
  return effort ? { model, effort } : { model };
}

function checkRole(role, where) {
  if (!NAMES.includes(role)) throw new DuneError(`${where}: "${role}" is not a role (${NAMES.join(', ')})`);
}

// -> { claude: { writers: { model } }, copilot: {} }
export function parse(text) {
  const entries = { claude: {}, copilot: {} };
  let section = 'claude';
  text.split('\n').forEach((raw, i) => {
    const line = raw.trim();
    const where = `${modelsFile()} line ${i + 1}`;
    if (!line || (line.startsWith('#') && !line.startsWith('##'))) return;
    if (line.startsWith('##')) {
      section = line.replace(/^#+\s*/, '').toLowerCase();
      if (!SECTIONS.includes(section)) throw new DuneError(`${where}: "${section}" is not a section (copilot)`);
      return;
    }
    const m = line.match(/^([\w-]+)\s*:\s*(.+)$/);
    if (!m) throw new DuneError(`${where}: expected "role: model" or "role: model @ effort"`);
    checkRole(m[1], where);
    entries[section][m[1]] = parseValue(m[2], where, section);
  });
  return entries;
}

export const fmt = ({ model, effort }) => (effort ? `${model} @ ${effort}` : model);

export function format(entries) {
  const lines = (s) => NAMES.filter((r) => entries[s][r]).map((r) => `${r}: ${fmt(entries[s][r])}`);
  const copilot = lines('copilot');
  return `${[HEADER, ...lines('claude'), ...(copilot.length ? ['', '## copilot', ...copilot] : [])].join('\n')}\n`;
}

export function read() {
  const file = modelsFile();
  return fs.existsSync(file) ? parse(fs.readFileSync(file, 'utf8')) : { claude: {}, copilot: {} };
}

export const roleOf = (job) => {
  const role = NAMES.find((r) => ROLES[r].includes(job));
  if (!role) throw new DuneError(`"${job}" is not a job (${Object.values(ROLES).flat().join(', ')})`);
  return role;
};

// What a Claude Code job runs on: its role's line, else dune's default.
export function resolve(job, entries = { claude: {} }) {
  const role = roleOf(job);
  return entries.claude[role] ? { ...entries.claude[role], source: `${role} line` } : { ...DEFAULTS[role], source: 'default' };
}

// "role=value" pairs: set a line, or remove it with role=default. Writes the file, keeping the other section.
export function set(pairs, { copilot = false } = {}) {
  const section = copilot ? 'copilot' : 'claude';
  const entries = read();
  for (const pair of pairs) {
    const [role, ...rest] = pair.split('=');
    checkRole(role, pair);
    const value = rest.join('=').trim();
    if (!value) throw new DuneError(`${pair}: expected role=model, role=model@effort or role=default`);
    if (value === 'default') delete entries[section][role];
    else entries[section][role] = parseValue(value, pair, section);
  }
  const file = modelsFile();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, format(entries));
  return entries;
}

export function report() {
  const entries = read();
  const row = (role, v, source) => `${role.padEnd(11)} ${v.padEnd(18)} ${source.padEnd(8)} (${ROLES[role].join(', ')})`;
  const out = ['Claude Code'];
  for (const r of NAMES) out.push(row(r, fmt(entries.claude[r] ?? DEFAULTS[r]), entries.claude[r] ? 'file' : 'default'));
  out.push('', 'Copilot (the session model where there is no line)');
  for (const r of NAMES) out.push(row(r, entries.copilot[r] ? fmt(entries.copilot[r]) : 'session', entries.copilot[r] ? 'file' : 'no line'));
  out.push('', `file: ${modelsFile()}${fs.existsSync(modelsFile()) ? '' : ' (not written yet)'}`);
  return out.join('\n');
}

// The Claude Code doctor lines, plus a note when writers and reviewers share a model.
export function doctorLines() {
  let entries;
  try {
    entries = read();
  } catch (e) {
    return [`NOTE models: ${e.message}`];
  }
  const [w, r, x] = ['write', 'verify', 'explain'].map((j) => resolve(j, entries));
  const out = [`OK   models: writers ${fmt(w)}, reviewers ${fmt(r)}, explainers ${fmt(x)} (${Object.keys(entries.claude).length ? modelsFile() : 'defaults'})`];
  if (w.model === r.model) out.push('NOTE models: writers and reviewers run on the same model, so checks run on the model that wrote the code. Run `dune models reviewers=<other>`.');
  return out;
}

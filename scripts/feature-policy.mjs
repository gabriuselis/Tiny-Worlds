import fs from 'node:fs';
import path from 'node:path';

export const FEATURE_ID = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const PLAN_SECTIONS = [
  'Core idea and player fantasy', 'Player loops', 'MVP progression and major unlocks',
  'Role of each MVP system', 'MVP boundary', 'Roadmap', 'Observable MVP completion criteria',
  'Open questions that do not block the MVP',
];
const SPEC_SECTIONS = [
  'Player or developer outcome', 'Business rules and scope', 'Implementation plan',
  'Risks and dependencies', 'Affected paths', 'Acceptance criteria', 'Documentation and evidence', 'Open questions',
];
const CHANGE_SECTIONS = [
  'Current behavior', 'Intended change', 'Impact and invariants', 'Implementation plan',
  'Affected paths', 'Acceptance criteria', 'Regression checks', 'Documentation and evidence', 'Open questions',
];

function section(value, heading) {
  const start = value.indexOf(`## ${heading}\n`);
  if (start < 0) return '';
  const body = value.slice(start + heading.length + 4);
  return body.split(/^## /m, 1)[0].trim();
}

function assertConcretePlan(value, sections, label, minimum) {
  for (const heading of sections) {
    if (!section(value, heading)) throw new Error(`${label} is missing content for: ${heading}`);
  }
  if (minimum === 'Draft') return;
  if (/\{\{|^\s*(?:Describe |List the )|^- \[[ x]\] (?:State what |State an )/im.test(value)) {
    throw new Error(`${label} still contains template instructions.`);
  }
  const steps = section(value, 'Implementation plan');
  if (!/^1\.\s+\S/m.test(steps) || !/^2\.\s+\S/m.test(steps)) {
    throw new Error(`${label} needs at least two concrete implementation steps.`);
  }
  const criteria = section(value, 'Acceptance criteria');
  if ((criteria.match(/^- \[[ x]\] \S/gm) ?? []).length < 2) {
    throw new Error(`${label} needs at least two observable acceptance criteria.`);
  }
  const paths = section(value, 'Affected paths').split('\n').filter((line) => line.startsWith('- '));
  if (!paths.length || paths.some((line) => {
    const entry = line.slice(2);
    return !/^- [A-Za-z0-9_.\/-]+(?:\/\*\*)?$/.test(line)
      || entry.startsWith('/') || entry.split('/').includes('..') || entry === '.';
  })) {
    throw new Error(`${label} needs explicit affected paths.`);
  }
  if (minimum === 'Accepted' && /^- \[ \]/m.test(criteria)) {
    throw new Error(`${label} has unchecked acceptance criteria.`);
  }
}

export function assertPlanText(value) {
  if (!/^Status: Agreed\s*$/m.test(value)) throw new Error('GAME_PLAN.md must contain Status: Agreed.');
  for (const heading of PLAN_SECTIONS) {
    const body = section(value, heading);
    if (body.length < 24 || /^\s*(?:TODO|placeholder|TBD)\s*$/i.test(body)) {
      throw new Error(`GAME_PLAN.md is missing agreed content for: ${heading}`);
    }
  }
  return value;
}

export function assertPlan(root) {
  const file = path.join(root, 'GAME_PLAN.md');
  if (!fs.existsSync(file)) throw new Error('GAME_PLAN.md is missing. Agree on the game plan before feature work.');
  return assertPlanText(fs.readFileSync(file, 'utf8'));
}

export function assertFeatureId(id) {
  if (!FEATURE_ID.test(id ?? '')) throw new Error('Feature ID must be lowercase words separated by hyphens.');
  return id;
}

export function featurePath(root, id) {
  return path.join(root, 'docs', 'features', `${assertFeatureId(id)}.md`);
}

export function assertFeatureText(value, id, minimum = 'Agreed') {
  if (!value || !value.includes(`# Feature:`)) throw new Error(`Feature file missing or empty: ${id}`);
  if (!new RegExp(`^Feature ID: ${id}\\s*$`, 'm').test(value)) throw new Error(`Feature ID does not match ${id}.`);
  if (!/^Origin: (New|Existing baseline)\s*$/m.test(value)) throw new Error(`Feature ${id} needs Origin: New or Origin: Existing baseline.`);
  const status = value.match(/^Status: (Draft|Agreed)\s*$/m)?.[1];
  if (!status) throw new Error(`Feature ${id} needs Status: Draft or Status: Agreed.`);
  if (minimum !== 'Draft' && status !== 'Agreed') throw new Error(`Feature ${id} needs developer-reviewed Status: Agreed before code changes.`);
  if (!/^Developer acceptance: (Pending|Accepted)\s*$/m.test(value)) {
    throw new Error(`Feature ${id} needs a Developer acceptance field.`);
  }
  if (minimum === 'Accepted' && !/^Developer acceptance: Accepted\s*$/m.test(value)) {
    throw new Error(`Feature ${id} needs explicit developer acceptance before push.`);
  }
  assertConcretePlan(value, SPEC_SECTIONS, `Feature ${id}`, minimum);
  return value;
}

export function changePath(root, id) {
  return path.join(root, 'docs', 'changes', `${assertFeatureId(id)}.md`);
}

export function assertChangeText(value, featureId, changeId, minimum = 'Agreed') {
  if (!value || !value.includes('# Change:')) throw new Error(`Change file missing or empty: ${changeId}`);
  if (!new RegExp(`^Change ID: ${changeId}\\s*$`, 'm').test(value)) throw new Error(`Change ID does not match ${changeId}.`);
  if (!new RegExp(`^Feature ID: ${featureId}\\s*$`, 'm').test(value)) throw new Error(`Change ${changeId} does not target ${featureId}.`);
  const status = value.match(/^Status: (Draft|Agreed)\s*$/m)?.[1];
  if (!status) throw new Error(`Change ${changeId} needs Status: Draft or Status: Agreed.`);
  if (minimum !== 'Draft' && status !== 'Agreed') throw new Error(`Change ${changeId} needs developer-reviewed Status: Agreed before code changes.`);
  if (!/^Developer acceptance: (Pending|Accepted)\s*$/m.test(value)) throw new Error(`Change ${changeId} needs a Developer acceptance field.`);
  if (minimum === 'Accepted' && !/^Developer acceptance: Accepted\s*$/m.test(value)) {
    throw new Error(`Change ${changeId} needs explicit developer acceptance before push.`);
  }
  assertConcretePlan(value, CHANGE_SECTIONS, `Change ${changeId}`, minimum);
  return value;
}

export function assertChange(root, featureId, changeId, minimum = 'Agreed') {
  const file = changePath(root, changeId);
  return assertChangeText(fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '', featureId, changeId, minimum);
}

export function assertFeature(root, id, minimum = 'Agreed') {
  const file = featurePath(root, id);
  const value = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  return assertFeatureText(value, id, minimum);
}

export function activeWork(root) {
  const file = path.join(root, '.tiny-worlds-feature');
  if (!fs.existsSync(file)) throw new Error('No active plan. Create or activate a feature or change plan first.');
  const parts = fs.readFileSync(file, 'utf8').trim().split(':');
  if (parts.length === 1) return { kind: 'new', featureId: assertFeatureId(parts[0]) }; // old local marker
  if (parts.length === 2 && parts[0] === 'new') return { kind: 'new', featureId: assertFeatureId(parts[1]) };
  if (parts.length === 2 && parts[0] === 'baseline') return { kind: 'baseline', featureId: assertFeatureId(parts[1]) };
  if (parts.length === 3 && parts[0] === 'change') {
    return { kind: 'change', featureId: assertFeatureId(parts[1]), changeId: assertFeatureId(parts[2]) };
  }
  throw new Error('Invalid active plan marker. Reactivate the feature or change.');
}

export function assertWork(root, work, minimum = 'Agreed') {
  if (work.kind === 'baseline') throw new Error(`An existing-feature baseline cannot authorize code work. Create a change plan for ${work.featureId}.`);
  const feature = assertFeature(root, work.featureId, work.kind === 'change' ? 'Agreed' : minimum);
  if (work.kind === 'new' && !/^Origin: New\s*$/m.test(feature)) {
    throw new Error(`Feature ${work.featureId} is an existing baseline. Create a change plan.`);
  }
  const activePlan = work.kind === 'change'
    ? assertChange(root, work.featureId, work.changeId, minimum)
    : feature;
  if (minimum === 'Agreed' && /^Developer acceptance: Accepted\s*$/m.test(activePlan)) {
    throw new Error(`Work is already accepted. Start a new change plan for ${work.featureId}.`);
  }
  return work;
}

export function assertPlannedPaths(files, work, planText) {
  const allowed = section(planText, 'Affected paths').split('\n')
    .filter((line) => line.startsWith('- ')).map((line) => line.slice(2));
  const planningFiles = new Set(['GAME_PLAN.md', `docs/features/${work.featureId}.md`]);
  if (work.kind === 'change') planningFiles.add(`docs/changes/${work.changeId}.md`);
  for (const file of files) {
    const normalized = file.replaceAll('\\', '/');
    if (planningFiles.has(normalized)) continue;
    if (!allowed.some((entry) => entry.endsWith('/**')
      ? normalized.startsWith(entry.slice(0, -2))
      : normalized === entry)) {
      throw new Error(`Path ${normalized} is outside the agreed ${work.kind} plan.`);
    }
  }
}

export function isReadOnlyCommand(command) {
  const value = (command ?? '').trim();
  if (!value || /[\n\r;|&><`$\\]/.test(value) || /--(?:pre|output|exec)(?:=|\s|$)/.test(value)) return false;
  return /^(pwd|ls|rg|cat|head|tail|wc)(\s|$)/.test(value)
    || /^sed\s+-n(\s|$)/.test(value)
    || /^git\s+(status|diff|log|show)(\s|$)/.test(value)
    || /^git\s+branch\s+--show-current$/.test(value)
    || /^npm\s+run\s+feature:check$/.test(value);
}

export function isBootstrapCommand(command) {
  return /^npm\s+run\s+feature:(new|activate|baseline|resume-baseline|change|resume-change)\s+--\s+[a-z][a-z0-9]*(?:-[a-z0-9]+)*(?:\s+[a-z][a-z0-9]*(?:-[a-z0-9]+)*)?$/.test((command ?? '').trim());
}

// Splits one plain command into words. Returns null for anything the shell could chain,
// redirect or expand.
function commandWords(command) {
  const words = [];
  let word = null;
  let quote = '';
  for (const char of command.trim()) {
    if (quote) {
      if (char === quote) quote = '';
      else if (quote === '"' && /[$`\\]/.test(char)) return null;
      else word += char;
    } else if (char === '"' || char === "'") {
      quote = char;
      word ??= '';
    } else if (char === ' ' || char === '\t') {
      if (word !== null) words.push(word);
      word = null;
    } else if (/[\n\r;|&<>()`$\\{}]/.test(char)) {
      return null;
    } else {
      word = (word ?? '') + char;
    }
  }
  if (quote) return null;
  if (word !== null) words.push(word);
  return words;
}

function skipsCommitHooks(options) {
  for (let i = 0; i < options.length; i++) {
    const option = options[i];
    if (option === '--') return false;
    if (option.startsWith('--')) {
      // Git accepts abbreviated long options, so match the prefix of --no-verify.
      if (option.startsWith('--no-v')) return true;
      if (option === '--message' || option === '--file') i++;
    } else if (option.startsWith('-')) {
      for (let j = 1; j < option.length; j++) {
        if (option[j] === 'n') return true;
        if ('mFCct'.includes(option[j])) {
          if (j === option.length - 1) i++;
          break;
        }
      }
    }
  }
  return false;
}

export function isShipStepCommand(command) {
  const words = commandWords(command ?? '');
  if (!words) return false;
  if (words.join(' ') === 'npm run feature:ship') return true;
  if (words[0] !== 'git') return false;
  return words[1] === 'add' || (words[1] === 'commit' && !skipsCommitHooks(words.slice(2)));
}

function isAccepted(root, work) {
  const file = work.kind === 'change' ? changePath(root, work.changeId) : featurePath(root, work.featureId);
  return fs.existsSync(file) && /^Developer acceptance: Accepted\s*$/m.test(fs.readFileSync(file, 'utf8'));
}

function pathsInEdit(input) {
  if (typeof input.file_path === 'string') return [input.file_path];
  if (typeof input.filePath === 'string') return [input.filePath];
  const patch = input.command ?? input.patch ?? input.input ?? '';
  if (typeof patch !== 'string') return [];
  return [...patch.matchAll(/^\*\*\* (?:Add|Update|Delete|Move to) File: (.+)$/gm)].map((match) => match[1]);
}

function isPlanningEdit(root, input) {
  const paths = pathsInEdit(input);
  if (!paths.length) return false;
  const relatives = paths.map((file) => path.relative(root, path.resolve(root, file)).replaceAll('\\', '/'));
  if (relatives.every((file) => file === 'GAME_PLAN.md')) return true;
  assertPlan(root);
  const work = activeWork(root);
  if (isAccepted(root, work)) {
    throw new Error('Accepted work is closed. Start a new change plan before editing it.');
  }
  const allowed = new Set(['GAME_PLAN.md', `docs/features/${work.featureId}.md`]);
  if (work.kind === 'change') allowed.add(`docs/changes/${work.changeId}.md`);
  if (work.kind === 'change' && relatives.includes(`docs/features/${work.featureId}.md`)) {
    assertChange(root, work.featureId, work.changeId, 'Agreed');
  }
  return relatives.every((file) => allowed.has(file));
}

export function assertToolAllowed(root, input) {
  const tool = String(input.tool_name ?? input.tool ?? '');
  const args = input.tool_input ?? input.args ?? {};
  const isShell = /^(Bash|bash|PowerShell|exec_command|shell)$/.test(tool);
  const isEdit = /^(apply_patch|Edit|Write|MultiEdit|NotebookEdit|edit|write|patch|write_file|edit_file)$/.test(tool);
  const isRead = /^(Read|Grep|Glob|WebSearch|WebFetch|AskUserQuestion|read|grep|glob|webfetch|question|request_user_input|request_user_input_async|view_image|exec|functions\.exec)$/.test(tool);
  if (isRead) return;

  if (isShell) {
    const command = String(args.command ?? args.cmd ?? '');
    if (isReadOnlyCommand(command)) return;
    assertPlan(root);
    if (isBootstrapCommand(command)) return;
    const work = activeWork(root);
    if (isAccepted(root, work)) {
      if (!isShipStepCommand(command)) {
        throw new Error('Accepted work only allows git add, git commit or npm run feature:ship, each run on its own.');
      }
      assertWork(root, work, 'Accepted');
      return;
    }
    // Before acceptance, anything that tries to ship fails on the missing acceptance.
    const ships = /(^|\s)(git(\s+(-[cC]\s+\S+|--?[^\s;|&]+))*\s+push|feature:ship)(\s|$)/.test(command);
    assertWork(root, work, ships ? 'Accepted' : 'Agreed');
    return;
  }

  if (isPlanningEdit(root, args)) return;
  assertPlan(root);
  const work = assertWork(root, activeWork(root), 'Agreed');
  if (isEdit) {
    const paths = pathsInEdit(args);
    if (!paths.length) throw new Error('Could not determine edited paths; use a supported edit tool.');
    const relatives = paths.map((file) => path.relative(root, path.resolve(root, file)).replaceAll('\\', '/'));
    const plan = work.kind === 'new' ? featurePath(root, work.featureId) : changePath(root, work.changeId);
    assertPlannedPaths(relatives, work, fs.readFileSync(plan, 'utf8'));
  }
}

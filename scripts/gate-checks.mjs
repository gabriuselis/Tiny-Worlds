import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  activeWork, assertChange, assertChangeText, assertFeature, assertFeatureText,
  assertPlan, assertPlannedPaths, assertToolAllowed,
} from './feature-policy.mjs';

const sections = [
  'Core idea and player fantasy', 'Player loops', 'MVP progression and major unlocks',
  'Role of each MVP system', 'MVP boundary', 'Roadmap', 'Observable MVP completion criteria',
  'Open questions that do not block the MVP',
];
const spec = (status = 'Agreed', acceptance = 'Pending') => `# Feature: Sample

Feature ID: sample-feature
Origin: New
Status: ${status}
Developer acceptance: ${acceptance}

## Player or developer outcome
The player sees a useful result.
## Business rules and scope
One defined behavior.
## Implementation plan
1. Add the behavior in src/new.ts.
2. Verify integration and document it.
## Risks and dependencies
None.
## Affected paths
- src/new.ts
## Acceptance criteria
- [ ] The result can be observed.
- [ ] The existing loop still works.
## Documentation and evidence
Run the relevant checks.
## Open questions
None.
`;
const change = (status = 'Agreed', acceptance = 'Pending') => `# Change: Adjust sample

Change ID: adjust-sample
Feature ID: sample-feature
Status: ${status}
Developer acceptance: ${acceptance}

## Current behavior
The existing loop works.
## Intended change
Adjust one visible behavior.
## Impact and invariants
The existing save behavior must remain intact.
## Implementation plan
1. Change src/adjust.ts.
2. Verify the old and new behavior.
## Affected paths
- src/adjust.ts
## Acceptance criteria
- [ ] The new behavior is visible.
- [ ] The old save still loads.
## Regression checks
Test the old save and the new behavior.
## Documentation and evidence
Update the feature file and record the checks.
## Open questions
None.
`;

function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'tiny-worlds-gate-'));
  fs.mkdirSync(path.join(root, 'docs', 'features'), { recursive: true });
  fs.mkdirSync(path.join(root, 'docs', 'changes'), { recursive: true });
  fs.writeFileSync(path.join(root, 'GAME_PLAN.md'), `# Game\n\nStatus: Agreed\n${sections.map((s) => `\n## ${s}\nA concrete agreed description of the game and the player outcome.\n`).join('')}`);
  fs.writeFileSync(path.join(root, 'docs', 'features', 'sample-feature.md'), spec());
  fs.writeFileSync(path.join(root, '.tiny-worlds-feature'), 'new:sample-feature\n');
  return root;
}

test('game plan must exist and have agreed contents', (t) => {
  const root = fixture();
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  assert.doesNotThrow(() => assertPlan(root));
  fs.writeFileSync(path.join(root, 'GAME_PLAN.md'), 'Status: Agreed\n');
  assert.throws(() => assertPlan(root), /missing/);
  fs.rmSync(path.join(root, 'GAME_PLAN.md'));
  assert.throws(() => assertPlan(root), /missing/);
  assert.throws(() => assertToolAllowed(root, { tool_name: 'Bash', tool_input: { command: 'touch src/new.ts' } }), /GAME_PLAN/);
});

test('draft and missing feature files block implementation but allow spec edits', (t) => {
  const root = fixture();
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = path.join(root, 'docs', 'features', 'sample-feature.md');
  const edit = { tool_name: 'Write', tool_input: { file_path: path.join(root, 'src', 'new.ts') } };
  fs.writeFileSync(file, spec('Draft'));
  assert.doesNotThrow(() => assertFeature(root, 'sample-feature', 'Draft'));
  assert.throws(() => assertToolAllowed(root, edit), /Status: Agreed/);
  assert.doesNotThrow(() => assertToolAllowed(root, { tool_name: 'Write', tool_input: { file_path: file } }));
  fs.rmSync(file);
  assert.throws(() => assertToolAllowed(root, edit), /Feature file missing/);
});

test('agreed feature permits code; acceptance is required for push', (t) => {
  const root = fixture();
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  assert.deepEqual(activeWork(root), { kind: 'new', featureId: 'sample-feature' });
  assert.doesNotThrow(() => assertFeature(root, 'sample-feature'));
  assert.doesNotThrow(() => assertToolAllowed(root, { tool_name: 'apply_patch', tool_input: { command: '*** Begin Patch\n*** Add File: src/new.ts\n+content\n*** End Patch' } }));
  assert.throws(() => assertToolAllowed(root, { tool_name: 'Write', tool_input: { file_path: path.join(root, 'src', 'other.ts') } }), /outside the agreed/);
  assert.throws(() => assertFeatureText(spec('Agreed', 'Pending'), 'sample-feature', 'Accepted'), /acceptance/);
  assert.throws(() => assertFeatureText(spec('Draft', 'Accepted'), 'sample-feature', 'Accepted'), /Status: Agreed/);
  assert.throws(() => assertFeatureText(spec('Agreed', 'Accepted'), 'sample-feature', 'Accepted'), /unchecked acceptance/);
  assert.doesNotThrow(() => assertFeatureText(spec('Agreed', 'Accepted').replaceAll('- [ ]', '- [x]'), 'sample-feature', 'Accepted'));
  assert.throws(() => assertPlannedPaths(['src/other.ts'], activeWork(root), spec()), /outside the agreed/);
  fs.writeFileSync(path.join(root, 'docs', 'features', 'sample-feature.md'), spec('Agreed', 'Accepted').replaceAll('- [ ]', '- [x]'));
  assert.throws(() => assertToolAllowed(root, { tool_name: 'Write', tool_input: { file_path: path.join(root, 'src', 'new.ts') } }), /Accepted work is closed/);
});

test('existing feature changes require an agreed change plan and regression criteria', (t) => {
  const root = fixture();
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = path.join(root, 'docs', 'changes', 'adjust-sample.md');
  fs.writeFileSync(file, change('Draft'));
  fs.writeFileSync(path.join(root, '.tiny-worlds-feature'), 'change:sample-feature:adjust-sample\n');
  const edit = { tool_name: 'Write', tool_input: { file_path: path.join(root, 'src', 'adjust.ts') } };
  const featureEdit = { tool_name: 'Write', tool_input: { file_path: path.join(root, 'docs', 'features', 'sample-feature.md') } };
  assert.doesNotThrow(() => assertChange(root, 'sample-feature', 'adjust-sample', 'Draft'));
  assert.throws(() => assertToolAllowed(root, edit), /Status: Agreed/);
  assert.throws(() => assertToolAllowed(root, featureEdit), /Status: Agreed/);
  fs.writeFileSync(file, change());
  assert.doesNotThrow(() => assertToolAllowed(root, edit));
  assert.doesNotThrow(() => assertToolAllowed(root, featureEdit));
  assert.throws(() => assertToolAllowed(root, { tool_name: 'Write', tool_input: { file_path: path.join(root, 'src', 'new.ts') } }), /outside the agreed/);
  assert.throws(() => assertChangeText(change('Agreed', 'Accepted'), 'sample-feature', 'adjust-sample', 'Accepted'), /unchecked acceptance/);
  fs.writeFileSync(file, change('Agreed', 'Accepted').replaceAll('- [ ]', '- [x]'));
  assert.throws(() => assertToolAllowed(root, edit), /Accepted work is closed/);
});

function changeFixture(t, text) {
  const root = fixture();
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.writeFileSync(path.join(root, 'docs', 'changes', 'adjust-sample.md'), text);
  fs.writeFileSync(path.join(root, '.tiny-worlds-feature'), 'change:sample-feature:adjust-sample\n');
  return (command) => assertToolAllowed(root, { tool_name: 'Bash', tool_input: { command } });
}

test('before acceptance the agent can work and commit but cannot push', (t) => {
  const run = changeFixture(t, change());
  for (const command of ['npm test', 'git add -A', 'git commit -m "feat: adjust"']) {
    assert.doesNotThrow(() => run(command), command);
  }
  for (const command of ['git push', 'git push origin main', 'git -C . push', 'npm run feature:ship']) {
    assert.throws(() => run(command), /acceptance/, command);
  }
});

test('after acceptance only single staging, commit and ship commands run', (t) => {
  const run = changeFixture(t, change('Agreed', 'Accepted').replaceAll('- [ ]', '- [x]'));
  for (const command of [
    'git add -A',
    'git add src/adjust.ts docs/changes/adjust-sample.md',
    'git commit -m "feat: adjust" -m "Co-Authored-By: Agent <agent@example.com>"',
    "git commit -m 'feat: adjust\n\nA body; with (punctuation) & more'",
    'git commit -m "- note about -n and --no-verify"',
    'git commit -m -n',
    'npm run feature:ship',
  ]) {
    assert.doesNotThrow(() => run(command), command);
  }
  for (const command of [
    'git push',
    'git push origin main',
    'git push --no-verify origin main',
    'git commit --no-verify -m x',
    'git commit --no-veri -m x',
    'git commit -n -m x',
    'git commit -anm x',
    'git commit -m x -n',
    'git -c core.hooksPath=/dev/null commit -m x',
    'git add -A && git commit -m x',
    'git commit -m x && npm run feature:ship',
    'git commit -m x; rm -rf src',
    'git commit -m x\nrm -rf src',
    'git commit -m "$(rm -rf src)"',
    'git commit -m "`rm -rf src`"',
    'git commit --no-verif{y,y} -m x',
    'git commit -m "unclosed',
    'git add -A | tee log',
    'git commit -m x > log',
    'rm -rf src && npm run feature:ship',
    'npm run feature:ship --ignore-scripts',
    'echo git push',
    'touch src/adjust.ts',
    'git reset --hard',
    'npm test',
  ]) {
    assert.throws(() => run(command), /Accepted work only allows/, command);
  }
});

test('accepted work with unchecked criteria cannot be committed', (t) => {
  const run = changeFixture(t, change('Agreed', 'Accepted'));
  assert.throws(() => run('git commit -m x'), /unchecked acceptance/);
});

test('an existing-feature baseline cannot authorize implementation', (t) => {
  const root = fixture();
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.writeFileSync(path.join(root, 'docs', 'features', 'sample-feature.md'), spec().replace('Origin: New', 'Origin: Existing baseline'));
  fs.writeFileSync(path.join(root, '.tiny-worlds-feature'), 'baseline:sample-feature\n');
  const edit = { tool_name: 'Write', tool_input: { file_path: path.join(root, 'src', 'new.ts') } };
  assert.throws(() => assertToolAllowed(root, edit), /baseline cannot authorize code work/);
  assert.doesNotThrow(() => assertToolAllowed(root, { tool_name: 'Write', tool_input: { file_path: path.join(root, 'docs', 'features', 'sample-feature.md') } }));
  fs.writeFileSync(path.join(root, '.tiny-worlds-feature'), 'new:sample-feature\n');
  assert.throws(() => assertToolAllowed(root, edit), /existing baseline/);
});

test('feature plans require concrete slices and acceptance criteria', (t) => {
  const root = fixture();
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = path.join(root, 'docs', 'features', 'sample-feature.md');
  fs.writeFileSync(file, spec().replace('2. Verify integration and document it.', 'No second step.'));
  assert.throws(() => assertFeature(root, 'sample-feature'), /two concrete implementation steps/);
  fs.writeFileSync(file, spec().replace('- [ ] The existing loop still works.', 'No second criterion.'));
  assert.throws(() => assertFeature(root, 'sample-feature'), /two observable acceptance criteria/);
});

test('read-only work and feature bootstrap remain possible before activation', (t) => {
  const root = fixture();
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.rmSync(path.join(root, '.tiny-worlds-feature'));
  assert.doesNotThrow(() => assertToolAllowed(root, { tool_name: 'Bash', tool_input: { command: 'rg --files' } }));
  assert.doesNotThrow(() => assertToolAllowed(root, { tool_name: 'Bash', tool_input: { command: 'npm run feature:new -- another-feature' } }));
  assert.doesNotThrow(() => assertToolAllowed(root, { tool_name: 'Bash', tool_input: { command: 'npm run feature:change -- sample-feature adjust-sample' } }));
  assert.throws(() => assertToolAllowed(root, { tool_name: 'Bash', tool_input: { command: 'rg --files > output.txt' } }), /No active plan/);
  assert.throws(() => assertToolAllowed(root, { tool_name: 'Write', tool_input: { file_path: path.join(root, 'src', 'new.ts') } }), /No active plan/);
  assert.throws(() => assertToolAllowed(root, { tool_name: 'mcp__unknown__write_file', tool_input: {} }), /No active plan/);
});

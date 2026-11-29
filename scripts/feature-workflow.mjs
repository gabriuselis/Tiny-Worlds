#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  activeWork, assertChange, assertChangeText, assertFeature, assertFeatureId, assertFeatureText,
  assertPlan, assertPlanText, assertPlannedPaths, assertToolAllowed, assertWork, changePath, featurePath,
} from './feature-policy.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const marker = path.join(root, '.tiny-worlds-feature');
const [action, argument, detail] = process.argv.slice(2);

function run(command, args, quiet = false) {
  const result = spawnSync(command, args, { cwd: root, encoding: 'utf8', stdio: quiet ? 'pipe' : 'inherit' });
  if (result.status !== 0) throw new Error(quiet ? (result.stderr?.trim() || `${command} failed`) : `${command} ${args.join(' ')} failed`);
  return quiet ? result.stdout.trim() : '';
}

function committedWork(work) {
  if (work.kind === 'baseline') throw new Error('A baseline cannot be shipped as feature work. Create an agreed change plan.');
  const feature = `docs/features/${work.featureId}.md`;
  const featureText = assertFeatureText(run('git', ['show', `HEAD:${feature}`], true), work.featureId, work.kind === 'new' ? 'Accepted' : 'Agreed');
  if (work.kind === 'new' && !/^Origin: New\s*$/m.test(featureText)) throw new Error(`Feature ${work.featureId} is an existing baseline. Use a change plan.`);
  if (work.kind === 'change') {
    const change = `docs/changes/${work.changeId}.md`;
    return assertChangeText(run('git', ['show', `HEAD:${change}`], true), work.featureId, work.changeId, 'Accepted');
  }
  return featureText;
}

function indexedWork(work) {
  const feature = `docs/features/${work.featureId}.md`;
  const featureText = assertFeatureText(run('git', ['show', `:${feature}`], true), work.featureId, 'Agreed');
  if (work.kind === 'new' && !/^Origin: New\s*$/m.test(featureText)) throw new Error(`Feature ${work.featureId} is an existing baseline. Use a change plan.`);
  if (work.kind === 'baseline' && !/^Origin: Existing baseline\s*$/m.test(featureText)) {
    throw new Error(`Feature ${work.featureId} is not an existing baseline.`);
  }
  if (work.kind === 'change') {
    const change = `docs/changes/${work.changeId}.md`;
    return assertChangeText(run('git', ['show', `:${change}`], true), work.featureId, work.changeId, 'Agreed');
  }
  return featureText;
}

function assertMainAndClean() {
  if (run('git', ['branch', '--show-current'], true) !== 'main') throw new Error('Shipping is only allowed from main.');
  if (run('git', ['status', '--porcelain'], true)) throw new Error('Commit all feature work and documentation before shipping.');
}

function checkPush(changedPaths) {
  assertPlan(root);
  assertPlanText(run('git', ['show', 'HEAD:GAME_PLAN.md'], true));
  assertMainAndClean();
  const work = activeWork(root);
  assertPlannedPaths(changedPaths, work, committedWork(work));
  run('npm', ['run', 'lint']);
  run('npm', ['test', '--', '--run']);
  run('npm', ['run', 'test:gate']);
  run('npm', ['run', 'build']);
}

try {
  switch (action) {
    case 'new': {
      assertPlan(root);
      const id = assertFeatureId(argument);
      const file = featurePath(root, id);
      if (fs.existsSync(file)) throw new Error(`Feature file already exists: ${file}`);
      const template = fs.readFileSync(path.join(root, 'docs', 'features', 'TEMPLATE.md'), 'utf8');
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, template.replaceAll('{{ID}}', id).replaceAll('{{TITLE}}', id.replaceAll('-', ' ')).replaceAll('{{ORIGIN}}', 'New'));
      fs.writeFileSync(marker, `new:${id}\n`);
      console.log(`Created ${path.relative(root, file)} and activated ${id}.`);
      break;
    }
    case 'activate': {
      assertPlan(root);
      const id = assertFeatureId(argument);
      const value = assertFeature(root, id, 'Draft');
      if (!/^Origin: New\s*$/m.test(value)) throw new Error(`Feature ${id} is an existing baseline. Use feature:resume-baseline or feature:change.`);
      if (/^Developer acceptance: Accepted\s*$/m.test(value)) {
        throw new Error(`Feature ${id} is already accepted. Use feature:change for further work.`);
      }
      fs.writeFileSync(marker, `new:${id}\n`);
      console.log(`Active feature: ${id}`);
      break;
    }
    case 'baseline': {
      assertPlan(root);
      const id = assertFeatureId(argument);
      const file = featurePath(root, id);
      if (fs.existsSync(file)) throw new Error(`Feature file already exists: ${file}`);
      const template = fs.readFileSync(path.join(root, 'docs', 'features', 'BASELINE_TEMPLATE.md'), 'utf8');
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, template.replaceAll('{{ID}}', id).replaceAll('{{TITLE}}', id.replaceAll('-', ' ')));
      fs.writeFileSync(marker, `baseline:${id}\n`);
      console.log(`Created existing-feature baseline ${path.relative(root, file)}. Code work requires a change plan.`);
      break;
    }
    case 'resume-baseline': {
      assertPlan(root);
      const id = assertFeatureId(argument);
      const value = assertFeature(root, id, 'Draft');
      if (!/^Origin: Existing baseline\s*$/m.test(value)) throw new Error(`Feature ${id} is not an existing baseline.`);
      fs.writeFileSync(marker, `baseline:${id}\n`);
      console.log(`Active existing-feature baseline: ${id}`);
      break;
    }
    case 'change': {
      assertPlan(root);
      const featureId = assertFeatureId(argument);
      const changeId = assertFeatureId(detail);
      assertFeature(root, featureId, 'Agreed');
      const file = changePath(root, changeId);
      if (fs.existsSync(file)) throw new Error(`Change file already exists: ${file}`);
      const template = fs.readFileSync(path.join(root, 'docs', 'changes', 'TEMPLATE.md'), 'utf8');
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, template.replaceAll('{{FEATURE_ID}}', featureId).replaceAll('{{CHANGE_ID}}', changeId).replaceAll('{{TITLE}}', changeId.replaceAll('-', ' ')));
      fs.writeFileSync(marker, `change:${featureId}:${changeId}\n`);
      console.log(`Created ${path.relative(root, file)} and activated change ${changeId}.`);
      break;
    }
    case 'resume-change': {
      assertPlan(root);
      const featureId = assertFeatureId(argument);
      const changeId = assertFeatureId(detail);
      assertFeature(root, featureId, 'Agreed');
      const value = assertChange(root, featureId, changeId, 'Draft');
      if (/^Developer acceptance: Accepted\s*$/m.test(value)) {
        throw new Error(`Change ${changeId} is already accepted. Start a new change plan.`);
      }
      fs.writeFileSync(marker, `change:${featureId}:${changeId}\n`);
      console.log(`Active change: ${changeId} for ${featureId}`);
      break;
    }
    case 'check': {
      assertPlan(root);
      const work = assertWork(root, activeWork(root), 'Agreed');
      console.log(`Plan and ${work.kind} work for ${work.featureId} are agreed.`);
      break;
    }
    case 'hook': {
      const chunks = [];
      for await (const chunk of process.stdin) chunks.push(chunk);
      assertToolAllowed(root, JSON.parse(Buffer.concat(chunks).toString('utf8')));
      break;
    }
    case 'precommit': {
      assertPlan(root);
      assertPlanText(run('git', ['show', ':GAME_PLAN.md'], true));
      const staged = run('git', ['diff', '--cached', '--name-only'], true).split('\n').filter(Boolean);
      if (staged.length && staged.some((file) => file !== 'GAME_PLAN.md')) {
        const work = activeWork(root);
        if (work.kind === 'baseline' && staged.some((file) => file !== 'GAME_PLAN.md' && file !== `docs/features/${work.featureId}.md`)) {
          throw new Error('A baseline commit may only contain its feature file and GAME_PLAN.md. Create a change plan for implementation.');
        }
        assertPlannedPaths(staged, work, indexedWork(work));
      }
      break;
    }
    case 'prepush': {
      if (argument !== 'origin') throw new Error('Feature pushes must target origin.');
      const refs = fs.readFileSync(0, 'utf8').trim().split('\n').filter(Boolean);
      if (refs.length !== 1 || refs.some((line) => {
        const [localRef, , remoteRef] = line.split(/\s+/);
        return localRef !== 'refs/heads/main' || remoteRef !== 'refs/heads/main';
      })) throw new Error('Feature pushes must send main to origin/main.');
      const [, localSha, , remoteSha] = refs[0].split(/\s+/);
      const changed = /^0+$/.test(remoteSha)
        ? run('git', ['ls-tree', '-r', '--name-only', localSha], true)
        : run('git', ['diff', '--name-only', remoteSha, localSha], true);
      checkPush(changed.split('\n').filter(Boolean));
      break;
    }
    case 'ship': {
      assertPlan(root);
      assertMainAndClean();
      committedWork(activeWork(root));
      if (run('git', ['config', '--get', 'core.hooksPath'], true) !== '.githooks') {
        throw new Error('Install the local Git hooks with npm run hooks:install before shipping.');
      }
      run('git', ['push', 'origin', 'main']);
      fs.rmSync(marker, { force: true });
      console.log('Feature pushed to origin/main.');
      break;
    }
    case 'install-hooks': {
      assertPlan(root);
      run('git', ['config', '--local', 'core.hooksPath', '.githooks']);
      console.log('Git hooks installed for this clone.');
      break;
    }
    default: throw new Error('Usage: feature-workflow.mjs <new|activate|baseline|resume-baseline|change|resume-change|check|hook|precommit|prepush|ship|install-hooks> [id] [change-id]');
  }
} catch (error) {
  console.error(`Feature gate: ${error.message}`);
  process.exitCode = 2;
}

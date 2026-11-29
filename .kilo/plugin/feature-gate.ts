import { spawnSync } from 'node:child_process';
import path from 'node:path';
import type { Plugin } from '@kilocode/plugin';

const featureGate: Plugin = async ({ directory }) => ({
  'tool.execute.before': async (input, output) => {
    const gate = path.join(directory, 'scripts', 'feature-workflow.mjs');
    const result = spawnSync('node', [gate, 'hook'], {
      cwd: directory,
      input: JSON.stringify({ tool_name: input.tool, tool_input: output.args }),
      encoding: 'utf8',
    });
    if (result.status !== 0) throw new Error(result.stderr.trim() || 'Tiny Worlds feature gate denied this tool call.');
  },
});

export default { id: 'tiny-worlds-feature-gate', server: featureGate };

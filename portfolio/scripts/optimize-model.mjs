#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';

function run(command, args) {
  const result = spawnSync(command, args, { stdio: 'inherit', shell: process.platform === 'win32' });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

const [, , inputArg, outputArg] = process.argv;

if (!inputArg || !outputArg) {
  console.error('Usage: npm run model:optimize -- <input.glb> <output.glb>');
  process.exit(1);
}

const inputPath = path.resolve(process.cwd(), inputArg);
const outputPath = path.resolve(process.cwd(), outputArg);

if (!existsSync(inputPath)) {
  console.error(`Input file does not exist: ${inputPath}`);
  process.exit(1);
}

console.log('\n[model:optimize] Inspecting source model...\n');
run('npx', ['@gltf-transform/cli', 'inspect', inputPath]);

console.log('\n[model:optimize] Running baseline optimization (draco + webp)...\n');
run('npx', [
  '@gltf-transform/cli',
  'optimize',
  inputPath,
  outputPath,
  '--compress',
  'draco',
  '--texture-compress',
  'webp',
]);

console.log('\n[model:optimize] Inspecting optimized model...\n');
run('npx', ['@gltf-transform/cli', 'inspect', outputPath]);

console.log(`\n[model:optimize] Done.\nInput: ${inputPath}\nOutput: ${outputPath}\n`);

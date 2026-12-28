#!/usr/bin/env node
/* Start the preview server, run sec-test.js against it, stop the server. */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const server = spawn(process.execPath, ['server.js'], { cwd: root, stdio: 'ignore' });
const stop = () => { try { server.kill(); } catch {} };

await new Promise(r => setTimeout(r, 900));
const test = spawn(process.execPath, ['sec-test.js'], { cwd: root, stdio: 'inherit' });
test.on('exit', code => { stop(); process.exit(code ?? 1); });
process.on('SIGINT', () => { stop(); process.exit(130); });

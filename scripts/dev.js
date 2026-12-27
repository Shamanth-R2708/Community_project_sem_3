// Runs the server and the Vite page server together. Ctrl+C stops both.
import { spawn } from 'node:child_process';

const run = (args) => spawn(process.execPath, args, { stdio: 'inherit' });
const both = [run(['--watch', 'server/index.js', '--demo']), run(['node_modules/vite/bin/vite.js', '--config', 'web/vite.config.js'])];
const stop = () => { both.forEach((p) => p.kill()); process.exit(); };
both.forEach((p) => p.on('exit', stop));
process.on('SIGINT', stop);
process.on('SIGTERM', stop);

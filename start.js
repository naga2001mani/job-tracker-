const { spawn } = require('child_process');
const path = require('path');

const rootDir = __dirname;
const shouldOpen = process.argv.includes('--open');

function startProcess(label, command, args, cwd) {
  const child = spawn(command, args, {
    cwd,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  child.on('exit', (code) => {
    if (code !== null && code !== 0) {
      console.error(`[${label}] exited with code ${code}`);
    }
  });
  return child;
}

const serverProc = startProcess('server', 'node', ['server.js'], path.join(rootDir, 'server'));
const clientProc = startProcess('client', 'npm', ['run', 'dev'], path.join(rootDir, 'client'));

if (shouldOpen) {
  setTimeout(() => {
    const url = 'http://localhost:5173/';
    if (process.platform === 'win32') {
      spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore' }).unref();
    } else if (process.platform === 'darwin') {
      spawn('open', [url], { detached: true, stdio: 'ignore' }).unref();
    } else {
      spawn('xdg-open', [url], { detached: true, stdio: 'ignore' }).unref();
    }
  }, 2500);
}

function shutdown() {
  serverProc.kill();
  clientProc.kill();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

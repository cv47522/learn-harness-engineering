#!/usr/bin/env node
// scripts/dev-smoke.js -- Bounded boot check for the Electron app.
// Runs the same build pipeline as `npm run dev`, then launches Electron
// for a fixed hold window. Passes if the process stays alive that long
// and emits no app-level errors. Intended to be agent-runnable: it
// exits cleanly with a deterministic code rather than blocking on a
// human-closed window.

const { execSync, spawn } = require('child_process');
const path = require('path');

const root = path.resolve(__dirname, '..');
const HOLD_MS = Number(process.env.KB_SMOKE_HOLD_MS) || 8000;

// Stderr lines matching any of these are environmental noise on
// Linux/WSL (Chromium GPU init, missing X bus, etc.) and must NOT
// fail the smoke check. Application errors -- anything from src/ --
// will not match these patterns.
const ENV_NOISE = [
  /command_buffer_proxy_impl/,
  /GpuControl/,
  /ContextResult::kTransientFailure/,
  /SwiftShader|swiftshader/,
  /chrome-sandbox/,
  /SUID sandbox/i,
  /libva|vaapi/i,
  /MESA-LOADER/,
  /Failed to connect to the bus/,
  /dbus|DBus/,
];

function build() {
  console.log('[smoke] Building main + preload...');
  execSync('npx tsc -p tsconfig.node.json', { cwd: root, stdio: 'inherit' });
  console.log('[smoke] Building renderer...');
  execSync('npx vite build', { cwd: root, stdio: 'inherit' });
}

try {
  build();
} catch {
  console.error('[smoke] FAIL: build step failed');
  process.exit(1);
}

console.log(`[smoke] Launching Electron, holding for ${HOLD_MS}ms...`);
const child = spawn('npx', ['electron', '.'], {
  cwd: root,
  env: process.env,
  stdio: ['ignore', 'pipe', 'pipe'],
});

let stderrBuffer = '';
child.stdout.on('data', d => process.stdout.write(d));
child.stderr.on('data', d => {
  stderrBuffer += d.toString();
  process.stderr.write(d);
});

let timeoutHit = false;
const timer = setTimeout(() => {
  timeoutHit = true;
  console.log('[smoke] Hold window reached; sending SIGTERM');
  child.kill('SIGTERM');
  setTimeout(() => {
    if (!child.killed) child.kill('SIGKILL');
  }, 2000);
}, HOLD_MS);

child.on('exit', (code, signal) => {
  clearTimeout(timer);

  const earlyExit = !timeoutHit && code !== null && code !== 0;
  const appErrorLines = stderrBuffer
    .split('\n')
    .filter(line => /error|fatal/i.test(line))
    .filter(line => !ENV_NOISE.some(rx => rx.test(line)))
    .map(line => line.trim())
    .filter(Boolean);

  if (earlyExit) {
    console.error(
      `[smoke] FAIL: Electron exited early with code ${code} (signal=${signal})`
    );
    process.exit(1);
  }
  if (appErrorLines.length > 0) {
    console.error('[smoke] FAIL: app-level errors observed in stderr:');
    console.error(appErrorLines.slice(0, 20).join('\n'));
    process.exit(1);
  }
  console.log(
    '[smoke] PASS: Electron held alive for the smoke window with no app-level errors'
  );
  process.exit(0);
});

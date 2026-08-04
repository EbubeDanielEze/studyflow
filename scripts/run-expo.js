const { spawn } = require('child_process');
const path = require('path');

const expoBin = path.join(__dirname, '..', 'node_modules', '.bin', process.platform === 'win32' ? 'expo.cmd' : 'expo');
const args = process.argv.slice(2);
const env = {
  ...process.env,
  EXPO_NO_DEPENDENCY_VALIDATION: '1',
  EXPO_NO_TELEMETRY: process.env.EXPO_NO_TELEMETRY || '1',
};

const child = spawn(expoBin, ['start', ...args], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
  env,
});

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }

  process.exit(code ?? 0);
});

child.on('error', (error) => {
  console.error(error);
  process.exit(1);
});

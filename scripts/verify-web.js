const { spawn } = require('child_process');

const port = Number(process.env.STUDYFLOW_VERIFY_PORT || 8081);
const baseUrl = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ['serve-dist.js'], {
  env: { ...process.env, PORT: String(port) },
  stdio: 'inherit',
});

async function waitForServer() {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    try {
      const response = await fetch(`${baseUrl}/`);
      if (response.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Static server did not start at ${baseUrl}`);
}

async function run() {
  try {
    await waitForServer();
    const smoke = spawn(process.execPath, ['scripts/smoke-web.js'], {
      env: { ...process.env, STUDYFLOW_BASE_URL: baseUrl },
      stdio: 'inherit',
    });
    await new Promise((resolve, reject) => {
      smoke.on('error', reject);
      smoke.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`Smoke checks exited with code ${code}`))));
    });
  } finally {
    server.kill();
  }
}

run().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});

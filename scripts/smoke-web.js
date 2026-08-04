const baseUrl = (process.env.STUDYFLOW_BASE_URL || 'http://127.0.0.1:8082').replace(/\/$/, '');
const routes = [
  '/',
  '/practice',
  '/learn',
  '/exam',
  '/progress',
  '/more',
  '/planner',
  '/inbox',
  '/flashcards',
  '/review',
  '/admin',
  '/practice/mathematics',
  '/practice/custom',
];

async function run() {
  let failures = 0;

  for (const route of routes) {
    const url = `${baseUrl}${route}`;
    try {
      const response = await fetch(url);
      if (!response.ok) {
        failures += 1;
        console.error(`${route} -> ${response.status}`);
        continue;
      }
      console.log(`${route} -> ${response.status}`);
    } catch (error) {
      failures += 1;
      console.error(`${route} -> ${error instanceof Error ? error.message : 'request failed'}`);
    }
  }

  if (failures > 0) {
    process.exitCode = 1;
    console.error(`${failures} route smoke check(s) failed.`);
  } else {
    console.log(`All ${routes.length} route smoke checks passed.`);
  }
}

void run();

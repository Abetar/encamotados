import { spawnSync } from 'node:child_process';
const result = spawnSync(process.execPath, ['node_modules/vitest/vitest.mjs', 'run', 'tests/batch-postgres.test.ts', '--reporter=dot'], { stdio: 'inherit', env: { ...process.env, RUN_DATABASE_TESTS: '1' } });
process.exitCode = result.status ?? 1;

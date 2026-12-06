import { rmSync } from 'node:fs';

export default function globalTeardown() {
  if (process.env.E2E_TEST_DIRECTORY) {
    rmSync(process.env.E2E_TEST_DIRECTORY, { recursive: true, force: true });
  }
}

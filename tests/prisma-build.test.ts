import { describe, expect, it } from 'vitest';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
describe('compatibilidad de Prisma durante el build', () => {
  it('fija CLI y cliente a la misma versión exacta', () => {
    const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
    expect(pkg.dependencies['@prisma/client']).toMatch(/^\d+\.\d+\.\d+$/);
    expect(pkg.dependencies['@prisma/client']).toBe(pkg.devDependencies.prisma);
  });
  it('detiene una instalación desalineada y permite una pareja compatible', () => {
    const directory = mkdtempSync(join(tmpdir(), 'encamotados-prisma-'));
    const modules = join(directory, 'node_modules'), scope = join(modules, '@prisma');
    const client = join(scope, 'client'), cli = join(modules, 'prisma'), script = join(directory, 'check.mjs');
    mkdirSync(client, { recursive: true }); mkdirSync(cli);
    copyFileSync(new URL('../scripts/check-prisma-versions.mjs', import.meta.url), script);
    try {
      writeFileSync(join(cli, 'package.json'), JSON.stringify({ version:'6.19.3' }));
      writeFileSync(join(client, 'package.json'), JSON.stringify({ version:'7.10.1' }));
      const failure = spawnSync(process.execPath,[script],{encoding:'utf8'});
      expect(failure.status).toBe(1); expect(failure.stderr).toContain('Prisma incompatible');
      writeFileSync(join(client, 'package.json'), JSON.stringify({ version:'6.19.3' }));
      expect(spawnSync(process.execPath,[script],{encoding:'utf8'}).status).toBe(0);
    } finally {
      unlinkSync(script); unlinkSync(join(cli,'package.json')); unlinkSync(join(client,'package.json'));
      for (const path of [client,scope,cli,modules,directory]) rmdirSync(path);
    }
  });
});

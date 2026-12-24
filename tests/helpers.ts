// What the tests share.
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { readdirSync } from 'node:fs';
import path from 'node:path';

export const root = path.resolve(import.meta.dirname, '..');

/** The address of every page the build made: tjanster.html is /tjanster. */
export function builtPages(): string[] {
  return readdirSync(path.join(root, 'src/pages'))
    .filter((file) => file.endsWith('.astro'))
    .map((file) => (file === 'index.astro' ? '/' : `/${file.replace('.astro', '')}`))
    .sort();
}

/** What axe finds against WCAG 2.2 AA, in short. */
export async function axeViolations(page: Page): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  return violations.flatMap(({ id, nodes }) => nodes.map(({ target, failureSummary }) => `${id}: ${target} ${failureSummary}`));
}

/**
 * A store that never saved its theme settings sends no value for them: the
 * code must then do what twilight.json says the default is, or the store
 * looks different from what the theme editor shows. These tests hold the two
 * together, so a new setting cannot quietly drift from its declared default.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import twilight from '../../twilight.json';
import { colorScheme, settingsColorScheme, shopperToggleEnabled } from '../../app/lib/colorScheme';
import { DEFAULT_CAMPAIGN, readCampaign } from '../../app/lib/noxus';

interface SettingEntry {
  id?: string;
  type?: string;
  format?: string;
  value?: unknown;
  selected?: unknown;
}

const settings = (twilight as { settings: SettingEntry[] }).settings;

function declaredDefault(id: string): unknown {
  const entry = settings.find((s) => s.id === id);
  if (!entry) throw new Error(`twilight.json has no setting ${id}`);
  const selected = entry.selected;
  if (Array.isArray(selected) && selected.length && typeof selected[0] === 'object') {
    return (selected[0] as { value?: unknown }).value;
  }
  return entry.value ?? selected;
}

const APP = path.resolve(__dirname, '../../app');

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return sourceFiles(full);
    return /\.(tsx?|jsx?)$/.test(name) && !/\.test\./.test(name) && !name.endsWith('.gen.ts') ? [full] : [];
  });
}

const sources = sourceFiles(APP).map((file) => ({ file, text: readFileSync(file, 'utf8') }));

/** Each place the code reads a setting id, skipping comments and type declarations. */
function readsOf(id: string) {
  const found: Array<{ where: string; before: string; after: string }> = [];
  const pattern = new RegExp(`\\b${id}\\b`, 'g');
  for (const { file, text } of sources) {
    for (const match of text.matchAll(pattern)) {
      const at = match.index ?? 0;
      const lineStart = text.lastIndexOf('\n', at) + 1;
      const line = text.slice(lineStart, text.indexOf('\n', at) === -1 ? undefined : text.indexOf('\n', at));
      const trimmed = line.trim();
      if (trimmed.startsWith('*') || trimmed.startsWith('//') || trimmed.startsWith('/*')) continue;
      const after = text.slice(at + id.length, at + id.length + 80);
      if (/^\??:/.test(after)) continue; // `{ my_id?: boolean }`, a type, not a read
      if (/['"][\w.]+\.$/.test(text.slice(Math.max(0, at - 60), at))) continue; // 'blocks.footer.my_id', a translation key
      found.push({
        where: `${path.relative(APP, file)}:${text.slice(0, at).split('\n').length}`,
        before: text.slice(Math.max(0, at - 60), at),
        after,
      });
    }
  }
  return found;
}

const switches = settings.filter((s) => s.type === 'boolean' && s.format === 'switch' && s.id);

describe('unsaved switches behave as their twilight.json default', () => {
  for (const entry of switches) {
    const id = entry.id as string;
    const reads = readsOf(id);
    if (!reads.length) continue;
    const on = declaredDefault(id) === true;

    it(`${id} (default ${on ? 'on' : 'off'})`, () => {
      for (const read of reads) {
        const after = read.after.replace(/\s+/g, ' ');
        const comparesToFalse = /^['"]?\)?\)?\s*(!==|===) false/.test(after);
        const viaHelper = /isSwitchOff\(\s*setting\([^)]*['"]$/.test(read.before);
        if (on) {
          // Default on: only an explicit false may turn it off.
          expect(comparesToFalse || viaHelper, `${read.where} reads ${id} without "!== false"`).toBe(true);
        } else {
          // Default off: "!== false" would switch it on for a store that never saved it.
          expect(/^\s*!== false/.test(after), `${read.where} turns ${id} on when unsaved`).toBe(false);
        }
      }
    });
  }
});

describe('unsaved dropdowns behave as their twilight.json default', () => {
  it('dark_mode: an unsaved store is dark, as declared', () => {
    expect(declaredDefault('dark_mode')).toBe('dark');
    expect(colorScheme(undefined)).toBe(colorScheme(declaredDefault('dark_mode')));
    expect(settingsColorScheme({})).toBe('dark');
    expect(colorScheme('light')).toBe('light');
    expect(colorScheme([{ value: 'system' }])).toBe('system');
  });

  it('dark_mode_toggle: hidden until the merchant turns it on, as declared', () => {
    expect(declaredDefault('dark_mode_toggle')).toBe(false);
    expect(shopperToggleEnabled({})).toBe(false);
    expect(shopperToggleEnabled({ dark_mode_toggle: true })).toBe(true);
  });

  it('nx_campaign: an unsaved store runs the declared campaign; "none" turns it off', () => {
    expect(declaredDefault('nx_campaign')).toBe(DEFAULT_CAMPAIGN);
    expect(readCampaign({})).toBe(DEFAULT_CAMPAIGN);
    expect(readCampaign({ nx_campaign: [{ value: 'none' }] })).toBe('none');
    expect(readCampaign({ nx_campaign: 'winter' })).toBe('winter');
  });
});

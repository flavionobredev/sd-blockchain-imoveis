import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { before, describe, it } from 'node:test';
import { load } from '@slidev/parser/fs';
import { SLIDES_ROOT, designColors, listFiles, readText } from './helpers.ts';

type Deck = Awaited<ReturnType<typeof load>>;

const MAIN_SLIDES = 20;
const APPENDIX_SLIDES = 3;
const CUSTOM_LAYOUTS = ['cover', 'section', 'demo'];
const THEME_LAYOUTS = ['default', 'center'];

const REQUIRED_TERMS = [
  ...Array.from({ length: 8 }, (_, i) => `RF0${i + 1}`),
  ...Array.from({ length: 8 }, (_, i) => `RD0${i + 1}`),
  ...Array.from({ length: 10 }, (_, i) => `T${String(i + 1).padStart(2, '0')}`),
  'SHA-256',
  'JSON canônico',
  'gênese',
  'previousHash',
  'X-Served-By',
  'Round Robin',
  'NO_REPLICA_ACK',
];

/** Hosts allowed in source files: local services and the SVG namespace (not a request). */
const ALLOWED_URL = /^https?:\/\/(localhost|127\.0\.0\.1|www\.w3\.org\/2000\/svg)/;

let deck: Deck;

function slideText(index: number): string {
  const slide = deck.slides[index]!;
  return `${slide.content}\n${slide.note ?? ''}`;
}

describe('slides deck', () => {
  before(async () => {
    deck = await load({ roots: [SLIDES_ROOT], userRoot: SLIDES_ROOT }, join(SLIDES_ROOT, 'slides.md'));
  });

  it('has 20 main slides followed by 3 appendix slides', () => {
    assert.equal(deck.slides.length, MAIN_SLIDES + APPENDIX_SLIDES);
    const titles = deck.slides.map((slide) => slide.title ?? '');
    assert.equal(titles.slice(MAIN_SLIDES).every((title) => title.startsWith('Anexo')), true, titles.join(' | '));
    assert.equal(titles.slice(0, MAIN_SLIDES).some((title) => title.startsWith('Anexo')), false);
  });

  it('has presenter notes with a target time on every slide', () => {
    deck.slides.forEach((slide, index) => {
      const note = slide.note?.trim() ?? '';
      assert.ok(note.length >= 40, `slide ${index + 1} has no presenter notes`);
      assert.match(note, /⏱/, `slide ${index + 1} notes have no ⏱ target time`);
    });
  });

  it('fits the 20-minute target (Q2) with the demo included', () => {
    let seconds = 0;
    for (const slide of deck.slides.slice(0, MAIN_SLIDES)) {
      const note = slide.note ?? '';
      const time = /⏱ (\d+):(\d{2})/.exec(note);
      if (time) seconds += Number(time[1]) * 60 + Number(time[2]);
      const demo = /~(\d+) min de demo/.exec(note);
      if (demo) seconds += Number(demo[1]) * 60;
    }
    assert.ok(seconds >= 18 * 60 && seconds <= 20 * 60 + 30, `planned time is ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`);
  });

  it('keeps the offline, projector-friendly headmatter', () => {
    const head = deck.headmatter as Record<string, any>;
    assert.equal(head.fonts?.provider, 'none');
    assert.equal(head.canvasWidth, 1280);
    assert.equal(head.colorSchema, 'light');
    assert.equal(head.monaco, false);
    assert.equal(head.download, false);
    assert.equal(head.favicon?.startsWith('/'), true, 'favicon must be a local file');
  });

  it('only uses layouts that exist', () => {
    for (const layout of CUSTOM_LAYOUTS) assert.ok(existsSync(join(SLIDES_ROOT, 'layouts', `${layout}.vue`)), layout);
    deck.slides.forEach((slide, index) => {
      const layout = (slide.frontmatter.layout as string | undefined) ?? 'default';
      assert.ok([...CUSTOM_LAYOUTS, ...THEME_LAYOUTS].includes(layout), `slide ${index + 1} uses unknown layout ${layout}`);
    });
    assert.equal(deck.slides[0]!.frontmatter.layout, 'cover');
  });

  it('covers every requirement and scenario the assignment asks for', () => {
    const all = deck.slides.map((_, index) => slideText(index)).join('\n');
    const missing = REQUIRED_TERMS.filter((term) => !all.includes(term));
    assert.deepEqual(missing, []);
  });

  it('has the agreed cover metadata and no fixed date', () => {
    const cover = slideText(0);
    for (const text of ['Flávio Pinheiro', 'Corneli Gomes Furtado Junior', 'IFCE Campus Maracanaú', 'Ciência da Computação']) {
      assert.ok(cover.includes(text), text);
    }
    assert.doesNotMatch(deck.slides[0]!.content, /\d{2}\/\d{2}\/\d{4}|\d{4}-\d{2}-\d{2}/);
  });

  it('has no external URL in the slide sources', () => {
    const files = listFiles(SLIDES_ROOT, ['.md', '.vue', '.css', '.ts']).filter((path) => !path.includes('/test/') && !path.includes('/scripts/'));
    const offenders: string[] = [];
    for (const file of files) {
      for (const match of readText(file).matchAll(/https?:\/\/[^\s"'`)<>]+/g)) {
        if (!ALLOWED_URL.test(match[0])) offenders.push(`${file.slice(SLIDES_ROOT.length + 1)}: ${match[0]}`);
      }
    }
    assert.deepEqual(offenders, []);
  });

  it('uses the DESIGN.md colors with the same values', () => {
    const colors = designColors();
    const css = readText(join(SLIDES_ROOT, 'styles', 'index.css'));
    const tokens = [...css.matchAll(/--color-([\w-]+):\s*(#[0-9a-fA-F]{6})/g)];
    assert.ok(tokens.length >= 10, 'styles/index.css should define the DESIGN.md tokens');
    for (const [, name, value] of tokens) {
      assert.equal(colors.get(name!), value!.toLowerCase(), `--color-${name} differs from DESIGN.md`);
    }
  });

  it('only references images that exist in public/', () => {
    const sources = listFiles(SLIDES_ROOT, ['.md', '.vue']).map(readText).join('\n');
    const images = [...sources.matchAll(/src="(\/[^"]+\.(?:png|svg|jpg|webp))"/g)].map((match) => match[1]!);
    assert.ok(images.length >= 3, 'the appendix should show the Plan B screenshots');
    for (const image of images) assert.ok(existsSync(join(SLIDES_ROOT, 'public', image)), image);
  });
});

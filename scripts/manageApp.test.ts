import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import vm from 'node:vm';

interface MockClassList {
  add: (cls: string) => void;
  remove: (cls: string) => void;
  toggle: (cls: string, force?: boolean) => void;
  contains: (cls: string) => boolean;
}

interface MockElement {
  id: string;
  tagName: string;
  className: string;
  textContent: string;
  innerHTML: string;
  value: string;
  src: string;
  href: string;
  download: string;
  scrollTop: number;
  scrollHeight: number;
  style: Record<string, string>;
  dataset: Record<string, string>;
  children: MockElement[];
  listeners: Record<string, Array<(e: unknown) => unknown>>;
  classList: MockClassList;
  appendChild: (child: MockElement) => MockElement;
  remove: () => void;
  addEventListener: (type: string, fn: (e: unknown) => unknown) => void;
  click: () => void;
  focus: () => void;
}

function createMockElement(id = '', tagName = 'div'): MockElement {
  const classes = new Set<string>();
  const el: MockElement = {
    id,
    tagName,
    className: '',
    textContent: '',
    innerHTML: '',
    value: '',
    src: '',
    href: '',
    download: '',
    scrollTop: 0,
    scrollHeight: 0,
    style: {},
    dataset: {},
    children: [],
    listeners: {},
    classList: {
      add: (c) => {
        classes.add(c);
      },
      remove: (c) => {
        classes.delete(c);
      },
      toggle: (c, force) => {
        if (force === undefined) {
          if (classes.has(c)) classes.delete(c);
          else classes.add(c);
        } else if (force) {
          classes.add(c);
        } else {
          classes.delete(c);
        }
      },
      contains: (c) => classes.has(c),
    },
    appendChild(child) {
      this.children.push(child);
      return child;
    },
    remove() {
      // no-op in sandbox
    },
    addEventListener(type, fn) {
      if (!this.listeners[type]) this.listeners[type] = [];
      this.listeners[type].push(fn);
    },
    click() {
      // tracked via wrapper when needed
    },
    focus() {
      // no-op
    },
  };
  return el;
}

interface ManageSandbox {
  ctx: Record<string, unknown>;
  elements: Map<string, MockElement>;
  toasts: Array<{ type: string; html: string }>;
  logs: Array<{ type: string; html: string }>;
  downloads: Array<{ download: string; entries: Array<[string, unknown]> }>;
  run: <T = unknown>(code: string) => T;
}

function createManageSandbox(pathname = '/manage/'): ManageSandbox {
  const elements = new Map<string, MockElement>();
  const toasts: Array<{ type: string; html: string }> = [];
  const logs: Array<{ type: string; html: string }> = [];
  const downloads: Array<{ download: string; entries: Array<[string, unknown]> }> = [];
  let lastWrittenEntries: Array<[string, unknown]> = [];

  const getEl = (id: string): MockElement => {
    let el = elements.get(id);
    if (!el) {
      el = createMockElement(id);
      if (id === 'toastContainer') {
        el.appendChild = (child: MockElement) => {
          toasts.push({
            type: child.className.replace(/^toast\s+/, ''),
            html: child.innerHTML,
          });
          el!.children.push(child);
          return child;
        };
      }
      if (id === 'logsPanel') {
        el.appendChild = (child: MockElement) => {
          logs.push({
            type: child.className.replace(/^log-line\s+/, ''),
            html: child.innerHTML,
          });
          el!.children.push(child);
          return child;
        };
      }
      elements.set(id, el);
    }
    return el;
  };

  const mockDocument = {
    getElementById: (id: string) => getEl(id),
    querySelectorAll: () => [],
    createElement: (tag: string) => {
      const el = createMockElement('', tag);
      if (tag === 'a') {
        el.click = () => {
          downloads.push({ download: el.download, entries: lastWrittenEntries });
        };
      }
      return el;
    },
  };

  const zipSource = fs.readFileSync(path.resolve(process.cwd(), 'manage/zip.js'), 'utf8');
  const appSource = fs.readFileSync(path.resolve(process.cwd(), 'manage/app.js'), 'utf8');

  const sandboxUrl = Object.assign(
    function SandboxURL(input: string, base?: string) {
      return new URL(input, base);
    },
    {
      createObjectURL: () => 'blob:mock-export',
      revokeObjectURL: () => undefined,
    },
  );

  const ctx: Record<string, unknown> = {
    console,
    document: mockDocument,
    URL: sandboxUrl,
    TextEncoder,
    TextDecoder,
    Uint8Array,
    DataView,
    ArrayBuffer,
    Blob,
    Map,
    Set,
    Date,
    JSON,
    Object,
    Array,
    String,
    Number,
    Boolean,
    RegExp,
    Error,
    Promise,
    setTimeout: () => 0,
    clearTimeout: () => undefined,
    fetch: () => Promise.reject(new Error('offline')),
    location: { pathname },
  };
  ctx.window = ctx;

  vm.createContext(ctx);
  vm.runInContext(zipSource, ctx, { filename: 'manage/zip.js' });

  const realZip = ctx.PageManagerZip as {
    writeZip: (entries: Array<[string, unknown]>) => Blob;
    readZip: (buf: ArrayBuffer) => Promise<Map<string, Uint8Array>>;
    decodeUtf8: (bytes: Uint8Array) => string;
  };
  ctx.PageManagerZip = {
    ...realZip,
    writeZip(entries: Array<[string, unknown]>) {
      lastWrittenEntries = entries;
      return realZip.writeZip(entries);
    },
  };

  vm.runInContext(appSource, ctx, { filename: 'manage/app.js' });

  return {
    ctx,
    elements,
    toasts,
    logs,
    downloads,
    run: <T = unknown>(code: string) => vm.runInContext(code, ctx) as T,
  };
}

function buildValidManifest(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  const pageId = typeof overrides.pageId === 'string' ? overrides.pageId : 'sample-entry';
  return {
    schemaVersion: 1,
    pageId,
    group: 'entry',
    folderName: 'SampleEntry',
    routeIds: [pageId],
    meta: {
      title: 'Sample Entry',
      label: 'Sample',
      description: 'Valid sample entry manifest.',
      providerName: 'Sample Provider',
      category: 'Test',
      responseEta: 'Under 5 min',
    },
    assets: {
      photos: { hero: 'assets/photos/hero.png' },
      videos: {},
      audio: {},
    },
    config: {
      pageId,
      brandTitle: 'Sample Brand',
      ctaLabel: 'Continue',
    },
    ...overrides,
  };
}

describe('manage/app.js — Phase 02 Manifest Parity & Safety Hardening', () => {
  it('validates all real repository page manifests against validateManifestObject', () => {
    const sb = createManageSandbox();
    const validate = sb.ctx.validateManifestObject as (m: unknown) => string | null;

    const groups = ['entry', 'trg'] as const;
    let checked = 0;
    for (const group of groups) {
      const groupDir = path.resolve(process.cwd(), 'src/pages', group);
      for (const entry of fs.readdirSync(groupDir, { withFileTypes: true })) {
        if (!entry.isDirectory()) continue;
        const manifestPath = path.join(groupDir, entry.name, 'page.manifest.json');
        const parsed = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
        assert.equal(validate(parsed), null, `Expected real manifest ${manifestPath} to be valid`);
        checked++;
      }
    }
    assert.ok(checked >= 4, `Expected at least 4 real manifests, checked ${checked}`);
  });

  it('enforces strict page.manifest.schema.json parity in validateManifestObject (AUDIT-01)', () => {
    const sb = createManageSandbox();
    const validate = sb.ctx.validateManifestObject as (m: unknown) => string | null;

    assert.equal(validate(buildValidManifest()), null);

    // Unknown root, meta, and assets properties
    assert.match(
      String(validate(buildValidManifest({ extraRoot: true }))),
      /Unknown manifest property "extraRoot"/,
    );
    assert.match(
      String(
        validate(
          buildValidManifest({
            meta: {
              title: 'Sample',
              label: 'Sample',
              description: 'Desc',
              unknownMeta: 'bad',
            },
          }),
        ),
      ),
      /Unknown manifest meta property "unknownMeta"/,
    );
    assert.match(
      String(
        validate(
          buildValidManifest({
            assets: { photos: {}, videos: {}, audio: {}, fonts: {} },
          }),
        ),
      ),
      /Unknown manifest assets property "fonts"/,
    );

    // Whitespace-padded pageId & routeIds
    assert.match(
      String(
        validate(
          buildValidManifest({
            pageId: ' sample-entry ',
            config: { pageId: ' sample-entry ' },
          }),
        ),
      ),
      /Invalid pageId/,
    );
    assert.match(
      String(validate(buildValidManifest({ routeIds: [' sample-entry '] }))),
      /routeIds must be a non-empty array of valid route slugs/,
    );

    // Duplicate routeIds inside a single manifest
    assert.match(
      String(validate(buildValidManifest({ routeIds: ['dup-route', 'dup-route'] }))),
      /Duplicate routeId "dup-route" inside manifest/,
    );

    // Path traversal folderName rejected; valid folderName accepted
    for (const badFolder of ['../../evil', '../escape', 'a/b', ' space', '-leading']) {
      assert.match(
        String(validate(buildValidManifest({ folderName: badFolder }))),
        /Invalid folderName/,
        `Expected folderName "${badFolder}" to be rejected`,
      );
    }
    assert.equal(validate(buildValidManifest({ folderName: 'Valid_Folder-2' })), null);

    // Optional meta fields must be non-empty strings when provided
    assert.match(
      String(
        validate(
          buildValidManifest({
            meta: { title: 'A', label: 'B', description: 'C', category: '   ' },
          }),
        ),
      ),
      /meta\.category must be a non-empty string/,
    );
    assert.match(
      String(
        validate(
          buildValidManifest({
            meta: { title: 'A', label: 'B', description: 'C', responseEta: 42 },
          }),
        ),
      ),
      /meta\.responseEta must be a non-empty string/,
    );

    // Prototype-pollution keys nested inside config (real JSON.parse payload)
    const protoManifest = JSON.parse(
      JSON.stringify(buildValidManifest()).replace(
        '"ctaLabel":"Continue"',
        '"nested":{"__proto__":{"polluted":true}}',
      ),
    );
    assert.match(
      String(validate(protoManifest)),
      /config contains forbidden prototype key/,
    );

    const ctorManifest = buildValidManifest({
      config: {
        pageId: 'sample-entry',
        items: [{ constructor: { prototype: {} } }],
      },
    });
    assert.match(
      String(validate(ctorManifest)),
      /config contains forbidden prototype key/,
    );
  });

  it('sanitizes relative paths and blocks traversal/null-byte sequences (AUDIT-03)', () => {
    const sb = createManageSandbox();
    const normalize = sb.ctx.normalizeSafeRelativePath as (p: unknown) => string | null;

    assert.equal(normalize('src\\pages\\entry\\Meta\\Page.tsx'), 'src/pages/entry/Meta/Page.tsx');
    assert.equal(normalize('///src/App.tsx'), 'src/App.tsx');
    assert.equal(normalize('page.manifest.json'), 'page.manifest.json');

    for (const unsafe of [
      '',
      '/',
      '../evil.ts',
      'src/../../etc/passwd',
      './Page.tsx',
      'src/./Page.tsx',
      'src//Page.tsx',
      'src/pages/Page.tsx\0.png',
      'src/pages/..',
      null,
      123,
    ]) {
      assert.equal(normalize(unsafe), null, `Expected unsafe path ${JSON.stringify(unsafe)} to return null`);
    }
  });

  it('returns boolean status from regenerateCodegenFiles and gates manual regenerate + export (AUDIT-03)', () => {
    const sb = createManageSandbox();
    const m1 = buildValidManifest({ pageId: 'alpha', folderName: 'Alpha', routeIds: ['alpha'] });
    const m2 = buildValidManifest({ pageId: 'beta', folderName: 'Beta', routeIds: ['alpha'] }); // duplicate routeId

    sb.ctx.__m1 = m1;
    sb.ctx.__m2 = m2;
    sb.run(`
      session.files.set('src/pages/entry/Alpha/page.manifest.json', JSON.stringify(__m1));
      session.files.set('src/pages/entry/Alpha/Page.tsx', 'export default function Alpha() { return null; }');
      session.files.set('manage/secret.js', 'should-be-excluded');
      session.manifests = [__m1];
    `);

    sb.toasts.length = 0;
    sb.run('window.handleManualRegenerate()');
    assert.equal(sb.toasts.some((t) => t.type === 'success'), true);
    assert.equal(sb.toasts.some((t) => t.type === 'error'), false);

    // Export succeeds and excludes manage/
    sb.downloads.length = 0;
    sb.run('window.exportCleanZip()');
    assert.equal(sb.downloads.length, 1);
    assert.equal(
      sb.downloads[0].entries.some(([rel]) => rel.startsWith('manage/')),
      false,
      'manage/ must be excluded from exported ZIP',
    );

    // Introduce duplicate routeId collision -> regenerateCodegenFiles() returns false, no success toast, export aborted
    sb.toasts.length = 0;
    sb.downloads.length = 0;
    sb.run('session.manifests = [__m1, __m2];');
    assert.equal(sb.run<boolean>('regenerateCodegenFiles()'), false);

    sb.toasts.length = 0;
    sb.run('window.handleManualRegenerate()');
    assert.equal(sb.toasts.some((t) => t.type === 'error'), true);
    assert.equal(
      sb.toasts.some((t) => t.type === 'success'),
      false,
      'Must NOT emit false success toast when codegen fails',
    );

    sb.run('window.exportCleanZip()');
    assert.equal(sb.downloads.length, 0, 'exportCleanZip must abort when codegen fails');
  });

  it('rejects unsafe paths in installPageEntries and rolls back if codegen fails (AUDIT-03)', async () => {
    const sb = createManageSandbox();
    const validManifest = buildValidManifest({
      pageId: 'gamma-page',
      folderName: 'GammaPage',
      routeIds: ['gamma-route'],
    });
    const installPageEntries = sb.ctx.installPageEntries as (m: Map<string, unknown>) => Promise<void>;

    // 1. Unsafe traversal path rejected before mutating session.files
    sb.toasts.length = 0;
    const evilMap = new Map<string, unknown>([
      ['page.manifest.json', JSON.stringify(validManifest)],
      ['Page.tsx', 'export default function Gamma() { return null; }'],
      ['../../outside.ts', 'evil'],
    ]);
    await installPageEntries(evilMap);
    assert.equal(sb.run<number>('session.files.size'), 0);
    assert.equal(sb.toasts.some((t) => t.type === 'error' && t.html.includes('Unsafe path rejected')), true);

    // 2. Valid package installs cleanly
    sb.toasts.length = 0;
    const goodMap = new Map<string, unknown>([
      ['GammaPage/page.manifest.json', JSON.stringify(validManifest)],
      ['GammaPage/Page.tsx', 'export default function Gamma() { return null; }'],
    ]);
    await installPageEntries(goodMap);
    assert.equal(sb.run<boolean>("session.files.has('src/pages/entry/GammaPage/page.manifest.json')"), true);
    assert.equal(sb.run<boolean>("session.files.has('src/generated/pages.manifest.gen.ts')"), true);
    assert.equal(sb.toasts.some((t) => t.type === 'success'), true);

    // 3. Rollback when regenerateCodegenFiles() returns false during installPageEntries
    const deltaManifest = buildValidManifest({
      pageId: 'delta-page',
      folderName: 'DeltaPage',
      routeIds: ['delta-route'],
    });
    sb.toasts.length = 0;
    const prevAddedLen = sb.run<number>('session.added.length');
    sb.run(`
      const __origRegen = regenerateCodegenFiles;
      regenerateCodegenFiles = () => {
        showToast('error', 'Simulated codegen abort');
        return false;
      };
      globalThis.__restoreRegen = () => { regenerateCodegenFiles = __origRegen; };
    `);
    const deltaMap = new Map<string, unknown>([
      ['DeltaPage/page.manifest.json', JSON.stringify(deltaManifest)],
      ['DeltaPage/Page.tsx', 'export default function Delta() { return null; }'],
    ]);
    await installPageEntries(deltaMap);
    sb.run('globalThis.__restoreRegen()');
    assert.equal(sb.run<boolean>("session.files.has('src/pages/entry/DeltaPage/page.manifest.json')"), false);
    assert.equal(sb.run<boolean>("session.files.has('src/pages/entry/DeltaPage/Page.tsx')"), false);
    assert.equal(sb.run<number>('session.added.length'), prevAddedLen);
    assert.equal(sb.toasts.some((t) => t.type === 'success'), false);
  });

  it('validates preview iframe URLs and blocks javascript:/data:/protocol-relative URLs (AUDIT-03)', () => {
    const sb = createManageSandbox();
    const input = sb.elements.get('previewUrlInput')!;
    const frame = sb.elements.get('previewFrame')!;
    const loadPreview = sb.ctx.loadPreviewFrame as () => void;

    input.value = '/workspace';
    loadPreview();
    assert.equal(frame.src, '/workspace');

    input.value = 'https://example.pages.dev/demo';
    loadPreview();
    assert.equal(frame.src, 'https://example.pages.dev/demo');

    for (const blocked of [
      'javascript:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      '//evil.example.com/phish',
      'not-a-valid-url',
    ]) {
      const prevSrc: string = frame.src;
      sb.toasts.length = 0;
      input.value = blocked;
      loadPreview();
      assert.equal(frame.src, prevSrc, `Blocked URL "${blocked}" must not overwrite frame.src`);
      assert.equal(sb.toasts.some((t) => t.type === 'error'), true);
    }
  });

  it('catches corrupt ZIP errors in file input listeners and resets input value (AUDIT-03)', async () => {
    const sb = createManageSandbox();
    for (const inputId of ['projectZipInput', 'pageZipInput'] as const) {
      const inputEl = sb.elements.get(inputId)!;
      const listeners = inputEl.listeners.change || [];
      assert.equal(listeners.length, 1, `Expected 1 change listener on ${inputId}`);

      sb.toasts.length = 0;
      const fakeEvent = {
        target: {
          value: 'C:\\fakepath\\corrupt.zip',
          files: [
            {
              name: 'corrupt.zip',
              arrayBuffer: async () => new Uint8Array([1, 2, 3, 4]).buffer,
            },
          ],
        },
      };

      await listeners[0](fakeEvent);
      assert.equal(fakeEvent.target.value, '', `${inputId} must reset target.value in finally`);
      assert.equal(
        sb.toasts.some((t) => t.type === 'error'),
        true,
        `${inputId} must display an error toast when ZIP parsing fails`,
      );
    }
  });

  it('enforces ZIP bounds, decompressed size limits, and CRC-32 integrity in manage/zip.js (PROD-10)', async () => {
    const sb = createManageSandbox();
    const zip = sb.ctx.PageManagerZip as {
      writeZip: (entries: Array<[string, unknown]>) => Blob;
      readZip: (buf: ArrayBuffer) => Promise<Map<string, Uint8Array>>;
      decodeUtf8: (bytes: Uint8Array) => string;
    };

    // 1. Valid ZIP round-trip passes CRC-32 & bounds checks
    const validBlob = zip.writeZip([['hello.txt', 'Phase 02 ZIP OK']]);
    const validBuf = await validBlob.arrayBuffer();
    const extracted = await zip.readZip(validBuf);
    assert.equal(zip.decodeUtf8(extracted.get('hello.txt')!), 'Phase 02 ZIP OK');

    // 2. Flip 1 byte in file payload -> CRC-32 mismatch must throw
    const badCrcBytes = new Uint8Array(validBuf.slice(0));
    const payloadOffset = 30 + 'hello.txt'.length;
    badCrcBytes[payloadOffset] ^= 0xff;
    await assert.rejects(
      async () => {
        await zip.readZip(badCrcBytes.buffer);
      },
      /ZIP CRC-32 mismatch/,
    );

    // 3. Out-of-bounds central directory offset -> must throw bounds error
    const badCdBytes = new Uint8Array(validBuf.slice(0));
    const badCdView = new DataView(badCdBytes.buffer);
    const eocdOffset = badCdBytes.length - 22;
    badCdView.setUint32(eocdOffset + 16, badCdBytes.length + 500, true);
    await assert.rejects(
      async () => {
        await zip.readZip(badCdBytes.buffer);
      },
      /central directory out of bounds/,
    );

    // 4. Declared uncompressed size above 20 MB per-entry limit -> must throw size error
    const bombBytes = new Uint8Array(validBuf.slice(0));
    const bombView = new DataView(bombBytes.buffer);
    const cdOffset = bombView.getUint32(bombBytes.length - 22 + 16, true);
    bombView.setUint32(cdOffset + 24, 25 * 1024 * 1024, true);
    await assert.rejects(
      async () => {
        await zip.readZip(bombBytes.buffer);
      },
      /exceeds maximum size/,
    );
  });

  it('refuses deleting the last remaining entry or trg page in both confirmDeletePage and direct doDeletePage (AUDIT25-19)', () => {
    const sb = createManageSandbox();
    const soleEntry = buildValidManifest({
      pageId: 'sole-entry',
      group: 'entry',
      folderName: 'SoleEntry',
      routeIds: ['sole-entry'],
    });
    const soleTrg = buildValidManifest({
      pageId: 'sole-trg',
      group: 'trg',
      folderName: 'SoleTrg',
      routeIds: ['sole-trg'],
    });
    const secondTrg = buildValidManifest({
      pageId: 'extra-trg',
      group: 'trg',
      folderName: 'ExtraTrg',
      routeIds: ['extra-trg'],
    });

    sb.ctx.__soleEntry = soleEntry;
    sb.ctx.__soleTrg = soleTrg;
    sb.ctx.__secondTrg = secondTrg;
    sb.run(`
      session.files.set('src/pages/entry/SoleEntry/page.manifest.json', JSON.stringify(__soleEntry));
      session.files.set('src/pages/entry/SoleEntry/Page.tsx', 'export default function SoleEntry() { return null; }');
      session.files.set('src/pages/trg/SoleTrg/page.manifest.json', JSON.stringify(__soleTrg));
      session.files.set('src/pages/trg/SoleTrg/Page.tsx', 'export default function SoleTrg() { return null; }');
      parseManifestsFromSessionFiles();
    `);

    // 1. confirmDeletePage refuses last remaining entry page
    sb.toasts.length = 0;
    sb.run("window.confirmDeletePage('sole-entry')");
    assert.equal(
      sb.elements.get('deletePageModal')?.classList.contains('active') ?? false,
      false,
      'deletePageModal must not open for last remaining entry page',
    );
    assert.equal(
      sb.toasts.some((t) => t.type === 'error' && t.html.includes('last remaining entry page')),
      true,
    );

    // 2. Direct doDeletePage also refuses last remaining entry page
    sb.toasts.length = 0;
    sb.run("deleteTargetId = 'sole-entry'; window.doDeletePage();");
    assert.equal(
      sb.run<boolean>("session.files.has('src/pages/entry/SoleEntry/Page.tsx')"),
      true,
      'last remaining entry page files must stay intact',
    );
    assert.equal(sb.run<number>('session.removed.length'), 0);
    assert.equal(
      sb.toasts.some((t) => t.type === 'error' && t.html.includes('last remaining entry page')),
      true,
    );

    // 3. Direct doDeletePage also refuses last remaining trg page
    sb.toasts.length = 0;
    sb.run("deleteTargetId = 'sole-trg'; window.doDeletePage();");
    assert.equal(
      sb.run<boolean>("session.files.has('src/pages/trg/SoleTrg/Page.tsx')"),
      true,
      'last remaining trg page files must stay intact',
    );
    assert.equal(sb.run<number>('session.removed.length'), 0);
    assert.equal(
      sb.toasts.some((t) => t.type === 'error' && t.html.includes('last remaining trg page')),
      true,
    );

    // 4. Adding a second trg page allows deleting one trg page cleanly
    sb.toasts.length = 0;
    sb.run(`
      session.files.set('src/pages/trg/ExtraTrg/page.manifest.json', JSON.stringify(__secondTrg));
      session.files.set('src/pages/trg/ExtraTrg/Page.tsx', 'export default function ExtraTrg() { return null; }');
      parseManifestsFromSessionFiles();
      window.confirmDeletePage('extra-trg');
      window.doDeletePage();
    `);
    assert.equal(
      sb.run<boolean>("session.files.has('src/pages/trg/ExtraTrg/Page.tsx')"),
      false,
    );
    assert.equal(
      sb.run<boolean>("session.files.has('src/pages/trg/SoleTrg/Page.tsx')"),
      true,
    );
    assert.equal(sb.toasts.some((t) => t.type === 'success'), true);
  });

  it('rejects forbidden prototype keys inside applyFlatEdit JSON arrays (AUDIT20-16)', () => {
    const sb = createManageSandbox();
    const m = buildValidManifest({
      pageId: 'arr-page',
      folderName: 'ArrPage',
      routeIds: ['arr-page'],
      config: {
        pageId: 'arr-page',
        tags: ['initial'],
      },
    });
    sb.ctx.__m = m;
    sb.run(`
      session.manifests = [__m];
      window.openPageDetail('arr-page');
    `);

    const tagsIdx = sb.run<number>("detailFlatRows.findIndex((r) => r.key === 'tags')");
    assert.ok(tagsIdx >= 0);

    // Attempt __proto__ injection inside JSON array
    sb.toasts.length = 0;
    const protoOk = sb.run<boolean>(
      `applyFlatEdit(${tagsIdx}, '[{"__proto__":{"polluted":true}}]')`,
    );
    assert.equal(protoOk, false);
    assert.equal(
      sb.toasts.some((t) => t.type === 'error' && t.html.includes('forbidden prototype key')),
      true,
    );
    assert.deepEqual(sb.run(`detailFlatRows[${tagsIdx}].value`), ['initial']);

    // Attempt constructor key inside JSON array
    sb.toasts.length = 0;
    const ctorOk = sb.run<boolean>(
      `applyFlatEdit(${tagsIdx}, '[{"constructor":{"prototype":{}}}]')`,
    );
    assert.equal(ctorOk, false);
    assert.deepEqual(sb.run(`detailFlatRows[${tagsIdx}].value`), ['initial']);

    // Valid array still succeeds
    const validOk = sb.run<boolean>(`applyFlatEdit(${tagsIdx}, '["updated","safe"]')`);
    assert.equal(validOk, true);
    assert.deepEqual(sb.run(`detailFlatRows[${tagsIdx}].value`), ['updated', 'safe']);
  });

  it('defers URL.revokeObjectURL during exportCleanZip using setTimeout (AUDIT20-16)', () => {
    const sb = createManageSandbox();
    const m = buildValidManifest({ pageId: 'exp-page', folderName: 'ExpPage', routeIds: ['exp-page'] });
    const scheduled: Array<{ fn: () => void; ms: number }> = [];
    const revokedUrls: string[] = [];

    const urlObj = sb.ctx.URL as { revokeObjectURL: (u: string) => void };
    urlObj.revokeObjectURL = (u: string) => {
      revokedUrls.push(u);
    };
    sb.ctx.setTimeout = (fn: () => void, ms: number) => {
      scheduled.push({ fn, ms });
      return scheduled.length;
    };

    sb.ctx.__exp = m;
    sb.run(`
      session.files.set('src/pages/entry/ExpPage/page.manifest.json', JSON.stringify(__exp));
      session.files.set('src/pages/entry/ExpPage/Page.tsx', 'export default function Exp() { return null; }');
      session.manifests = [__exp];
      window.exportCleanZip();
    `);

    // Must NOT revoke synchronously before browser reads the blob
    assert.equal(revokedUrls.length, 0);
    const revokeTimer = scheduled.find((t) => t.ms === 1000);
    assert.ok(revokeTimer, 'Expected URL.revokeObjectURL to be scheduled with 1000ms delay');
    revokeTimer.fn();
    assert.deepEqual(revokedUrls, ['blob:mock-export']);
  });

  it('excludes admin/node_modules/ and admin/dist/ from shouldExcludePath and exportCleanZip (AUDIT26-13)', () => {
    const sb = createManageSandbox();
    const shouldExclude = sb.ctx.shouldExcludePath as (p: string) => boolean;

    assert.equal(shouldExclude('admin/node_modules/react/index.js'), true);
    assert.equal(shouldExclude('admin/dist/index.html'), true);
    assert.equal(shouldExclude('\\admin\\dist\\assets\\main.js'), true);
    assert.equal(shouldExclude('admin/src/App.tsx'), false);
    assert.equal(shouldExclude('admin/package.json'), false);

    const m = buildValidManifest({ pageId: 'clean-zip-page', folderName: 'CleanZipPage', routeIds: ['clean-zip-page'] });
    sb.ctx.__clean = m;
    sb.run(`
      session.files.set('src/pages/entry/CleanZipPage/page.manifest.json', JSON.stringify(__clean));
      session.files.set('src/pages/entry/CleanZipPage/Page.tsx', 'export default function CleanZipPage() { return null; }');
      session.files.set('admin/src/App.tsx', 'export default function Admin() { return null; }');
      session.files.set('admin/node_modules/pkg/index.js', 'heavy-dep');
      session.files.set('admin/dist/index.html', '<html>built</html>');
      session.manifests = [__clean];
      window.exportCleanZip();
    `);

    assert.equal(sb.downloads.length, 1);
    const exportedNames = sb.downloads[0].entries.map(([rel]) => rel);
    assert.equal(exportedNames.includes('admin/src/App.tsx'), true);
    assert.equal(exportedNames.some((p) => p.startsWith('admin/node_modules/')), false);
    assert.equal(exportedNames.some((p) => p.startsWith('admin/dist/')), false);
  });

  it('supports editing manifest meta fields with schema validation, marks core files read-only, and renders health parity (Phase 04 BUG-12)', async () => {
    const sb = createManageSandbox();
    const m = buildValidManifest({
      pageId: 'meta-edit-page',
      folderName: 'MetaEditPage',
      routeIds: ['meta-edit-route'],
    });
    sb.ctx.__m = m;
    sb.run(`
      session.files.set('src/pages/entry/MetaEditPage/page.manifest.json', JSON.stringify(__m));
      session.files.set('src/pages/entry/MetaEditPage/Page.tsx', 'export default function MetaEdit() { return null; }');
      parseManifestsFromSessionFiles();
      renderAll();
    `);

    // 1. Core reference files display accurate read-only badges instead of misleading synced badges
    const cfgHtml = sb.elements.get('configTableBody')?.innerHTML ?? '';
    assert.match(cfgHtml, /src\/App\.Config\.ts/);
    assert.match(cfgHtml, /Core \(Read-only ref\)/);
    assert.match(cfgHtml, />read-only<\/span>/);

    // 2. Opening Page Detail allows updating meta fields and rejects invalid blank meta.title
    sb.run(`
      window.openPageDetail('meta-edit-page');
      window.updateMetaDraftField('title', '   ');
    `);
    sb.toasts.length = 0;
    sb.run('window.commitPageDetail()');
    assert.equal(sb.toasts.some((t) => t.type === 'error' && t.html.includes('meta.title')), true);
    assert.equal(sb.elements.get('pageDetailModal')?.classList.contains('active'), true);
    assert.equal(sb.run<string>('session.manifests[0].meta.title'), 'Sample Entry');

    // 3. Valid meta edit saves into manifest, session.files, and regenerated codegen
    sb.toasts.length = 0;
    sb.run(`
      window.updateMetaDraftField('title', 'Updated Title');
      window.updateMetaDraftField('category', 'Updated Category');
      window.commitPageDetail();
    `);
    assert.equal(sb.toasts.some((t) => t.type === 'success'), true);
    assert.equal(sb.run<string>('session.manifests[0].meta.title'), 'Updated Title');
    assert.equal(sb.run<string>('session.manifests[0].meta.category'), 'Updated Category');
    assert.match(
      sb.run<string>("session.generatedMeta ?? session.files.get('src/generated/pages.manifest.gen.ts')"),
      /Updated Title/,
    );

    // 4. loadLiveDevRuntimeStatus handles health payload without undefined runtime field
    const sbLive = createManageSandbox();
    sbLive.ctx.fetch = async (url: string) => {
      if (url === '/api/health') {
        return {
          ok: true,
          json: async () => ({
            ok: true,
            service: 'messenger-clone-api',
            storageMode: 'sqlite',
            storageHealthy: true,
          }),
        };
      }
      return {
        ok: true,
        json: async () => ({
          config: { pages: { a: {}, b: {} } },
        }),
      };
    };
    const loadLive = sbLive.ctx.loadLiveDevRuntimeStatus as () => Promise<void>;
    await loadLive();
    const badge = sbLive.elements.get('liveRuntimeMeta')?.textContent ?? '';
    assert.equal(badge.includes('undefined'), false);
    assert.match(badge, /messenger-clone-api · sqlite · 2 pages/);
  });

  it('excludes .dev.vars, .env* secrets (preserving .env.example), coverage/, build/, .DS_Store, and sets standalone · cloudflare-pages status on root deploy (CLOUDFLARE-DEPLOY Phase 02 CF-03 & CF-06)', async () => {
    const sb = createManageSandbox('/manage/');
    const shouldExclude = sb.ctx.shouldExcludePath as (p: string) => boolean;

    // CF-03: Secret & artifact exclusions
    assert.equal(shouldExclude('.dev.vars'), true);
    assert.equal(shouldExclude('.env'), true);
    assert.equal(shouldExclude('.env.local'), true);
    assert.equal(shouldExclude('.env.production'), true);
    assert.equal(shouldExclude('admin/.env.local'), true);
    assert.equal(shouldExclude('coverage/lcov.info'), true);
    assert.equal(shouldExclude('build/bundle.js'), true);
    assert.equal(shouldExclude('.DS_Store'), true);
    assert.equal(shouldExclude('src/.DS_Store'), true);
    assert.equal(shouldExclude('npm-debug.log'), true);
    assert.equal(shouldExclude('wrangler.toml'), true);
    assert.equal(shouldExclude('admin/wrangler.toml'), true);

    // Non-secret templates must be preserved
    assert.equal(shouldExclude('.env.example'), false);
    assert.equal(shouldExclude('admin/.env.example'), false);
    assert.equal(shouldExclude('wrangler.template.toml'), false);
    assert.equal(shouldExclude('admin/wrangler.template.toml'), false);

    const m = buildValidManifest({
      pageId: 'secret-filter-page',
      folderName: 'SecretFilterPage',
      routeIds: ['secret-filter-page'],
    });
    sb.ctx.__sf = m;
    sb.run(`
      session.files.set('src/pages/entry/SecretFilterPage/page.manifest.json', JSON.stringify(__sf));
      session.files.set('src/pages/entry/SecretFilterPage/Page.tsx', 'export default function SecretFilterPage() { return null; }');
      session.files.set('.env.example', 'PORT=3000');
      session.files.set('admin/.env.example', 'VITE_API_BASE_URL=');
      session.files.set('wrangler.template.toml', 'name = "messenger-clone"');
      session.files.set('wrangler.toml', 'name = "messenger-clone"');
      session.files.set('admin/wrangler.toml', 'name = "messenger-clone-admin"');
      session.files.set('.dev.vars', 'API_AUTH_TOKEN=super-secret');
      session.files.set('.env.production', 'API_AUTH_TOKEN=prod-secret');
      session.files.set('coverage/index.html', '<html>coverage</html>');
      session.manifests = [__sf];
      window.exportCleanZip();
    `);
    assert.equal(sb.downloads.length, 1);
    const exportedPaths = sb.downloads[0].entries.map(([rel]) => rel);
    assert.equal(exportedPaths.includes('.env.example'), true);
    assert.equal(exportedPaths.includes('admin/.env.example'), true);
    assert.equal(exportedPaths.includes('wrangler.template.toml'), true);
    assert.equal(exportedPaths.includes('wrangler.toml'), false);
    assert.equal(exportedPaths.includes('admin/wrangler.toml'), false);
    assert.equal(exportedPaths.includes('.dev.vars'), false);
    assert.equal(exportedPaths.includes('.env.production'), false);
    assert.equal(exportedPaths.some((p) => p.startsWith('coverage/')), false);

    // CF-06: Standalone Cloudflare Pages root '/' sets status badge without probing /api/health
    let fetchCalls = 0;
    const sbStandalone = createManageSandbox('/');
    sbStandalone.ctx.fetch = async () => {
      fetchCalls += 1;
      throw new Error('Should not fetch /api/health in standalone mode');
    };
    const loadStandalone = sbStandalone.ctx
      .loadLiveDevRuntimeStatus as () => Promise<void>;
    await loadStandalone();
    assert.equal(fetchCalls, 0);
    assert.equal(
      sbStandalone.elements.get('liveRuntimeMeta')?.textContent,
      'standalone · cloudflare-pages'
    );

    // CF-06 & CF-AUDIT-04: manage/wrangler.template.toml (no tracked wrangler.toml), manage/_headers, manage/package.json, manage/index.html parity
    assert.equal(
      fs.existsSync(path.resolve(process.cwd(), 'manage/wrangler.toml')),
      false,
      'manage/wrangler.toml must stay gitignored so Cloudflare Pages Pre-build stays in Dashboard mode'
    );
    const manageWrangler = fs.readFileSync(
      path.resolve(process.cwd(), 'manage/wrangler.template.toml'),
      'utf8'
    );
    assert.match(manageWrangler, /compatibility_date\s*=\s*"2026-11-29"/);

    const managePkg = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'manage/package.json'), 'utf8')
    ) as { scripts: Record<string, string> };
    assert.equal(
      managePkg.scripts['cf:dev'],
      'npx wrangler pages dev . --port 3002'
    );
    assert.equal(
      managePkg.scripts.deploy,
      'npx wrangler pages deploy . --project-name page-manager'
    );

    const manageHeaders = fs.readFileSync(
      path.resolve(process.cwd(), 'manage/_headers'),
      'utf8'
    );
    assert.match(manageHeaders, /Permissions-Policy:/);
    assert.match(manageHeaders, /^\/\s*\n\s*Cache-Control:\s*no-store/m);
    assert.match(
      manageHeaders,
      /^\/index\.html\s*\n\s*Cache-Control:\s*no-store/m
    );
    assert.match(manageHeaders, /^\/app\.js\s*\n\s*Cache-Control:\s*public/m);

    const manageHtml = fs.readFileSync(
      path.resolve(process.cwd(), 'manage/index.html'),
      'utf8'
    );
    assert.match(manageHtml, /<meta\s+name="description"/);
    assert.match(manageHtml, /<link\s+rel="icon"\s+type="image\/svg\+xml"/);
    assert.match(manageHtml, /\.dev\.vars/);
  });
});





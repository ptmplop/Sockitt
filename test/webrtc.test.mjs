import assert from 'node:assert/strict';
import { test, before } from 'node:test';
import { build } from 'esbuild';

let lib;

before(async () => {
  const result = await build({
    stdin: {
      contents:
        "export * from './src/shared/webrtc'; export { sanitizeConfig } from './src/shared/state'; export { CONFIG_VERSION, defaultSettings } from './src/shared/types';",
      resolveDir: new URL('..', import.meta.url).pathname,
      loader: 'ts',
    },
    bundle: true,
    format: 'esm',
    write: false,
  });
  lib = await import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].text).toString('base64'));
});

const PROXY = { kind: 'proxy', id: 'px', name: 'Jumpbox', color: '#46c9e5', scheme: 'socks5', host: '127.0.0.1', port: 1080, bypass: [] };
const rule = (id, targetId, enabled = true) => ({ id, enabled, type: 'hostWildcard', pattern: `*.${id}.test`, targetId });
const sw = (id, rules, defaultTargetId = 'direct') => ({ kind: 'switch', id, name: id, color: '#ffb020', rules, defaultTargetId });
const alias = (id, targetId) => ({ kind: 'virtual', id, name: id, color: '#6d5dfc', targetId });
const list = (id, matchTargetId, defaultTargetId = 'direct') => ({
  kind: 'rulelist', id, name: id, color: '#84cc16', format: 'autoproxy', url: '', updateIntervalH: 0, matchTargetId, defaultTargetId, text: '||example.com',
});
const cfg = (profiles, on = true, activeId = 'px') => ({
  version: 5, rev: 1, activeId, profiles, settings: { webrtcProtect: on },
});

/* ---------------- reachesProxy ---------------- */

test('Direct, System and a missing profile reach no proxy', () => {
  const c = cfg([PROXY]);
  assert.equal(lib.reachesProxy(c, 'direct'), false);
  assert.equal(lib.reachesProxy(c, 'system'), false);
  assert.equal(lib.reachesProxy(c, 'gone'), false);
});

test('a proxy profile reaches itself', () => {
  assert.equal(lib.reachesProxy(cfg([PROXY]), 'px'), true);
});

test('an auto switch reaches a proxy through an enabled rule or its default, never a disabled rule', () => {
  const c = cfg([PROXY, sw('a', [rule('r1', 'px')]), sw('b', [], 'px'), sw('c', [rule('r1', 'px', false)]), sw('d', [rule('r1', 'direct')])]);
  assert.equal(lib.reachesProxy(c, 'a'), true);
  assert.equal(lib.reachesProxy(c, 'b'), true);
  assert.equal(lib.reachesProxy(c, 'c'), false, 'disabled rule is skipped, as the compiler skips it');
  assert.equal(lib.reachesProxy(c, 'd'), false, 'all-direct switch');
});

test('aliases, rule lists and nested switches are followed', () => {
  const c = cfg([PROXY, alias('al', 'px'), alias('ad', 'direct'), list('rl', 'px'), list('rd', 'direct', 'direct'), sw('outer', [rule('r', 'inner')]), sw('inner', [], 'al')]);
  assert.equal(lib.reachesProxy(c, 'al'), true);
  assert.equal(lib.reachesProxy(c, 'ad'), false);
  assert.equal(lib.reachesProxy(c, 'rl'), true);
  assert.equal(lib.reachesProxy(c, 'rd'), false);
  assert.equal(lib.reachesProxy(c, 'outer'), true);
});

test('a cycle with no proxy in it terminates and answers false', () => {
  const c = cfg([sw('x', [rule('r', 'y')]), sw('y', [], 'x'), alias('v1', 'v2'), alias('v2', 'v1')]);
  assert.equal(lib.reachesProxy(c, 'x'), false);
  assert.equal(lib.reachesProxy(c, 'v1'), false);
});

test('a dangling target counts as direct', () => {
  assert.equal(lib.reachesProxy(cfg([sw('s', [rule('r', 'nowhere')])]), 's'), false);
});

test('overrides count only on a switch root - the only kind the PAC compiler puts them into', () => {
  const c = cfg([PROXY, sw('s', [rule('r', 'direct')]), alias('ad', 'direct')]);
  const temps = [rule('ov', 'px')];
  assert.equal(lib.reachesProxy(c, 's', temps), true, 'override to a proxy on an all-direct switch');
  assert.equal(lib.reachesProxy(c, 's', [rule('ov', 'px', false)]), false, 'disabled override');
  assert.equal(lib.reachesProxy(c, 'ad', temps), false, 'an alias root ignores overrides');
  assert.equal(lib.reachesProxy(c, 'direct', temps), false, 'Direct ignores overrides');
});

/* ---------------- wantsProtection ---------------- */

test('protection needs the setting, a proxied mode and a reachable proxy', () => {
  const c = cfg([PROXY, sw('d', [rule('r', 'direct')])]);
  assert.equal(lib.wantsProtection(c, 'px', 'fixed_servers'), true);
  assert.equal(lib.wantsProtection(c, 'px', 'pac_script'), true);
  assert.equal(lib.wantsProtection(cfg([PROXY], false), 'px', 'fixed_servers'), false, 'setting off');
  assert.equal(lib.wantsProtection(c, 'px', 'direct'), false, 'applied as direct');
  assert.equal(lib.wantsProtection(c, 'px', 'system'), false, 'applied as system');
  assert.equal(lib.wantsProtection(c, 'd', 'pac_script'), false, 'PAC that only ever says DIRECT');
  assert.equal(lib.wantsProtection(c, 'd', 'pac_script', [rule('ov', 'px')]), true, 'an override makes it proxy');
});

/* ---------------- config schema ---------------- */

test('the setting defaults off, survives sanitizing, and bumped the schema to 5', () => {
  assert.equal(lib.defaultSettings().webrtcProtect, false);
  assert.equal(lib.CONFIG_VERSION, 5);
  const on = lib.sanitizeConfig({ version: 5, rev: 1, activeId: 'system', profiles: [], settings: { webrtcProtect: true } });
  assert.equal(on.settings.webrtcProtect, true);
  assert.equal(on.version, 5);
  const junk = lib.sanitizeConfig({ version: 5, rev: 1, activeId: 'system', profiles: [], settings: { webrtcProtect: 'yes' } });
  assert.equal(junk.settings.webrtcProtect, false, 'a non-boolean falls back to the default');
  const old = lib.sanitizeConfig({ version: 4, rev: 1, activeId: 'system', profiles: [], settings: {} });
  assert.equal(old.settings.webrtcProtect, false, 'a v4 config gains the field, off');
});

/* ---------------- asWebrtcState ---------------- */

test('asWebrtcState rejects junk and keeps only typed fields', () => {
  assert.equal(lib.asWebrtcState(null), null);
  assert.equal(lib.asWebrtcState({}), null, 'no regular reading');
  const s = lib.asWebrtcState({ on: true, granted: true, regular: { want: true, value: 'x', level: 7 }, incognito: 'nope', at: 5 });
  assert.deepEqual(s, { on: true, granted: true, regular: { want: true, value: 'x', level: undefined, error: undefined }, incognito: null, at: 5 });
});

/* ---------------- webrtcVerdict ---------------- */

const P = 'disable_non_proxied_udp';
const state = (regular, incognito = null) => ({ on: true, granted: true, regular, incognito, at: 1 });

test('nothing to say while the setting is off, or before the worker has reported', () => {
  assert.equal(lib.webrtcVerdict(state({ want: true, value: P, level: 'controlled_by_this_extension' }), false, true), null);
  assert.equal(lib.webrtcVerdict(null, true, true), null);
  assert.equal(lib.webrtcVerdict({ ...state({ want: true }), on: false }, true, true), null, 'a report from before the switch-on');
});

test('a missing grant is a warning, whatever the worker last said', () => {
  const v = lib.webrtcVerdict(state({ want: true, value: P, level: 'controlled_by_this_extension' }), true, false);
  assert.equal(v.tone, 'warn');
  assert.equal(v.word, 'Waiting for your OK');
});

test('in force only when Chrome reads back the protecting value', () => {
  const mine = lib.webrtcVerdict(state({ want: true, value: P, level: 'controlled_by_this_extension' }), true, true);
  assert.deepEqual([mine.tone, mine.word, mine.overruled], ['good', 'In force', false]);
  const theirs = lib.webrtcVerdict(state({ want: true, value: P, level: 'controlled_by_other_extensions' }), true, true);
  assert.deepEqual([theirs.tone, theirs.word], ['good', 'In force']);
  assert.match(theirs.text, /another extension/);
  const policy = lib.webrtcVerdict(state({ want: true, value: P, level: 'not_controllable' }), true, true);
  assert.match(policy.text, /policy/);
});

test('standing by when nothing is proxied', () => {
  const v = lib.webrtcVerdict(state({ want: false, value: 'default', level: 'controllable_by_this_extension' }), true, true);
  assert.deepEqual([v.tone, v.word, v.overruled], ['info', 'Standing by', false]);
});

test('overruled by a newer extension or a policy holding a weaker value', () => {
  const ext = lib.webrtcVerdict(state({ want: true, value: 'default', level: 'controlled_by_other_extensions' }), true, true);
  assert.deepEqual([ext.tone, ext.word, ext.overruled], ['warn', 'Overruled', true]);
  const pol = lib.webrtcVerdict(state({ want: true, value: 'default', level: 'not_controllable' }), true, true);
  assert.deepEqual([pol.tone, pol.word, pol.overruled], ['warn', 'Locked by policy', true]);
});

test('not applied names Chrome’s refusal', () => {
  const v = lib.webrtcVerdict(state({ want: true, value: 'default', level: 'controllable_by_this_extension', error: 'nope' }), true, true);
  assert.equal(v.word, 'Not applied');
  assert.match(v.text, /nope/);
});

test('an incognito scope that differs is named, and a warning there wins the tone', () => {
  const calm = lib.webrtcVerdict(
    state({ want: false, value: 'default', level: 'controllable_by_this_extension' }, { want: true, value: P, level: 'controlled_by_this_extension' }),
    true,
    true
  );
  assert.equal(calm.word, 'Standing by');
  assert.equal(calm.tone, 'info', 'the word is regular’s, and so is a calm tone');
  assert.match(calm.text, /In incognito windows: in force, WebRTC sends nothing around the proxy there\.$/);
  const warn = lib.webrtcVerdict(
    state({ want: true, value: P, level: 'controlled_by_this_extension' }, { want: true, value: 'default', level: 'controlled_by_other_extensions' }),
    true,
    true
  );
  assert.equal(warn.tone, 'warn');
  assert.equal(warn.overruled, true);
  assert.match(warn.text, /In incognito windows: overruled, another extension holds the setting there\.$/);
  const same = lib.webrtcVerdict(
    state({ want: true, value: P, level: 'controlled_by_this_extension' }, { want: true, value: P, level: 'controlled_by_this_extension' }),
    true,
    true
  );
  assert.doesNotMatch(same.text, /incognito/, 'identical scopes are said once');
});

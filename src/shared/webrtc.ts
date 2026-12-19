import { Config, DIRECT, SYSTEM, SwitchRule, profileById } from './types';

/**
 * WebRTC protection: while traffic goes through a proxy, keep WebRTC from
 * telling pages the address the proxy is hiding.
 *
 * Why it is needed at all: Chrome's proxy carries TCP only. WebRTC finds its
 * public address with a UDP request to a STUN server sent straight out of the
 * machine, so a page behind a SOCKS5 or HTTP proxy can learn the real address
 * with a dozen lines of script - the "WebRTC leak" IP-check sites report.
 * Chrome's one switch for it is chrome.privacy.network.webRTCIPHandlingPolicy:
 * `disable_non_proxied_udp` stops WebRTC using UDP except through a proxy that
 * carries it, and none of Chrome's do, so no address is handed out at all.
 *
 * Measured in Chromium 156 (2026-12-19), with a live SOCKS5 proxy that exits
 * from a different address than the machine:
 * - with the policy, ICE gathering yields no candidates at all, through a
 *   fixed_servers proxy and a PAC script alike; cleared, it yields the
 *   machine's own address as a server-reflexive candidate;
 * - a new RTCPeerConnection in a page that was already open obeys a change
 *   straight away, no reload needed;
 * - the worker can use chrome.privacy the moment the grant lands;
 * - precedence is the proxy's: the most recently installed extension that sets
 *   it wins, a loser's set() resolves without error and changes nothing, and
 *   disabling the winner puts the loser's stored value back;
 * - a regular-scope value is inherited by incognito until an incognito value is
 *   set; setting one needs incognito access (clearing does not);
 * - REVOKING the grant leaves the value in force and makes it unclearable: the
 *   extension can neither read nor clear it afterwards. Only disabling or
 *   removing the extension drops it. Chrome's own extension page offers no way
 *   to revoke an optional API permission, so the only thing that could is
 *   Sockitt calling permissions.remove - which it must never do for this one.
 */

/** The optional grant behind WebRTC protection. Chrome shows it as "Change your privacy-related settings". */
export const WEBRTC_PERMS: chrome.permissions.Permissions = { permissions: ['privacy'] };

/** The value Sockitt sets while protecting. */
export const PROTECT_POLICY = 'disable_non_proxied_udp';

/**
 * What the worker last applied and read back, for the pages to show.
 * Session storage, like CONTROL_KEY: the worker is the only chrome.privacy
 * writer, and a reading is meaningless after a restart, when it is redone.
 */
export const WEBRTC_KEY = 'sockitt-webrtc';

/**
 * Whether the route starting at `activeId` can send anything through a proxy.
 *
 * Follows the references the PAC compiler follows: a switch's enabled rules and
 * its default, a rule list's two targets, an alias's target, and - only when
 * the root is a switch, the one kind the compiler puts them into - this scope's
 * temporary overrides. It answers for the route as configured rather than for
 * one request, so a rule that only fires on weekdays still counts: the policy
 * is one browser-wide value, not a per-page one, and a route that may proxy
 * any page has to be protected for all of them.
 */
export function reachesProxy(config: Config, activeId: string, tempRules: SwitchRule[] = []): boolean {
  if (activeId === DIRECT || activeId === SYSTEM) return false;
  const root = profileById(config, activeId);
  if (!root) return false; // applied as System
  const seen = new Set<string>();
  const stack: string[] = [root.id];
  if (root.kind === 'switch') for (const r of tempRules) if (r.enabled) stack.push(r.targetId);
  while (stack.length) {
    const id = stack.pop() as string;
    if (id === DIRECT || seen.has(id)) continue;
    seen.add(id);
    const p = profileById(config, id);
    if (!p) continue; // dangling: the compiler routes it DIRECT
    switch (p.kind) {
      case 'proxy':
        return true;
      case 'virtual':
        stack.push(p.targetId);
        break;
      case 'switch':
        for (const r of p.rules) if (r.enabled) stack.push(r.targetId);
        stack.push(p.defaultTargetId);
        break;
      case 'rulelist':
        stack.push(p.matchTargetId, p.defaultTargetId);
        break;
    }
  }
  return false;
}

/**
 * Whether a scope should be protected, given the proxy value about to be
 * applied for it. Keyed on that value as well as on the route: an alias of
 * Direct, or a profile whose target is gone, is applied as Direct or System
 * whatever it is called, and System leaves routing to the operating system,
 * which Sockitt cannot see into - so none of them get protection.
 */
export function wantsProtection(
  config: Config,
  activeId: string,
  mode: string | undefined,
  tempRules: SwitchRule[] = []
): boolean {
  if (!config.settings.webrtcProtect) return false;
  if (mode === 'direct' || mode === 'system') return false;
  return reachesProxy(config, activeId, tempRules);
}

/** One scope's wish and what Chrome reports for it afterwards. */
export interface ScopeReading {
  want: boolean;
  value?: string;
  /** chrome.types.ChromeSetting levelOfControl. */
  level?: string;
  error?: string;
}

export interface WebrtcState {
  /** The setting, as the apply saw it. */
  on: boolean;
  /** Whether the "privacy" grant was there. */
  granted: boolean;
  regular: ScopeReading;
  /** Present only while incognito windows run a profile of their own. */
  incognito: ScopeReading | null;
  at: number;
}

export function asWebrtcState(v: unknown): WebrtcState | null {
  if (typeof v !== 'object' || v === null) return null;
  const o = v as Record<string, unknown>;
  const reading = (r: unknown): ScopeReading | null => {
    if (typeof r !== 'object' || r === null) return null;
    const x = r as Record<string, unknown>;
    return {
      want: x.want === true,
      value: typeof x.value === 'string' ? x.value : undefined,
      level: typeof x.level === 'string' ? x.level : undefined,
      error: typeof x.error === 'string' ? x.error : undefined,
    };
  };
  const regular = reading(o.regular);
  if (!regular) return null;
  return {
    on: o.on === true,
    granted: o.granted === true,
    regular,
    incognito: reading(o.incognito),
    at: typeof o.at === 'number' ? o.at : 0,
  };
}

export type WebrtcTone = 'good' | 'warn' | 'info';

/** What the Settings row says under the toggle. */
export interface WebrtcVerdict {
  tone: WebrtcTone;
  /** The status word, shown with its icon. */
  word: string;
  text: string;
  /** Protection is wanted but something else decides the value: worth listing under Needs attention. */
  overruled: boolean;
}

/** `short` is the clause used for incognito when it differs from the regular scope. */
type ScopeWord = { tone: WebrtcTone; word: string; text: string; short: string; overruled: boolean };

function scopeWord(r: ScopeReading): ScopeWord {
  if (!r.want) {
    return {
      tone: 'info',
      word: 'Standing by',
      text: 'nothing goes through a proxy right now, so WebRTC is left as the browser has it. It switches on with the next route that uses a proxy.',
      short: 'nothing there goes through a proxy.',
      overruled: false,
    };
  }
  if (r.value === PROTECT_POLICY) {
    if (r.level === 'controlled_by_this_extension') {
      return {
        tone: 'good',
        word: 'In force',
        text: 'WebRTC sends nothing around the proxy, so pages see the proxy’s address and not yours.',
        short: 'WebRTC sends nothing around the proxy there.',
        overruled: false,
      };
    }
    return {
      tone: 'good',
      word: 'In force',
      text:
        r.level === 'not_controllable'
          ? 'your browser’s policy already keeps WebRTC inside the proxy.'
          : 'another extension already keeps WebRTC inside the proxy, with the same effect.',
      short: r.level === 'not_controllable' ? 'kept inside the proxy by your browser’s policy.' : 'kept inside the proxy by another extension.',
      overruled: false,
    };
  }
  if (r.level === 'controlled_by_other_extensions') {
    return {
      tone: 'warn',
      word: 'Overruled',
      text: 'another extension holds the WebRTC setting. Chrome gives it to the most recently installed one, so nothing Sockitt does can win. Turn that extension’s WebRTC option off, or disable it, and Sockitt’s comes back by itself.',
      short: 'another extension holds the setting there.',
      overruled: true,
    };
  }
  if (r.level === 'not_controllable') {
    return {
      tone: 'warn',
      word: 'Locked by policy',
      text: 'your browser’s policy fixes the WebRTC setting, so no extension can change it.',
      short: 'your browser’s policy fixes it there.',
      overruled: true,
    };
  }
  return {
    tone: 'warn',
    word: 'Not applied',
    text: r.error ? `Chrome refused it: ${r.error}` : 'Chrome has not confirmed it yet.',
    short: r.error ? `Chrome refused it: ${r.error}` : 'Chrome has not confirmed it yet.',
    overruled: false,
  };
}

/**
 * The Settings row's status line. Null when there is nothing to say: the
 * setting is off, or the worker has not reported yet (it does on every apply,
 * which the toggle itself triggers).
 */
export function webrtcVerdict(state: WebrtcState | null, on: boolean, granted: boolean | null): WebrtcVerdict | null {
  if (!on) return null;
  if (granted === false) {
    return {
      tone: 'warn',
      word: 'Waiting for your OK',
      text: 'Chrome has not let Sockitt change the WebRTC setting, so pages behind a proxy can still learn your address.',
      overruled: false,
    };
  }
  if (!state || !state.on || !state.granted) return null;
  const reg = scopeWord(state.regular);
  const inc = state.incognito ? scopeWord(state.incognito) : null;
  if (!inc || (inc.word === reg.word && inc.text === reg.text)) {
    return { tone: reg.tone, word: reg.word, text: reg.text, overruled: reg.overruled };
  }
  // Incognito runs its own profile and came out differently: say both, regular
  // first. The word is the regular scope's, and so is the tone, unless either
  // is a warning - a problem in incognito must not hide behind a calm word.
  const tone: WebrtcTone = reg.tone === 'warn' || inc.tone === 'warn' ? 'warn' : reg.tone;
  return {
    tone,
    word: reg.word,
    text: `${reg.text} In incognito windows: ${inc.word.toLowerCase()}, ${inc.short}`,
    overruled: reg.overruled || inc.overruled,
  };
}

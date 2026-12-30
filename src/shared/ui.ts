/** Tiny DOM helper — the whole "framework". */
type Child = Node | string | null | undefined | false;

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<Omit<HTMLElementTagNameMap[K], 'style' | 'children'>> & {
    class?: string;
    style?: Partial<CSSStyleDeclaration>;
    dataset?: Record<string, string>;
  } = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  const { class: cls, style, dataset, ...rest } = props;
  if (cls) node.className = cls;
  if (style) Object.assign(node.style, style);
  if (dataset) Object.assign(node.dataset, dataset);
  Object.assign(node, rest);
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(child));
  }
  return node;
}

/**
 * "just now" / "4 min ago" — the precision a diagnostic surface benefits from.
 * Shared by the error log and the dashboard, which sit on the same page and
 * must not describe the same timestamp two different ways.
 */
export function relativeTime(at: number, now = Date.now()): string {
  const seconds = Math.max(0, Math.round((now - at) / 1000));
  if (seconds < 45) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  return hours < 24 ? `${hours} h ago` : `${Math.round(hours / 24)} d ago`;
}

/**
 * While a button's work is out it looks and reads as unavailable, and its
 * handler ignores a second press. Not `disabled`: that takes the keyboard's focus
 * off it, and the reader's place on the page with it.
 */
export function setBusy(button: Element, busy: boolean): void {
  if (busy) button.setAttribute('aria-disabled', 'true');
  else button.removeAttribute('aria-disabled');
}

export function isBusy(button: Element): boolean {
  return button.getAttribute('aria-disabled') === 'true';
}

/** "yesterday", "3 days ago": relativeTime's abbreviations read badly in a sentence. */
export function agoInWords(at: number, now = Date.now()): string {
  const minutes = Math.max(0, Math.round((now - at) / 60_000));
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? 'yesterday' : `${days} days ago`;
}

/**
 * "14:05", or "14:05:09" for a log — one clock for every time on every page.
 * 24-hour, as the time-of-day rules are written. h23 rather than hour12: false,
 * which some locales read as a day that starts at "24:00".
 */
export function clock(at: number, seconds = false): string {
  return new Date(at).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    ...(seconds && { second: '2-digit' }),
    hourCycle: 'h23',
  });
}

/** "today, 09:21", "yesterday, 09:21", "30 Dec, 09:21": when something happened, for a sentence. */
export function stamp(at: number, seconds = false, now = Date.now()): string {
  const midnight = (t: number): number => new Date(t).setHours(0, 0, 0, 0);
  const days = Math.round((midnight(now) - midnight(at)) / 86_400_000);
  const then = new Date(at);
  const day =
    days === 0
      ? 'today'
      : days === 1
        ? 'yesterday'
        : then.toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'short',
            ...(then.getFullYear() !== new Date(now).getFullYear() && { year: 'numeric' }),
          });
  return `${day}, ${clock(at, seconds)}`;
}

/**
 * A mask icon from theme.css's set (--i-alert, --i-check, …), painted in the
 * text colour around it. setProperty, not el()'s style object: Object.assign
 * onto a CSSStyleDeclaration silently drops custom properties.
 */
export function icon(name: string, cls = ''): HTMLElement {
  const node = el('span', { class: `ic${cls ? ` ${cls}` : ''}` });
  node.style.setProperty('--i', `var(--i-${name})`);
  node.setAttribute('aria-hidden', 'true');
  return node;
}

/** SVG needs its own namespace — el() creates HTML elements only. */
export function svg<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number> = {},
  ...children: (Node | string)[]
): SVGElementTagNameMap[K] {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  for (const child of children) {
    node.append(child instanceof Node ? child : document.createTextNode(child));
  }
  return node;
}

let toastNode: HTMLElement | null = null;
let toastTimer: ReturnType<typeof setTimeout> | undefined;

export function toast(message: string, durationMs = 1600): void {
  if (!toastNode) {
    toastNode = el('div', { class: 'toast' });
    document.body.append(toastNode);
  }
  toastNode.textContent = message;
  toastNode.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastNode?.classList.remove('show'), durationMs);
}

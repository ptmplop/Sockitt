import { paintRoute } from '../shared/colour';
import { el, svg } from '../shared/ui';
import { COMPACT, YardLayout, YardTrace, crossings, fitPattern } from '../shared/yard';

/**
 * Paint a track-map layout (shared/yard.ts) as SVG.
 *
 * Draw order is the point of this file: tracks first, then a casing wherever a
 * branch crosses one, then the branches, then the junction boxes and their
 * labels — so a branch that crosses another destination's track visibly passes
 * over it, and nothing covers a junction's number.
 *
 * With a trace, the request's path is drawn heavier and everything else fades
 * to a pre-mixed tint (theme.css .faded) — the drawing still shows the whole
 * profile, but the eye follows the one line the request took.
 */
export interface YardPaint {
  layout: YardLayout;
  /** The request being traced, if any. */
  trace?: YardTrace | null;
  /** Origin label: first line, and the quieter second line. */
  origin?: { title: string; sub?: string; mono?: boolean };
  /** Compact maps (editors) carry their destinations' names inside the drawing. */
  names?: Map<string, { name: string; sub?: string }>;
  /** The junction a rules table row is pointing at (hover/focus), drawn lit. */
  hilite?: string | null;
  ariaLabel: string;
}

/** From the end of an editor's line to its name. */
const LABEL_INSET = 18;

/** The widest a scrollbar is on any platform. */
const SCROLLBAR = 20;

/** How wide the last map of each kind was, for one painted before it is on the page. */
const lastWidth = { full: 1176, compact: 880 };

/**
 * A map that is drawn to the width its page has, and drawn again when that
 * changes. `fit` lays it out, `draw` paints it. Returns the function that
 * repaints it.
 *
 * It is painted before it is on the page, to the last width a map of its kind
 * had, so a rebuilt page is as tall as the one it replaces and the reader's
 * scroll position holds. If the guess was wrong the observer says so before
 * anything is shown.
 */
export function fittedMap(
  holder: HTMLElement,
  kind: 'full' | 'compact',
  fit: (page: number, tall?: ReadonlyMap<string, number>) => YardLayout,
  draw: (layout: YardLayout) => Node
): () => void {
  // A line of no height, as wide as the room there is. The holder itself would
  // not do: a repaint changes its height, which would set the observer off again.
  const gauge = el('div');
  const measure = (): number => Math.floor(gauge.getBoundingClientRect().width);
  const stops = (): HTMLElement[] => [...holder.querySelectorAll<HTMLElement>('button, a')];
  let painted = 0;
  let layout: YardLayout;
  // How tall a line's end is only the page knows: a long name wraps, a test adds
  // a line. So the map is drawn, its ends are measured, and it is opened up
  // where two of them would meet. Heights only grow here, so it settles.
  const settle = (): void => {
    const tall = new Map<string, number>();
    for (let i = 0; i < 3; i++) {
      for (const end of holder.querySelectorAll<HTMLElement>('[data-end]')) {
        const id = end.dataset.end!;
        tall.set(id, Math.max(tall.get(id) ?? 0, end.offsetHeight));
      }
      const opened = fit(painted, tall);
      if (JSON.stringify(opened) === JSON.stringify(layout)) return;
      layout = opened;
      holder.replaceChildren(gauge, draw(layout));
    }
  };
  const paint = (): void => {
    painted = measure() || lastWidth[kind];
    lastWidth[kind] = painted;
    layout = fit(painted);
    holder.replaceChildren(gauge, draw(layout));
    settle();
  };
  let placed = false;
  new ResizeObserver(() => {
    const now = measure();
    // A few pixels wider is a scrollbar that went away, very likely because the
    // tighter map this drew made the page shorter; growing back into them would
    // bring it straight back, and so on for ever.
    if (!now || (placed && (now === painted || (now > painted && now - painted <= SCROLLBAR)))) return;
    placed = true;
    // The ends are the same ends at any width, so focus goes back by position.
    const at = stops().indexOf(document.activeElement as HTMLElement);
    paint();
    if (at >= 0) stops()[at]?.focus({ preventScroll: true });
  }).observe(gauge);
  return paint;
}

let ruler: CanvasRenderingContext2D | null = null;

/** The type a map's names and its quieter second lines are set in (.y-term, .y-sub). */
const NAME_TYPE = '600 14px Archivo, sans-serif';
const SUB_TYPE = '400 13px Archivo, sans-serif';

/** A name cut to `px`. */
function fitName(text: string, px: number, type = NAME_TYPE): string {
  ruler ??= document.createElement('canvas').getContext('2d');
  if (!ruler) return text;
  ruler.font = type;
  if (ruler.measureText(text).width <= px) return text;
  let cut = text;
  while (cut.length > 1 && ruler.measureText(`${cut}…`).width > px) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}

export function yardSvg(p: YardPaint): SVGSVGElement {
  const { layout } = p;
  const compact = layout.compact;
  const W = layout.width + (compact ? COMPACT.ends : 0);
  const node = svg('svg', {
    class: `yard-svg${compact ? ' compact' : ''}`,
    viewBox: `0 0 ${W} ${layout.height}`,
    width: W,
    height: layout.height,
    role: 'img',
  });
  node.setAttribute('aria-label', p.ariaLabel);

  const trace = p.trace ?? null;
  // A trace fades everything off the request's path; a hovered rule (hilite)
  // only draws its own junction and branch heavier and leaves the rest alone.
  const fade = trace !== null;
  const litJ = trace ? trace.junctionKey : (p.hilite ?? null);
  const litTarget = trace ? trace.targetId : null;
  const litBranch = litJ === null ? null : (layout.branches.find((b) => b.junctionKey === litJ && (litTarget === null || b.targetId === litTarget)) ?? null);
  const litJunction = layout.junctions.find((j) => j.key === litJ) ?? null;
  const y0 = layout.trunkY;

  const line = (d: string, cls: string, colour?: string): SVGPathElement => {
    const path = svg('path', { d, class: cls });
    if (colour) paintRoute(path, colour);
    node.append(path);
    return path;
  };

  /* --- tracks --- */
  for (const t of layout.tracks) {
    const dash = t.dashed ? ' system' : '';
    if (t.isDefault) {
      // The default runs on from where the trunk stops deciding.
      const taken = trace !== null && trace.junctionKey === null;
      if (layout.trunkEnd < layout.width) {
        line(`M${layout.trunkEnd} ${y0} H${layout.width}`, `trk${dash}${taken ? ' lit' : fade ? ' faded' : ''}`, t.colour);
      }
      continue;
    }
    // A traced request joins its track at its own branch's merge; the stretch
    // before that belongs to an earlier junction's traffic, so it stays faded.
    if (fade && litBranch && litBranch.targetId === t.id) {
      if (litBranch.mergeX > t.startX) line(`M${t.startX} ${t.y} H${litBranch.mergeX}`, `trk${dash} faded`, t.colour);
      line(`M${litBranch.mergeX} ${t.y} H${layout.width}`, `trk${dash} lit`, t.colour);
    } else {
      line(`M${t.startX} ${t.y} H${layout.width}`, `trk${dash}${fade ? ' faded' : ''}`, t.colour);
    }
  }

  /* --- the trunk: ink while requests are still being decided --- */
  if (layout.trunkEnd > layout.startX) {
    if (fade && litJunction) {
      line(`M${litJunction.x} ${y0} H${layout.trunkEnd}`, 'trk trunk faded');
      line(`M${layout.startX} ${y0} H${litJunction.x + litJunction.half}`, 'trk trunk lit');
    } else {
      line(`M${layout.startX} ${y0} H${layout.trunkEnd}`, `trk trunk${fade ? ' lit' : ''}`);
    }
  }
  node.append(svg('rect', { class: 'y-start', x: layout.startX - 5, y: y0 - 13, width: 5, height: 26, rx: 1 }));

  /* --- casings, then branches --- */
  // Only where a branch really crosses a track, and only as long as it takes to
  // clear it: a casing run the length of the diagonal bit a notch out of the
  // branch's own line, where the two merge.
  for (const { branch, track, x } of crossings(layout)) {
    line(`M${x - 13} ${track.y - 13} L${x + 13} ${track.y + 13}`, 'trk case');
    // Folded rules can send requests to both: the crossed track's own branch
    // then leaves the same diagonal right here, and its line runs on uncut.
    const own = layout.branches.find((b) => b.junctionKey === branch.junctionKey && b.targetId === track.id);
    if (own && !track.dashed) line(`M${own.mergeX - 1} ${track.y} H${Math.min(own.mergeX + 16, layout.width)}`, `trk${fade ? ' faded' : ''}`, track.colour);
  }
  for (const b of layout.branches) {
    const colour = layout.tracks.find((t) => t.id === b.targetId)?.colour;
    const onPath = b === litBranch || (!trace && litJ !== null && b.junctionKey === litJ);
    line(b.d, `trk${onPath ? ' lit' : fade ? ' faded' : ''}`, colour);
  }
  // SVG paints in document order, so the path being followed goes last: a
  // faded branch or a casing drawn after it would cut a notch into it.
  node.querySelectorAll('path.trk.lit').forEach((n) => node.append(n));

  /* --- junctions --- */
  for (const j of layout.junctions) {
    const on = j.key === litJ;
    const faded = fade && !on;
    const cls = (base: string): string => `${base}${on ? ' lit' : ''}${j.off ? ' off' : ''}${faded ? ' faded' : ''}`;
    if (j.shape === 'diamond') {
      const box = svg('rect', {
        class: `jn byp${faded ? ' faded' : ''}`,
        x: j.x - 7,
        y: y0 - 7,
        width: 14,
        height: 14,
        rx: 2.5,
        transform: `rotate(45 ${j.x} ${y0})`,
      });
      paintRoute(box, layout.tracks.find((t) => j.targets.includes(t.id))?.colour ?? '#64748b');
      node.append(box);
    } else {
      node.append(svg('rect', { class: cls('jn'), x: j.x - j.half, y: y0 - 11, width: j.half * 2, height: 22, rx: 5 }));
      if (j.shape === 'pin') {
        node.append(
          svg('path', {
            class: `jn-pin${on ? ' lit' : faded ? ' dim' : ''}`,
            d: `M${j.x - 3.5} ${y0 - 5.5} H${j.x + 3.5} M${j.x - 2.25} ${y0 - 5.5} V${y0 - 2} L${j.x - 4.25} ${y0 + 1} H${j.x + 4.25} L${j.x + 2.25} ${y0 - 2} V${y0 - 5.5} M${j.x} ${y0 + 1} V${y0 + 5.5}`,
          })
        );
      } else if (j.shape === 'list') {
        node.append(svg('path', { class: `jn-pin${on ? ' lit' : faded ? ' dim' : ''}`, d: `M${j.x - 5} ${y0 - 4} H${j.x + 5} M${j.x - 5} ${y0} H${j.x + 5} M${j.x - 5} ${y0 + 4} H${j.x + 2}` }));
      } else {
        node.append(svg('text', { class: `jn-num${on ? ' lit' : j.off || faded ? ' dim' : ''}`, x: j.x, y: y0 }, j.label));
      }
    }
    if (!compact) {
      const dim = (faded || j.off) ? ' dim' : '';
      const cap = svg('text', { class: `y-kind${dim}`, x: j.x, y: y0 - 40 }, j.caption);
      const pat = svg('text', { class: `y-pat${dim}`, x: j.x, y: y0 - 22 }, j.text);
      if (j.text !== j.fullText) pat.append(svg('title', {}, j.fullText));
      node.append(cap, pat);
    }
  }

  /* --- origin (full maps) --- */
  if (!compact && p.origin) {
    // Left of the start bar; on a narrow page under it, as far as the first
    // branch, which is further away the lower a line of text stands.
    const under = layout.narrow;
    const room = (top: number): number =>
      under ? Math.min(layout.width, ...layout.branches.map((b) => b.diagonal[0] + top - b.diagonal[1])) - 14 : layout.startX - 16;
    const label = (cls: string, y: number, text: string, shown: string): void => {
      const t = svg('text', { class: cls, x: 0, y }, shown);
      if (shown !== text) t.append(svg('title', {}, text));
      node.append(t);
    };
    const y = under ? y0 + 32 : y0 - 4;
    const { title, sub, mono } = p.origin;
    // A long host keeps its two ends, which are the parts that tell hosts apart.
    label(`y-org${mono ? ' mono' : ''}`, y, title, mono ? fitPattern(title, room(y - 10)) : title);
    if (sub) label('y-sub', y + 18, sub, fitName(sub, room(y + 8), SUB_TYPE));
  }

  /* --- compact maps name their destinations inside the drawing --- */
  if (compact && p.names) {
    for (const t of layout.tracks) {
      const stop = svg('rect', { class: 'y-stop', x: layout.width, y: t.y - 13, width: 4, height: 26, rx: 1 });
      paintRoute(stop, t.colour);
      node.append(stop);
      const label = p.names.get(t.id);
      if (!label) continue;
      const shown = fitName(label.name, COMPACT.ends - LABEL_INSET);
      const name = svg('text', { class: 'y-term', x: layout.width + LABEL_INSET, y: t.y + (label.sub ? -4 : 5) }, shown);
      if (shown !== label.name) name.append(svg('title', {}, label.name));
      node.append(name);
      if (label.sub) node.append(svg('text', { class: 'y-sub', x: layout.width + LABEL_INSET, y: t.y + 14 }, label.sub));
    }
  }
  return node;
}

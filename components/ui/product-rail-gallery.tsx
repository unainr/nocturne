"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

export type GarmentKind = "tee" | "knit" | "hoodie" | "shirt" | "jacket" | "coat";

export interface RailGarment {
  id: string;
  /** Accessible name, caption and detail title. */
  name: string;
  /** Optional muted italic colorway or edition line. */
  subtitle?: string;
  description?: string;
  /** Built-in illustration fallback, used when no image is supplied. */
  kind?: GarmentKind;
  /** Fabric colour fallback (any CSS colour). */
  color?: string;
  /** Trim colour fallback. */
  trim?: string;
  /** Front transparent cutout photo on a 200 × 310 portrait canvas. */
  image?: string;
  /** Back photo; the front photo is reused when omitted. */
  backImage?: string;
  /** Side-on photo shown while resting on the rail. */
  sideImage?: string;
  /** Short hang-tag text such as a price or edition code. */
  tag?: string;
  /** Short facts listed in the detail view. */
  details?: string[];
  /** Optional category label for the detail dossier. */
  categoryLabel?: string;
}

export interface ClothingRailHeroLabels {
  front: string;
  back: string;
  close: string;
  show: string;
  inspect: string;
}

export interface ClothingRailHeroProps extends React.ComponentProps<"section"> {
  items: readonly RailGarment[];
  eyebrow?: string;
  heading?: string;
  /** Optional toolbar rendered aligned with the header. */
  toolbar?: React.ReactNode;
  /** Shown under the rail while nothing is turned to the front. */
  caption?: string;
  /** Call to action rendered under the caption. */
  action?: React.ReactNode;
  /** Turns the pieces to the front one by one until the visitor interacts. */
  autoplay?: boolean;
  /** Milliseconds each piece faces the front during autoplay. */
  interval?: number;
  /** Drawn hanger style. Use "none" when photos already include a hanger & hook at the top. */
  hanger?: "wood" | "matte" | "none";
  /** Initial active index facing forward on mount (default null). */
  initialActive?: number | null;
  labels?: ClothingRailHeroLabels;
  onOpenChange?: (index: number | null) => void;
  onActiveChange?: (item: RailGarment | null, index: number | null) => void;
  onRequestAction?: (item: RailGarment) => void;
}

const VB_W = 200;
const VB_H = 310;
const ASPECT = VB_W / VB_H;
const HOOK_TOP = 10;
const RAIL_R = 4.2;
const REST = -26;
const PERSPECTIVE = 1200;
const GAP = 0.025;
const MAX_H = 400;
const MIN_WIDE_H = 185;
const CAROUSEL_H = 350;
const DEFAULT_LABELS: ClothingRailHeroLabels = {
  front: "Front",
  back: "Back",
  close: "Close",
  show: "Show",
  inspect: "Inspect Piece",
};

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function lambert(angle: number) {
  const r = (angle * Math.PI) / 180;
  const diffuse = Math.max(0, Math.sin(r) * 0.42 + Math.cos(r) * 0.91);
  return 0.62 + 0.38 * diffuse;
}

function footprint(h: number, angle: number, sideW = 0.44) {
  const e = clamp(1 - angle / REST, 0, 1);
  const ease = e * e * (3 - 2 * e);
  return h * ASPECT * (sideW + (0.98 - sideW) * ease);
}

function Photo({ src, alt, full }: { src: string; alt: string; full: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      draggable={false}
      referrerPolicy="no-referrer"
      className={`pointer-events-none absolute inset-x-0 bottom-0 w-full select-none object-contain object-top ${
        full ? "top-0 h-full" : "top-[6%] h-[94%]"
      }`}
    />
  );
}

type Sim = {
  x: number[];
  vx: number[];
  tx: number[];
  turn: number[];
  vturn: number[];
  tturn: number[];
  swing: number[];
  vswing: number[];
  tag: number[];
  vtag: number[];
  drag: number;
  grab: number;
  free: number;
  last: number;
  raf: number;
};

function emptySim(): Sim {
  return {
    x: [],
    vx: [],
    tx: [],
    turn: [],
    vturn: [],
    tturn: [],
    swing: [],
    vswing: [],
    tag: [],
    vtag: [],
    drag: -1,
    grab: 0,
    free: 0,
    last: 0,
    raf: 0,
  };
}

export function ClothingRailHero({
  items,
  eyebrow,
  heading,
  toolbar,
  caption,
  action,
  autoplay = false,
  interval = 3000,
  hanger = "none",
  initialActive = null,
  labels = DEFAULT_LABELS,
  onOpenChange,
  onActiveChange,
  onRequestAction,
  className,
  ...rest
}: ClothingRailHeroProps) {
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const count = items.length;
  const stageRef = React.useRef<HTMLDivElement | null>(null);
  const slots = React.useRef<(HTMLButtonElement | null)[]>([]);
  const swings = React.useRef<(HTMLSpanElement | null)[]>([]);
  const turns = React.useRef<(HTMLSpanElement | null)[]>([]);
  const drapes = React.useRef<(HTMLSpanElement | null)[]>([]);
  const shades = React.useRef<(HTMLSpanElement | null)[]>([]);
  const shadows = React.useRef<(HTMLSpanElement | null)[]>([]);
  const tags = React.useRef<(HTMLSpanElement | null)[]>([]);
  const sim = React.useRef(emptySim());

  const [size, setSize] = React.useState({ width: 0, h: 320, carousel: false });
  const [active, setActive] = React.useState<number | null>(
    initialActive !== null && initialActive < count ? initialActive : null
  );
  const [focusIndex, setFocusIndex] = React.useState(0);
  const [openIndex, setOpenIndex] = React.useState<number | null>(null);
  const [reduced, setReduced] = React.useState(false);
  const [playing, setPlaying] = React.useState(autoplay);
  const [lifted, setLifted] = React.useState<number | null>(null);

  const returnFocus = React.useRef<number | null>(null);
  const pendingOpen = React.useRef(-1);
  const pointer = React.useRef({
    id: -1,
    index: -1,
    x: 0,
    y: 0,
    t: 0,
    moved: false,
    kind: "",
    swipe: 0,
    lastX: 0,
    lastT: 0,
    v: 0,
  });

  // Calibrated resting footprint for gentle 26deg showroom perspective
  const sideWidths = React.useMemo(
    () =>
      items.map((item) => {
        if (item.kind === "coat") return 0.62;
        if (item.kind === "jacket" || item.kind === "tee") return 0.58;
        return 0.54;
      }),
    [items]
  );

  const live = React.useRef({
    active,
    size,
    reduced,
    count,
    openIndex,
    carouselIndex: 0,
    sideWidths,
  });

  React.useLayoutEffect(() => {
    live.current = {
      ...live.current,
      active,
      size,
      reduced,
      count,
      openIndex,
      sideWidths,
    };
  }, [active, size, reduced, count, openIndex, sideWidths]);

  React.useEffect(() => {
    onActiveChange?.(active === null ? null : items[active] ?? null, active);
  }, [active, items, onActiveChange]);

  const carouselIndex = size.carousel ? (active ?? 0) : null;

  React.useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  React.useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const measure = (width: number) => {
      const avgSide =
        live.current.sideWidths.reduce((sum, w) => sum + w, 0) /
        Math.max(1, live.current.sideWidths.length);
      const restK = footprint(1, REST, avgSide) + GAP;
      const activeK = footprint(1, 0, avgSide) + GAP;
      const fit = (width - 120) / (Math.max(1, count) * restK + (activeK - restK));
      const carousel = fit < MIN_WIDE_H || width < 680;
      const h = carousel
        ? Math.min(CAROUSEL_H, Math.max(250, width * 0.85))
        : Math.min(MAX_H, fit);
      setSize((old) =>
        Math.abs(old.width - width) < 0.5 &&
        old.carousel === carousel &&
        Math.abs(old.h - h) < 0.5
          ? old
          : { width, h: Math.round(h), carousel }
      );
    };
    measure(stage.clientWidth);
    const observer = new ResizeObserver((entries) => {
      const box = entries[0];
      if (box) measure(box.contentRect.width);
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, [count]);

  const targets = React.useCallback(
    (h: number, width: number, carousel: boolean, front: number | null) => {
      const feet = items.map(
        (_, i) => footprint(h, i === front ? 0 : REST, sideWidths[i]) + h * GAP
      );
      if (carousel) {
        const centre = front ?? 0;
        const xs = feet.map(() => 0);
        xs[centre] = width / 2;
        for (let i = centre + 1; i < feet.length; i++) {
          xs[i] = (xs[i - 1] ?? 0) + ((feet[i - 1] ?? 0) + (feet[i] ?? 0)) / 2;
        }
        for (let i = centre - 1; i >= 0; i--) {
          xs[i] = (xs[i + 1] ?? 0) - ((feet[i + 1] ?? 0) + (feet[i] ?? 0)) / 2;
        }
        return xs;
      }
      const total = feet.reduce((sum, f) => sum + f, 0);
      let cursor = (width - total) / 2;
      return feet.map((f) => {
        const x = cursor + f / 2;
        cursor += f;
        return x;
      });
    },
    [items, sideWidths]
  );

  const paint = React.useCallback((i: number) => {
    const s = sim.current;
    const { h } = live.current.size;
    const w = h * ASPECT;
    const slot = slots.current[i];
    if (!slot) return;
    const angle = s.turn[i] ?? REST;
    const swing = s.swing[i] ?? 0;
    slot.style.transform = `translate3d(${((s.x[i] ?? 0) - w / 2).toFixed(2)}px,0,0)`;
    const sw = swings.current[i];
    if (sw) sw.style.transform = `rotate(${swing.toFixed(3)}deg)`;
    const tu = turns.current[i];
    if (tu) {
      tu.style.transform = `perspective(${PERSPECTIVE}px) rotateY(${angle.toFixed(2)}deg)`;
    }
    const lag = clamp(-(s.vswing[i] ?? 0) * 0.016, -4.5, 4.5);
    const dr = drapes.current[i];
    if (dr) dr.style.setProperty("--drape", `${lag.toFixed(3)}deg`);
    const sh = shades.current[i];
    if (sh) sh.style.setProperty("--shade", (1 - lambert(angle)).toFixed(3));
    const shadow = shadows.current[i];
    if (shadow) {
      shadow.style.transform = `translate3d(${(w * 0.04).toFixed(1)}px, ${(
        h * 0.03
      ).toFixed(1)}px, 0) scaleX(${Math.max(
        0.15,
        Math.abs(Math.cos((angle * Math.PI) / 180))
      ).toFixed(3)})`;
    }
    const tag = tags.current[i];
    if (tag) tag.style.transform = `rotate(${(-8 + (s.tag[i] ?? 0)).toFixed(2)}deg)`;
  }, []);

  const stepRef = React.useRef<(now: number) => void>(() => {});

  const step = React.useCallback(
    (now: number) => {
      const s = sim.current;
      const n = live.current.count;
      const dt = s.last ? Math.min(0.034, (now - s.last) / 1000) : 1 / 60;
      s.last = now;
      const { h, width, carousel } = live.current.size;
      let busy = false;
      const sub = 2;
      const sdt = dt / sub;
      for (let k = 0; k < sub; k++) {
        for (let i = 0; i < n; i++) {
          const before = s.vx[i] ?? 0;
          if (i !== s.drag) {
            const restoring = now > s.free;
            const stiff = restoring ? 130 : 0;
            const damp = restoring ? 2 * Math.sqrt(130) * 0.86 : 3.2;
            const ax = -stiff * ((s.x[i] ?? 0) - (s.tx[i] ?? 0)) - damp * before;
            s.vx[i] = before + ax * sdt;
            s.x[i] = (s.x[i] ?? 0) + (s.vx[i] ?? 0) * sdt;
          }
          const accel = ((s.vx[i] ?? 0) - before) / sdt;
          const ta =
            -145 * ((s.turn[i] ?? 0) - (s.tturn[i] ?? 0)) -
            2 * Math.sqrt(145) * 0.8 * (s.vturn[i] ?? 0);
          s.vturn[i] = (s.vturn[i] ?? 0) + ta * sdt;
          s.turn[i] = (s.turn[i] ?? 0) + (s.vturn[i] ?? 0) * sdt;
          const sa =
            -24 * (s.swing[i] ?? 0) -
            2.2 * (s.vswing[i] ?? 0) -
            clamp(accel, -6000, 6000) * 0.0042;
          s.vswing[i] = (s.vswing[i] ?? 0) + sa * sdt;
          s.swing[i] = clamp((s.swing[i] ?? 0) + (s.vswing[i] ?? 0) * sdt, -10, 10);
          const tagA =
            -46 * ((s.tag[i] ?? 0) - (s.swing[i] ?? 0) * 0.55) -
            3.6 * (s.vtag[i] ?? 0) -
            (s.vswing[i] ?? 0) * 0.8;
          s.vtag[i] = (s.vtag[i] ?? 0) + tagA * sdt;
          s.tag[i] = clamp((s.tag[i] ?? 0) + (s.vtag[i] ?? 0) * sdt, -24, 24);
        }
        for (let pass = 0; pass < 2; pass++) {
          for (let i = 0; i < n - 1; i++) {
            const a = s.x[i] ?? 0;
            const b = s.x[i + 1] ?? 0;
            const minGap =
              (footprint(h, s.turn[i] ?? REST, live.current.sideWidths[i]) +
                footprint(h, s.turn[i + 1] ?? REST, live.current.sideWidths[i + 1])) /
                2 +
              h * 0.015;
            const overlap = minGap - (b - a);
            if (overlap <= 0) continue;
            if (i === s.drag) s.x[i + 1] = b + overlap;
            else if (i + 1 === s.drag) s.x[i] = a - overlap;
            else {
              s.x[i] = a - overlap / 2;
              s.x[i + 1] = b + overlap / 2;
            }
            const va = s.vx[i] ?? 0;
            const vb = s.vx[i + 1] ?? 0;
            if (va > vb) {
              const shared = (va + vb) / 2;
              if (i !== s.drag) s.vx[i] = shared;
              if (i + 1 !== s.drag) s.vx[i + 1] = shared;
            }
          }
        }
        if (!carousel && n > 0) {
          const edge = Math.max(48, h * 0.16);
          const first =
            edge + footprint(h, s.turn[0] ?? REST, live.current.sideWidths[0]) / 2;
          const last =
            width -
            edge -
            footprint(h, s.turn[n - 1] ?? REST, live.current.sideWidths[n - 1]) / 2;
          if ((s.x[0] ?? 0) < first) {
            s.x[0] = first;
            s.vx[0] = Math.abs(s.vx[0] ?? 0) * 0.25;
          }
          if ((s.x[n - 1] ?? 0) > last) {
            s.x[n - 1] = last;
            s.vx[n - 1] = -Math.abs(s.vx[n - 1] ?? 0) * 0.25;
          }
        }
      }
      for (let i = 0; i < n; i++) {
        paint(i);
        if (
          Math.abs(s.vx[i] ?? 0) > 0.4 ||
          (now > s.free && Math.abs((s.x[i] ?? 0) - (s.tx[i] ?? 0)) > 0.25) ||
          Math.abs((s.turn[i] ?? 0) - (s.tturn[i] ?? 0)) > 0.05 ||
          Math.abs(s.vturn[i] ?? 0) > 0.05 ||
          Math.abs(s.swing[i] ?? 0) > 0.02 ||
          Math.abs(s.vswing[i] ?? 0) > 0.05 ||
          Math.abs(s.tag[i] ?? 0) > 0.05 ||
          Math.abs(s.vtag[i] ?? 0) > 0.08
        ) {
          busy = true;
        }
      }
      if (s.drag >= 0 || now < s.free) busy = true;
      if (busy) s.raf = requestAnimationFrame(stepRef.current);
      else {
        s.raf = 0;
        s.last = 0;
        for (let i = 0; i < n; i++) {
          if (now > s.free) s.x[i] = s.tx[i] ?? 0;
          s.swing[i] = 0;
          s.vswing[i] = 0;
          s.tag[i] = 0;
          s.vtag[i] = 0;
          paint(i);
        }
      }
    },
    [paint]
  );

  React.useLayoutEffect(() => {
    stepRef.current = step;
  }, [step]);

  const kick = React.useCallback(() => {
    const s = sim.current;
    if (live.current.reduced) {
      for (let i = 0; i < live.current.count; i++) {
        s.x[i] = s.tx[i] ?? 0;
        s.turn[i] = s.tturn[i] ?? REST;
        s.vx[i] = 0;
        s.vturn[i] = 0;
        s.swing[i] = 0;
        s.vswing[i] = 0;
        paint(i);
      }
      return;
    }
    if (!s.raf) {
      s.last = 0;
      s.raf = requestAnimationFrame(step);
    }
  }, [paint, step]);

  const impulse = React.useCallback(
    (i: number, amount: number) => {
      const s = sim.current;
      if (live.current.reduced || i < 0 || i >= live.current.count) return;
      s.vswing[i] = (s.vswing[i] ?? 0) + amount;
      kick();
    },
    [kick]
  );

  React.useLayoutEffect(() => {
    if (!size.width) return;
    const s = sim.current;
    const front = size.carousel ? active ?? live.current.carouselIndex : active;
    const xs = targets(size.h, size.width, size.carousel, front);
    const fresh = s.x.length !== count;
    for (let i = 0; i < count; i++) {
      s.tx[i] = (xs[i] ?? 0) + (size.carousel ? pointer.current.swipe : 0);
      s.tturn[i] = i === front ? 0 : REST;
      if (fresh || reduced) {
        s.x[i] = s.tx[i] ?? 0;
        s.vx[i] = 0;
        s.turn[i] = s.tturn[i] ?? REST;
        s.vturn[i] = 0;
        s.swing[i] = s.swing[i] ?? 0;
        s.vswing[i] = s.vswing[i] ?? 0;
        s.tag[i] = 0;
        s.vtag[i] = 0;
      }
    }
    if (fresh) {
      s.x.length = count;
      for (let i = 0; i < count; i++) paint(i);
    }
    kick();
  }, [size, active, count, reduced, targets, paint, kick]);

  const brushed = React.useRef(false);
  React.useEffect(() => {
    if (!size.width || brushed.current || reduced) return;
    brushed.current = true;
    const timers = items.map((_, i) =>
      window.setTimeout(() => impulse(i, 36 - i * 2), 140 + i * 50)
    );
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [size.width, reduced, items, impulse]);

  React.useEffect(
    () => () => {
      cancelAnimationFrame(sim.current.raf);
      sim.current.raf = 0;
    },
    []
  );

  React.useLayoutEffect(() => {
    if (openIndex !== null || lifted !== null || returnFocus.current === null)
      return;
    const index = returnFocus.current;
    returnFocus.current = null;
    slots.current[index]?.focus({ preventScroll: true });
  }, [openIndex, lifted]);

  const choose = React.useCallback(
    (index: number | null) => {
      setActive((old) => {
        if (old === index) return old;
        if (index !== null) {
          impulse(index - 1, -24);
          impulse(index + 1, 24);
        }
        if (old !== null && old !== index) {
          impulse(old - 1, 12);
          impulse(old + 1, -12);
        }
        if (index !== null) live.current.carouselIndex = index;
        return index;
      });
    },
    [impulse]
  );

  const stop = React.useCallback(() => setPlaying(false), []);

  React.useEffect(() => {
    if (!playing || reduced || openIndex !== null || count === 0 || !size.width)
      return;
    const advance = () => {
      const current = live.current.active;
      choose(current === null ? 0 : (current + 1) % live.current.count);
      timer = window.setTimeout(advance, interval);
    };
    let timer = window.setTimeout(advance, active === null ? 1100 : interval);
    return () => window.clearTimeout(timer);
  }, [playing, reduced, openIndex, count, interval, size.width, choose, active]);

  const open = React.useCallback(
    (index: number) => {
      stop();
      setActive(index);
      setOpenIndex(index);
      onOpenChange?.(index);
    },
    [onOpenChange, stop]
  );

  const close = React.useCallback(() => {
    setOpenIndex(null);
    onOpenChange?.(null);
  }, [onOpenChange]);

  function nearest(clientX: number, clientY: number) {
    const stage = stageRef.current;
    if (!stage) return null;
    const box = stage.getBoundingClientRect();
    const x = clientX - box.left;
    const y = clientY - box.top;
    const { h } = live.current.size;
    if (y < 0 || y > h + 46) return null;
    const s = sim.current;
    let best: number | null = null;
    let distance = Infinity;
    for (let i = 0; i < live.current.count; i++) {
      const half =
        footprint(h, s.turn[i] ?? REST, live.current.sideWidths[i]) / 2 + 4;
      const d = Math.abs(x - (s.x[i] ?? 0));
      if (d < half && d < distance) {
        best = i;
        distance = d;
      }
    }
    return best;
  }

  const onPointerMove = (event: React.PointerEvent) => {
    const p = pointer.current;
    const s = sim.current;
    const stage = stageRef.current;
    if (p.id === event.pointerId && stage) {
      const dx = event.clientX - p.x;
      const now = performance.now();
      if (
        !p.moved &&
        Math.abs(dx) > 6 &&
        Math.abs(dx) > Math.abs(event.clientY - p.y)
      ) {
        p.moved = true;
        stop();
        if (stage.isConnected) stage.setPointerCapture(event.pointerId);
        if (!live.current.size.carousel && p.index >= 0) {
          s.drag = p.index;
          s.grab =
            event.clientX - stage.getBoundingClientRect().left - (s.x[p.index] ?? 0);
        }
      }
      if (p.moved) {
        const v = (event.clientX - p.lastX) / Math.max(1, now - p.lastT);
        p.v = p.v * 0.6 + v * 0.4;
        p.lastX = event.clientX;
        p.lastT = now;
        if (s.drag >= 0) {
          const x = event.clientX - stage.getBoundingClientRect().left - s.grab;
          s.vx[s.drag] = p.v * 1000;
          s.x[s.drag] = x;
          s.free = now + 900;
          kick();
        } else if (live.current.size.carousel) {
          p.swipe = dx;
          const xs = targets(
            live.current.size.h,
            live.current.size.width,
            true,
            live.current.active ?? live.current.carouselIndex
          );
          for (let i = 0; i < live.current.count; i++) s.tx[i] = (xs[i] ?? 0) + dx;
          kick();
        }
      }
      return;
    }
    if (
      event.pointerType !== "mouse" ||
      live.current.size.carousel ||
      live.current.openIndex !== null
    )
      return;
    const hit = nearest(event.clientX, event.clientY);
    const current = live.current.active;
    if (current !== null && hit !== current) {
      const box = stage?.getBoundingClientRect();
      const keep = box
        ? Math.abs(event.clientX - box.left - (s.x[current] ?? 0)) <
          footprint(live.current.size.h, 0) / 2 + 10
        : false;
      if (
        keep &&
        (hit === null ||
          Math.abs(event.clientY - (box?.top ?? 0)) < live.current.size.h + 40)
      )
        return;
    }
    if (hit !== null) {
      stop();
      choose(hit);
    }
  };

  const onPointerDown = (event: React.PointerEvent) => {
    if (event.button !== 0) return;
    const hit = nearest(event.clientX, event.clientY);
    const now = performance.now();
    pendingOpen.current = -1;
    pointer.current = {
      id: event.pointerId,
      index: hit ?? -1,
      x: event.clientX,
      y: event.clientY,
      t: now,
      moved: false,
      kind: event.pointerType,
      swipe: 0,
      lastX: event.clientX,
      lastT: now,
      v: 0,
    };
  };

  const finishPointer = (event: React.PointerEvent, cancelled: boolean) => {
    const p = pointer.current;
    if (p.id !== event.pointerId) return;
    const s = sim.current;
    const stage = stageRef.current;
    if (stage?.hasPointerCapture(event.pointerId))
      stage.releasePointerCapture(event.pointerId);
    pointer.current = { ...p, id: -1 };
    if (s.drag >= 0) {
      s.drag = -1;
      s.free = performance.now() + 700;
      kick();
      return;
    }
    if (p.moved && live.current.size.carousel) {
      const dx = event.clientX - p.x;
      const current = live.current.active ?? live.current.carouselIndex;
      const stepDelta =
        Math.abs(dx) > 40 || Math.abs(p.v) > 0.45 ? (dx < 0 ? 1 : -1) : 0;
      pointer.current.swipe = 0;
      choose(clamp(current + stepDelta, 0, live.current.count - 1));
      for (let i = 0; i < live.current.count; i++)
        impulse(i, clamp(-p.v * 20, -26, 26));
      return;
    }
    if (cancelled || p.moved || p.index < 0) return;
    stop();
    const touch = p.kind !== "mouse";
    if (touch && live.current.active !== p.index) choose(p.index);
    else pendingOpen.current = p.index;
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    const keys = ["ArrowRight", "ArrowLeft", "Home", "End"];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    stop();
    const from = active ?? focusIndex;
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? count - 1
          : clamp(from + (event.key === "ArrowRight" ? 1 : -1), 0, count - 1);
    setFocusIndex(next);
    choose(next);
    slots.current[next]?.focus({ preventScroll: true });
  };

  const current = active === null ? null : items[active];
  const h = size.h;
  const boxW = h * ASPECT;
  const railY = Math.round(h * 0.045) + 20;
  const railR = Math.max(3, Math.round((RAIL_R / VB_H) * h * 10) / 10);

  return (
    <section
      {...rest}
      data-slot="clothing-rail-hero"
      data-mode={size.carousel ? "carousel" : "rail"}
      data-active={active ?? ""}
      aria-roledescription="clothing rail"
      className={`relative isolate w-full overflow-hidden bg-[var(--bg)] text-[var(--fg)] transition-colors duration-300 ${
        className ?? ""
      }`}
    >
      {/* Editorial Header & Optional Filter Bar */}
      {(eyebrow || heading || toolbar) && (
        <div className="mx-auto max-w-[1380px] px-5 sm:px-8">
          <header className="flex flex-col gap-6 border-b border-[var(--border)] pb-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-2.5">
              {eyebrow && (
                <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--fg-muted)]">
                  {eyebrow}
                </p>
              )}
              {heading && (
                <h2 className="font-serif text-[2rem] sm:text-[2.75rem] font-normal leading-[1.06] tracking-[-0.015em] text-[var(--fg)] text-balance">
                  {heading}
                </h2>
              )}
            </div>
            {toolbar}
          </header>
        </div>
      )}

      {/* Subtle Gallery Key-Light Wash Directly Above Rail */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-16 -z-10 h-[560px]"
        style={{ background: "var(--rail-wash)" }}
      />

      {/* Interactive Physics Stage */}
      <div
        ref={stageRef}
        data-stage
        role="group"
        aria-label={heading ?? "Clothing rail"}
        className="relative mx-auto mt-6 w-full max-w-[1480px] touch-pan-y select-none"
        style={{
          height: Math.round(railY + h * 0.99 + 18),
          overflowX: "clip",
        }}
        onPointerMove={onPointerMove}
        onPointerDown={onPointerDown}
        onPointerUp={(event) => finishPointer(event, false)}
        onPointerCancel={(event) => finishPointer(event, true)}
        onPointerLeave={(event) => {
          if (
            event.pointerType === "mouse" &&
            pointer.current.id < 0 &&
            !size.carousel &&
            !document.activeElement?.matches("[data-garment]:focus-visible")
          ) {
            // Keep selected look turned softly toward the viewer on exit if desired, or settle
            choose(initialActive);
          }
        }}
        onKeyDown={onKeyDown}
      >
        {/* Brushed Satin Titanium Showroom Rail */}
        <div
          aria-hidden="true"
          data-rail
          className="pointer-events-none absolute inset-x-0 z-0"
          style={{ top: railY - railR, height: railR * 2 }}
        >
          <div
            className="absolute inset-x-7 h-3 blur-[6px]"
            style={{
              top: railR * 2 + 2,
              backgroundColor: "var(--rail-under-shadow)",
            }}
          />
          <div
            className="absolute inset-x-7 inset-y-0"
            style={{
              background: "var(--rail-bar)",
              boxShadow: "var(--rail-bar-shadow)",
            }}
          />
          {/* Minimal Architectural End Mounts */}
          {[0, 1].map((side) => (
            <div
              key={side}
              className="absolute top-1/2 h-8 w-3 -translate-y-1/2 border"
              style={{
                [side ? "right" : "left"]: 22,
                background: "var(--rail-mount)",
                borderColor: "var(--rail-mount-border)",
              }}
            >
              <span
                className="absolute left-1/2 top-1.5 h-1 w-1 -translate-x-1/2 rounded-full"
                style={{ backgroundColor: "var(--rail-screw)" }}
              />
              <span
                className="absolute bottom-1.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full"
                style={{ backgroundColor: "var(--rail-screw)" }}
              />
            </div>
          ))}
        </div>

        {/* Real Transparent Cutout Garments Hanging on Physics Springs */}
        {items.map((item, i) => {
          const turned = active === i;
          const imgSrc = item.image ?? "";
          const photoBox = hanger === "none" ? "inset-0" : "inset-x-0 bottom-0 top-[6%]";
          return (
            <button
              key={item.id}
              ref={(node) => {
                slots.current[i] = node;
              }}
              type="button"
              data-garment={i}
              data-front={turned || undefined}
              tabIndex={i === (active ?? focusIndex) ? 0 : -1}
              aria-label={item.name}
              aria-describedby={`${uid}-caption`}
              aria-pressed={turned}
              className="absolute left-0 cursor-pointer outline-none focus-visible:ring-1 focus-visible:ring-[var(--fg)] focus-visible:ring-offset-4 focus-visible:ring-offset-[var(--bg)]"
              style={{
                top: railY - (HOOK_TOP / VB_H) * h,
                width: boxW,
                height: h,
                zIndex: turned ? 30 : 10 + i,
                visibility: lifted === i ? "hidden" : undefined,
              }}
              onFocus={() => {
                setFocusIndex(i);
                if (pointer.current.id < 0) {
                  stop();
                  choose(i);
                }
              }}
              onClick={(event) => {
                const pending = pendingOpen.current;
                pendingOpen.current = -1;
                if (event.detail === 0 || pending === i) open(i);
              }}
            >
              <span
                ref={(node) => {
                  swings.current[i] = node;
                }}
                className="absolute inset-0"
                style={{ transformOrigin: `50% ${(HOOK_TOP / VB_H) * 100}%` }}
              >
                {/* Grounded Soft Drop Shadow Matching Exact Silhouette */}
                {imgSrc && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{ filter: `blur(${Math.max(4, h * 0.025).toFixed(1)}px)` }}
                  >
                    <span
                      ref={(node) => {
                        shadows.current[i] = node;
                      }}
                      className={`absolute block bg-black ${photoBox}`}
                      style={{
                        opacity: "var(--garment-shadow-opacity, 0.72)",
                        WebkitMask: `url("${imgSrc}") top center / contain no-repeat`,
                        mask: `url("${imgSrc}") top center / contain no-repeat`,
                      }}
                    />
                  </span>
                )}

                {/* 3D Turned Cutout Container */}
                <span
                  ref={(node) => {
                    turns.current[i] = node;
                  }}
                  data-turn
                  className="absolute inset-0 [transform-style:preserve-3d]"
                  style={{
                    transform: `perspective(${PERSPECTIVE}px) rotateY(${REST}deg)`,
                  }}
                >
                  {(["front", "back"] as const).map((side) => {
                    const src =
                      (side === "back" ? item.backImage : undefined) ?? imgSrc;
                    return (
                      <span
                        key={side}
                        data-face={side}
                        className="absolute inset-0 [backface-visibility:hidden]"
                        style={{
                          transform: side === "back" ? "rotateY(180deg)" : undefined,
                        }}
                      >
                        <span
                          ref={
                            side === "front"
                              ? (node) => {
                                  drapes.current[i] = node;
                                }
                              : undefined
                          }
                          data-drape
                          className="absolute inset-0 origin-top [transform:skewX(var(--drape,0deg))]"
                          style={
                            side === "back"
                              ? { transform: "skewX(calc(var(--drape, 0deg) * -1))" }
                              : undefined
                          }
                        >
                          {src && <Photo src={src} alt="" full={hanger === "none"} />}
                          {src && (
                            <span
                              ref={
                                side === "front"
                                  ? (node) => {
                                      shades.current[i] = node;
                                    }
                                  : undefined
                              }
                              className={`pointer-events-none absolute bg-black ${photoBox}`}
                              style={{
                                opacity:
                                  "calc(var(--shade, 0.16) * var(--garment-shade-strength, 0.82))",
                                WebkitMask: `url("${src}") top center / contain no-repeat`,
                                mask: `url("${src}") top center / contain no-repeat`,
                              }}
                            />
                          )}
                        </span>
                      </span>
                    );
                  })}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Mobile Swipe Dots */}
      {size.carousel && count > 1 && (
        <div
          className="relative z-10 mt-3 flex justify-center gap-2"
          role="group"
          aria-label={labels.show}
        >
          {items.map((item, i) => (
            <button
              key={item.id}
              type="button"
              aria-label={`${labels.show} ${item.name}`}
              aria-current={carouselIndex === i}
              onClick={() => {
                stop();
                choose(i);
              }}
              className={`h-px transition-all duration-300 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--fg)] ${
                carouselIndex === i
                  ? "w-8 bg-[var(--fg)]"
                  : "w-3 bg-[var(--border-strong)] hover:bg-[var(--fg-muted)]"
              }`}
            />
          ))}
        </div>
      )}

      {/* Minimal Monograph Caption Bar Beneath the Rail */}
      <div className="mx-auto max-w-[1380px] px-5 sm:px-8">
        <div className="relative z-10 flex flex-col items-center justify-between gap-6 border-t border-[var(--border)] pt-6 sm:flex-row sm:items-end">
          <div id={`${uid}-caption`} aria-live="polite" className="min-h-[4.25rem] text-center sm:text-left">
            {current ? (
              <div key={current.id} className="space-y-1">
                <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 sm:justify-start">
                  <span className="font-mono text-[11px] tabular-nums tracking-[0.18em] text-[var(--accent-warm)]">
                    {String((active ?? 0) + 1).padStart(2, "0")} /{" "}
                    {String(count).padStart(2, "0")}
                  </span>
                  {current.tag && (
                    <>
                      <span aria-hidden="true" className="text-[var(--border-strong)]">
                        ·
                      </span>
                      <span className="font-mono text-[11px] tabular-nums tracking-[0.14em] text-[var(--fg-muted)]">
                        {current.tag}
                      </span>
                    </>
                  )}
                </div>
                <p className="font-serif text-2xl sm:text-[1.75rem] font-normal leading-tight text-[var(--fg)]">
                  {current.name}
                  {current.subtitle && (
                    <span className="ml-2.5 font-serif italic text-[var(--fg-muted)]">
                      {current.subtitle}
                    </span>
                  )}
                </p>
                {current.description && (
                  <p className="max-w-xl text-sm leading-relaxed text-[var(--fg-muted)]">
                    {current.description}
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-1.5">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--fg-subtle)]">
                  Interactive Archive Rail
                </p>
                <p className="font-serif italic text-xl text-[var(--fg-secondary)]">{caption}</p>
              </div>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap items-center justify-center gap-4">
            {current && (
              <button
                type="button"
                onClick={() => active !== null && open(active)}
                className="inline-flex min-h-[44px] items-center justify-center rounded-none bg-[var(--cta-bg)] px-6 py-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--cta-fg)] transition-colors duration-150 hover:bg-[var(--cta-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fg)] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {labels.inspect}
              </button>
            )}
            {action}
          </div>
        </div>
      </div>

      {/* Monochrome FLIP-Animated 3D Detail Inspection Dialog */}
      {openIndex !== null && items[openIndex] && (
        <Detail
          uid={uid}
          item={items[openIndex]}
          index={openIndex}
          total={count}
          hanger={hanger}
          labels={labels}
          reduced={reduced}
          source={() => turns.current[openIndex]?.getBoundingClientRect() ?? null}
          onLift={(lift) => setLifted(lift ? openIndex : null)}
          onRequestAction={onRequestAction}
          onClose={() => {
            const index = openIndex;
            returnFocus.current = index;
            close();
            impulse(index, (index % 2 ? 1 : -1) * 40);
          }}
        />
      )}
    </section>
  );
}

function Detail({
  uid,
  item,
  index,
  total,
  hanger,
  labels,
  reduced,
  source,
  onLift,
  onRequestAction,
  onClose,
}: {
  uid: string;
  item: RailGarment;
  index: number;
  total: number;
  hanger: "wood" | "matte" | "none";
  labels: ClothingRailHeroLabels;
  reduced: boolean;
  source: () => DOMRect | null;
  onLift: (lifted: boolean) => void;
  onRequestAction?: (item: RailGarment) => void;
  onClose: () => void;
}) {
  const dialogRef = React.useRef<HTMLDivElement | null>(null);
  const figureRef = React.useRef<HTMLDivElement | null>(null);
  const spinRef = React.useRef<HTMLDivElement | null>(null);
  const closeRef = React.useRef<HTMLButtonElement | null>(null);
  const [side, setSide] = React.useState<"front" | "back">("front");
  const [shown, setShown] = React.useState(false);
  const angle = React.useRef({
    value: 0,
    target: 0,
    velocity: 0,
    raf: 0,
    last: 0,
    dragging: false,
    startX: 0,
    startAngle: 0,
  });
  const closing = React.useRef(false);
  const titleId = `${uid}-detail-title`;

  const spin = React.useCallback(() => {
    const a = angle.current;
    const node = spinRef.current;
    const loop = (now: number) => {
      const dt = a.last ? Math.min(0.034, (now - a.last) / 1000) : 1 / 60;
      a.last = now;
      const accel =
        -90 * (a.value - a.target) - 2 * Math.sqrt(90) * 0.82 * a.velocity;
      a.velocity += accel * dt;
      a.value += a.velocity * dt;
      if (node) node.style.transform = `rotateY(${a.value.toFixed(2)}deg)`;
      if (
        Math.abs(a.value - a.target) < 0.05 &&
        Math.abs(a.velocity) < 0.05
      ) {
        a.value = a.target;
        if (node) node.style.transform = `rotateY(${a.value}deg)`;
        a.raf = 0;
        a.last = 0;
        return;
      }
      a.raf = requestAnimationFrame(loop);
    };
    if (reduced) {
      a.value = a.target;
      if (node) node.style.transform = `rotateY(${a.value}deg)`;
      return;
    }
    if (!a.raf) a.raf = requestAnimationFrame(loop);
  }, [reduced]);

  const turnTo = React.useCallback(
    (next: "front" | "back") => {
      const a = angle.current;
      const base = Math.round(a.value / 360) * 360;
      a.target = base + (next === "back" ? 180 : 0);
      if (Math.abs(a.target - a.value) > 180)
        a.target -= 360 * Math.sign(a.target - a.value);
      setSide(next);
      spin();
    },
    [spin]
  );

  React.useLayoutEffect(() => {
    const figure = figureRef.current;
    const from = source();
    closeRef.current?.focus({ preventScroll: true });
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    let animation: Animation | null = null;
    if (figure && from && !reduced && from.width > 0) {
      const to = figure.getBoundingClientRect();
      const scale = from.height / to.height;
      const dx = from.left + from.width / 2 - (to.left + to.width / 2);
      const dy = from.top - to.top;
      const lift = Math.min(80, Math.abs(dy) * 0.22 + 24);
      onLift(true);
      animation = figure.animate(
        [
          { transform: `translate(${dx}px, ${dy}px) scale(${scale})` },
          {
            transform: `translate(${dx * 0.4}px, ${dy * 0.4 - lift}px) scale(${
              ((scale + 1) / 2) * 1.02
            }) rotate(${dx > 0 ? -2 : 2}deg)`,
            offset: 0.5,
          },
          { transform: "none" },
        ],
        { duration: 640, easing: "cubic-bezier(.22,.85,.3,1)" }
      );
    }
    const currentAngle = angle.current;
    const raf = requestAnimationFrame(() => setShown(true));
    return () => {
      cancelAnimationFrame(raf);
      animation?.cancel();
      document.body.style.overflow = overflow;
      cancelAnimationFrame(currentAngle.raf);
      onLift(false);
    };
  }, [source, reduced, onLift]);

  const dismiss = React.useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    setShown(false);
    const figure = figureRef.current;
    const to = source();
    if (!figure || !to || reduced || to.width === 0) {
      onClose();
      return;
    }
    const from = figure.getBoundingClientRect();
    const scale = to.height / from.height;
    const dx = to.left + to.width / 2 - (from.left + from.width / 2);
    const dy = to.top - from.top;
    const animation = figure.animate(
      [
        { transform: "none" },
        {
          transform: `translate(${dx * 0.6}px, ${dy * 0.6 - 24}px) scale(${
            (scale + 1) / 2
          })`,
          offset: 0.55,
        },
        { transform: `translate(${dx}px, ${dy}px) scale(${scale})` },
      ],
      { duration: 520, easing: "cubic-bezier(.45,0,.55,1)", fill: "forwards" }
    );
    animation.onfinish = () => onClose();
  }, [source, reduced, onClose]);

  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const dialog = dialogRef.current;
      if (!dialog || dialog.contains(event.target as Node)) return;
      if (event.key === "Escape") {
        event.preventDefault();
        dismiss();
      } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        turnTo(side === "front" ? "back" : "front");
      } else if (event.key === "Tab") {
        const first = dialog.querySelector("button");
        if (first) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [dismiss, turnTo, side]);

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      event.preventDefault();
      dismiss();
      return;
    }
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      turnTo(side === "front" ? "back" : "front");
      return;
    }
    if (event.key !== "Tab") return;
    const controls = [
      ...(dialogRef.current?.querySelectorAll("button") ?? []),
    ].filter((node) => !node.disabled);
    const first = controls[0];
    const last = controls.at(-1);
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return createPortal(
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-6 text-[var(--fg)]"
      onKeyDown={onKeyDown}
    >
      <div
        aria-hidden="true"
        className={`absolute inset-0 transition-opacity duration-300 motion-reduce:transition-none ${
          shown ? "opacity-100" : "opacity-0"
        }`}
        style={{ backgroundColor: "var(--modal-backdrop)" }}
        onClick={dismiss}
      />

      <button
        ref={closeRef}
        type="button"
        onClick={dismiss}
        aria-label={labels.close}
        className={`absolute right-6 top-6 z-10 inline-flex h-10 items-center gap-2 rounded-none border border-[var(--border-strong)] bg-transparent px-3.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--fg-secondary)] outline-none transition-[opacity,border-color,color] duration-300 hover:border-[var(--fg)] hover:text-[var(--fg)] focus-visible:ring-1 focus-visible:ring-[var(--fg)] cursor-pointer ${
          shown ? "opacity-100" : "opacity-0"
        }`}
      >
        {labels.close}
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      <div className="relative grid w-full max-w-5xl items-center gap-10 pt-10 md:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        {/* Draggable 3D Garment Stage */}
        <div
          ref={figureRef}
          className="relative mx-auto aspect-[200/310] h-[min(68vh,580px)] max-h-full origin-top"
        >
          <div
            aria-hidden="true"
            className="absolute left-1/2 h-[38vh] w-px -translate-x-1/2"
            style={{
              top: `calc(-38vh + ${(HOOK_TOP / VB_H) * 100}%)`,
              background: "var(--garment-cord)",
            }}
          />
          <div
            className="absolute inset-0 cursor-grab touch-pan-y active:cursor-grabbing"
            style={{ perspective: "1400px" }}
            onPointerDown={(event) => {
              const a = angle.current;
              a.dragging = true;
              a.startX = event.clientX;
              a.startAngle = a.value;
              cancelAnimationFrame(a.raf);
              a.raf = 0;
              a.last = 0;
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={(event) => {
              const a = angle.current;
              if (!a.dragging) return;
              a.value = clamp(
                a.startAngle + (event.clientX - a.startX) * 0.45,
                a.startAngle - 220,
                a.startAngle + 220
              );
              if (spinRef.current)
                spinRef.current.style.transform = `rotateY(${a.value.toFixed(2)}deg)`;
            }}
            onPointerUp={() => {
              const a = angle.current;
              if (!a.dragging) return;
              a.dragging = false;
              const facing = ((a.value % 360) + 360) % 360;
              turnTo(facing > 90 && facing < 270 ? "back" : "front");
            }}
            onPointerCancel={() => {
              angle.current.dragging = false;
              turnTo(side);
            }}
          >
            <div ref={spinRef} className="absolute inset-0 [transform-style:preserve-3d]">
              {(["front", "back"] as const).map((face) => (
                <div
                  key={face}
                  className="absolute inset-0 [backface-visibility:hidden]"
                  style={{
                    transform: face === "back" ? "rotateY(180deg)" : undefined,
                  }}
                >
                  {item.image && (
                    <Photo
                      src={(face === "back" ? item.backImage : undefined) ?? item.image}
                      alt={face === "front" ? item.name : ""}
                      full={hanger === "none"}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Hairline Editorial Dossier */}
        <div
          className={`flex flex-col gap-6 text-left transition-[opacity,transform] delay-100 duration-500 motion-reduce:transition-none ${
            shown ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
          }`}
        >
          <div className="flex items-center justify-between border-b border-[var(--border)] pb-3 font-mono text-[11px] uppercase tracking-[0.18em]">
            <span className="tabular-nums text-[var(--accent-warm)]">
              {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
            </span>
            <span className="text-[var(--fg-muted)]">{item.tag ?? item.categoryLabel}</span>
          </div>

          <div className="space-y-1.5">
            <h3
              id={titleId}
              className="font-serif text-3xl sm:text-4xl font-normal leading-tight text-[var(--fg)]"
            >
              {item.name}
            </h3>
            {item.subtitle && (
              <p className="font-serif italic text-xl text-[var(--fg-muted)]">
                {item.subtitle}
              </p>
            )}
          </div>

          {item.description && (
            <p className="text-sm leading-[1.7] text-[var(--fg-secondary)]">
              {item.description}
            </p>
          )}

          {item.details && item.details.length > 0 && (
            <dl className="divide-y divide-[var(--border)] border-y border-[var(--border)] text-xs">
              {item.details.map((detail, dIdx) => (
                <div
                  key={detail}
                  className="flex items-baseline justify-between gap-4 py-2.5"
                >
                  <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--fg-subtle)]">
                    {dIdx === 0
                      ? "Fabrication"
                      : dIdx === 1
                        ? "Construction"
                        : "Edition"}
                  </dt>
                  <dd className="text-right text-[var(--fg)]">{detail}</dd>
                </div>
              ))}
            </dl>
          )}

          <div className="flex items-center justify-between gap-4 pt-1">
            <div
              role="group"
              aria-label={`${labels.front} / ${labels.back}`}
              className="inline-flex gap-6 border-b border-[var(--border)]"
            >
              {(["front", "back"] as const).map((face) => (
                <button
                  key={face}
                  type="button"
                  aria-pressed={side === face}
                  onClick={() => turnTo(face)}
                  className={`relative -mb-px pb-2.5 font-mono text-[11px] uppercase tracking-[0.16em] outline-none transition-colors cursor-pointer focus-visible:text-[var(--fg)] ${
                    side === face
                      ? "text-[var(--fg)]"
                      : "text-[var(--fg-subtle)] hover:text-[var(--fg-secondary)]"
                  }`}
                >
                  {face === "front" ? labels.front : labels.back}
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-0 bottom-0 h-px origin-left bg-[var(--fg)] transition-transform duration-300 ${
                      side === face ? "scale-x-100" : "scale-x-0"
                    }`}
                  />
                </button>
              ))}
            </div>

            {onRequestAction && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRequestAction(item);
                }}
                className="inline-flex min-h-[42px] items-center justify-center rounded-none bg-[var(--cta-bg)] px-5 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--cta-fg)] transition-colors hover:bg-[var(--cta-hover)] cursor-pointer"
              >
                Book Fitting
              </button>
            )}
          </div>

          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--fg-subtle)]">
            Drag garment to rotate · Esc to return to rail
          </p>
        </div>
      </div>
    </div>,
    document.body
  );
}

export default ClothingRailHero;

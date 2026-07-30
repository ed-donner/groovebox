// Reusable hardware UI components: rotary knobs, vertical faders, LED
// buttons and the LCD readout.

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  cls?: string,
  parent?: HTMLElement,
  text?: string,
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  if (parent) parent.appendChild(e);
  return e;
}

// ------------------------------------------------------------------- Knob
export interface KnobSpec {
  label: string;
  min: number;
  max: number;
  value: number;
  curve?: 'lin' | 'log';
  fmt?: (v: number) => string;
  size?: number; // px diameter
  accent?: string;
  onChange: (v: number) => void;
  onFlash?: (text: string) => void; // show value on the LCD while tweaking
}

const KNOB_RANGE_PX = 150;

export class Knob {
  readonly el: HTMLElement;
  private readonly dial: HTMLElement;
  private readonly stack: HTMLElement;
  private readonly spec: KnobSpec;
  private value: number;
  private defaultValue: number;

  constructor(spec: KnobSpec, parent: HTMLElement) {
    this.spec = spec;
    this.value = spec.value;
    this.defaultValue = spec.value;

    this.el = el('div', 'knob-wrap', parent);
    const size = spec.size ?? 46;
    this.stack = el('div', 'knob-stack', this.el);
    this.stack.style.width = this.stack.style.height = `${size}px`;
    if (spec.accent) this.stack.style.setProperty('--accent', spec.accent);
    el('div', 'knob-ring', this.stack);
    this.dial = el('div', 'knob', this.stack);
    el('div', 'knob-pointer', this.dial);
    el('div', 'knob-label', this.el, spec.label);

    this.dial.addEventListener('pointerdown', (ev) => this.onDown(ev));
    this.dial.addEventListener('dblclick', () => this.set(this.defaultValue, true));
    this.render();
  }

  private norm(): number {
    const { min, max, curve } = this.spec;
    if (curve === 'log') {
      return (Math.log(this.value) - Math.log(min)) / (Math.log(max) - Math.log(min));
    }
    return (this.value - min) / (max - min);
  }

  private fromNorm(n: number): number {
    const { min, max, curve } = this.spec;
    const c = Math.min(1, Math.max(0, n));
    if (curve === 'log') return Math.exp(Math.log(min) + c * (Math.log(max) - Math.log(min)));
    return min + c * (max - min);
  }

  private onDown(ev: PointerEvent): void {
    ev.preventDefault();
    try { this.dial.setPointerCapture(ev.pointerId); } catch { /* synthetic events */ }
    const startY = ev.clientY;
    const startNorm = this.norm();
    const fine = ev.shiftKey ? 0.18 : 1;

    const move = (e: PointerEvent) => {
      const dn = ((startY - e.clientY) / KNOB_RANGE_PX) * fine;
      this.set(this.fromNorm(startNorm + dn), true);
    };
    const up = () => {
      this.dial.removeEventListener('pointermove', move);
      this.dial.removeEventListener('pointerup', up);
      this.dial.removeEventListener('pointercancel', up);
    };
    this.dial.addEventListener('pointermove', move);
    this.dial.addEventListener('pointerup', up);
    this.dial.addEventListener('pointercancel', up);
  }

  set(v: number, fire: boolean): void {
    const { min, max } = this.spec;
    const nv = Math.min(max, Math.max(min, v));
    if (nv === this.value) return;
    this.value = nv;
    this.render();
    if (fire) {
      this.spec.onChange(nv);
      this.spec.onFlash?.(`${this.spec.label} ${this.spec.fmt ? this.spec.fmt(nv) : nv.toFixed(2)}`);
    }
  }

  /** External sync (patch load) — also re-arms the double-click reset point. */
  sync(v: number): void {
    this.value = Math.min(this.spec.max, Math.max(this.spec.min, v));
    this.defaultValue = this.value;
    this.render();
  }

  private render(): void {
    // -135deg .. +135deg sweep
    const n = this.norm();
    this.dial.style.setProperty('--rot', `${-135 + n * 270}deg`);
    this.stack.style.setProperty('--norm', n.toFixed(4));
  }
}

// ---------------------------------------------------------------- HSlider
/** Wide horizontal performance slider (used for the filter cutoff strip). */
export class HSlider {
  readonly el: HTMLElement;
  private readonly handle: HTMLElement;
  private readonly fill: HTMLElement;
  private readonly track: HTMLElement;
  private value: number;
  private readonly min: number;
  private readonly max: number;
  private readonly onChange: (v: number) => void;

  constructor(parent: HTMLElement, min: number, max: number, value: number, onChange: (v: number) => void) {
    this.min = min;
    this.max = max;
    this.value = value;
    this.onChange = onChange;
    this.el = el('div', 'hslider', parent);
    this.track = el('div', 'hslider-track', this.el);
    this.fill = el('div', 'hslider-fill', this.track);
    this.handle = el('div', 'hslider-handle', this.track);
    this.track.addEventListener('pointerdown', (ev) => this.onDown(ev));
    this.render();
  }

  private norm(): number {
    return (Math.log(this.value) - Math.log(this.min)) / (Math.log(this.max) - Math.log(this.min));
  }

  private fromNorm(n: number): number {
    const c = Math.min(1, Math.max(0, n));
    return Math.exp(Math.log(this.min) + c * (Math.log(this.max) - Math.log(this.min)));
  }

  private onDown(ev: PointerEvent): void {
    ev.preventDefault();
    try { this.track.setPointerCapture(ev.pointerId); } catch { /* synthetic */ }
    const apply = (e: PointerEvent) => {
      const r = this.track.getBoundingClientRect();
      this.set(this.fromNorm((e.clientX - r.left) / r.width), true);
    };
    apply(ev);
    const up = () => {
      this.track.removeEventListener('pointermove', apply);
      this.track.removeEventListener('pointerup', up);
      this.track.removeEventListener('pointercancel', up);
    };
    this.track.addEventListener('pointermove', apply);
    this.track.addEventListener('pointerup', up);
    this.track.addEventListener('pointercancel', up);
  }

  set(v: number, fire: boolean): void {
    this.value = Math.min(this.max, Math.max(this.min, v));
    this.render();
    if (fire) this.onChange(this.value);
  }

  sync(v: number): void {
    this.value = Math.min(this.max, Math.max(this.min, v));
    this.render();
  }

  private render(): void {
    const n = this.norm() * 100;
    this.handle.style.left = `${n}%`;
    this.fill.style.width = `${n}%`;
  }
}

// ------------------------------------------------------------------ Fader
export class Fader {
  readonly el: HTMLElement;
  private readonly handle: HTMLElement;
  private readonly track: HTMLElement;
  private value: number;
  private readonly onChange: (v: number) => void;

  constructor(label: string, value: number, parent: HTMLElement, onChange: (v: number) => void) {
    this.value = value;
    this.onChange = onChange;
    this.el = el('div', 'fader-wrap', parent);
    this.track = el('div', 'fader-track', this.el);
    el('div', 'fader-ticks', this.track);
    this.handle = el('div', 'fader-handle', this.track);
    el('div', 'knob-label', this.el, label);

    this.track.addEventListener('pointerdown', (ev) => this.onDown(ev));
    this.render();
  }

  private onDown(ev: PointerEvent): void {
    ev.preventDefault();
    try { this.track.setPointerCapture(ev.pointerId); } catch { /* synthetic events */ }
    const apply = (e: PointerEvent) => {
      const r = this.track.getBoundingClientRect();
      const n = 1 - (e.clientY - r.top) / r.height;
      this.set(Math.min(1, Math.max(0, n)), true);
    };
    apply(ev);
    const up = () => {
      this.track.removeEventListener('pointermove', apply);
      this.track.removeEventListener('pointerup', up);
      this.track.removeEventListener('pointercancel', up);
    };
    this.track.addEventListener('pointermove', apply);
    this.track.addEventListener('pointerup', up);
    this.track.addEventListener('pointercancel', up);
  }

  set(v: number, fire: boolean): void {
    this.value = v;
    this.render();
    if (fire) this.onChange(v);
  }

  private render(): void {
    this.handle.style.bottom = `${this.value * 100}%`;
  }
}

// ------------------------------------------------------------ LED button
export class LedButton {
  readonly el: HTMLElement;
  private on = false;
  private readonly text: HTMLElement;
  readonly onClick: (btn: LedButton) => void;

  constructor(
    parent: HTMLElement,
    opts: { label: string; color?: string; cls?: string; toggle?: boolean; onClick: (btn: LedButton) => void },
  ) {
    this.onClick = opts.onClick;
    this.el = el('button', `led-btn ${opts.cls ?? ''}`, parent);
    el('i', 'btn-led', this.el);
    if (opts.color) this.el.style.setProperty('--led', opts.color);
    this.text = el('span', 'btn-text', this.el, opts.label);
    const selfToggle = opts.toggle !== false;
    this.el.addEventListener('click', () => {
      if (selfToggle) this.setOn(!this.on);
      this.onClick(this);
    });
  }

  setLabel(s: string): void {
    this.text.textContent = s;
  }

  setOn(on: boolean): void {
    this.on = on;
    this.el.classList.toggle('on', on);
  }

  get isOn(): boolean {
    return this.on;
  }
}

// -------------------------------------------------------------------- LCD
export class LCD {
  readonly el: HTMLElement;
  private readonly line1: HTMLElement;
  private readonly line2: HTMLElement;
  private flashTimer: number | null = null;
  private base1 = '';
  private base2 = '';

  constructor(parent: HTMLElement) {
    this.el = el('div', 'lcd', parent);
    el('div', 'lcd-scan', this.el);
    this.line1 = el('div', 'lcd-line1', this.el, '');
    this.line2 = el('div', 'lcd-line2', this.el, '');
  }

  show(l1: string, l2: string): void {
    this.base1 = l1;
    this.base2 = l2;
    if (this.flashTimer === null) this.render(l1, l2);
  }

  flash(text: string, sub = ''): void {
    if (this.flashTimer !== null) window.clearTimeout(this.flashTimer);
    this.render(text, sub);
    this.flashTimer = window.setTimeout(() => {
      this.flashTimer = null;
      this.render(this.base1, this.base2);
    }, 1300);
  }

  private render(l1: string, l2: string): void {
    this.line1.textContent = l1;
    this.line2.textContent = l2;
  }
}

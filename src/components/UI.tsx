import { Show, children, createMemo, splitProps, type JSX } from 'solid-js';
import { clamp } from '../lib/format';
import { SOURCE_BY_ID } from '../data/sources';
import type { SourceId } from '../types';
import { Icon } from './Icon';

interface PanelProps {
  title?: string;
  eyebrow?: string;
  action?: JSX.Element;
  class?: string;
  bodyClass?: string;
  children?: JSX.Element;
}

export function Panel(props: PanelProps) {
  const content = children(() => props.children);

  return (
    <section class={`panel ${props.class ?? ''}`}>
      <Show when={props.eyebrow || props.title || props.action}>
        <header class="flex items-start justify-between gap-3 border-b border-line px-4 py-3">
          <div class="min-w-0">
            <Show when={props.eyebrow}>
              <p class="eyebrow text-faint">{props.eyebrow}</p>
            </Show>
            <Show when={props.title}>
              <h2
                class="text-[12px] font-semibold tracking-tight text-ink"
                classList={{ 'mt-1': Boolean(props.eyebrow) }}
              >
                {props.title}
              </h2>
            </Show>
          </div>
          <Show when={props.action}>
            <div class="shrink-0">{props.action}</div>
          </Show>
        </header>
      </Show>
      <div class={props.bodyClass ?? 'p-5'}>{content()}</div>
    </section>
  );
}

type ButtonVariant = 'primary' | 'outline' | 'ghost' | 'subtle';
type ButtonSize = 'sm' | 'md' | 'icon';

interface ButtonProps extends JSX.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-accent-ink hover:brightness-105',
  outline:
    'border border-line-strong bg-transparent text-ink hover:bg-panel-2 hover:border-line-strong',
  ghost: 'text-muted hover:text-ink hover:bg-panel-2',
  subtle: 'bg-panel-2 text-ink hover:bg-line/60',
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: 'h-8 px-2.5 text-xs rounded',
  md: 'h-9 px-3.5 text-[13px] rounded',
  icon: 'h-9 w-9 rounded',
};

export function Button(props: ButtonProps) {
  const [local, rest] = splitProps(props, ['variant', 'size', 'class', 'children']);

  return (
    <button
      type="button"
      {...rest}
      class={`focus-ring inline-flex shrink-0 items-center justify-center gap-2 font-medium transition-colors disabled:pointer-events-none disabled:opacity-40 ${BUTTON_VARIANTS[local.variant ?? 'outline']} ${BUTTON_SIZES[local.size ?? 'md']} ${local.class ?? ''}`}
    >
      {local.children}
    </button>
  );
}

export function SourceDot(props: { source: SourceId; size?: number; class?: string }) {
  return (
    <span
      class={`inline-block shrink-0 rounded-full ${props.class ?? ''}`}
      style={{
        width: `${props.size ?? 6}px`,
        height: `${props.size ?? 6}px`,
        'background-color': SOURCE_BY_ID[props.source].color,
        'box-shadow': `0 0 0 3px color-mix(in srgb, ${SOURCE_BY_ID[props.source].color} 14%, transparent)`,
      }}
    />
  );
}

export function SourceTag(props: { source: SourceId }) {
  const source = () => SOURCE_BY_ID[props.source];
  return (
    <span
      class="inline-flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.08em]"
      style={{ color: SOURCE_BY_ID[props.source].color }}
    >
      <SourceDot source={props.source} size={5} />
      {source().short}
    </span>
  );
}

export function Sparkline(props: {
  values: number[];
  color?: string;
  class?: string;
}) {
  const points = createMemo(() => {
    const values = props.values;
    if (values.length < 2) return '';
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    return values
      .map((value, index) => {
        const x = (index / (values.length - 1)) * 100;
        const y = 34 - ((value - min) / span) * 30;
        return `${x.toFixed(2)},${y.toFixed(2)}`;
      })
      .join(' ');
  });

  const area = createMemo(() => {
    const line = points();
    return line ? `M0,36 L${line.split(' ').join(' L')} L100,36 Z` : '';
  });

  return (
    <Show when={points()}>
      <svg
        viewBox="0 0 100 36"
        preserveAspectRatio="none"
        class={props.class ?? 'h-9 w-full'}
        style={{ color: props.color ?? 'var(--accent)' }}
        aria-hidden="true"
      >
        <path d={area()} fill="currentColor" opacity="0.1" />
        <polyline
          points={points()}
          fill="none"
          stroke="currentColor"
          stroke-width="1.6"
          stroke-linejoin="round"
          stroke-linecap="round"
          vector-effect="non-scaling-stroke"
        />
      </svg>
    </Show>
  );
}

export function ScoreMeter(props: {
  value: number;
  color?: string;
  class?: string;
}) {
  return (
    <div class={`flex items-center gap-2 ${props.class ?? ''}`}>
      <div
        class="h-1 flex-1 overflow-hidden rounded-sm bg-line/80"
        role="meter"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(clamp(props.value, 0, 100))}
      >
        <div
          class="h-full rounded-sm transition-[width] duration-500"
          style={{
            width: `${clamp(props.value, 0, 100)}%`,
            'background-color': props.color ?? 'var(--accent)',
          }}
        />
      </div>
    </div>
  );
}

export function EmptyState(props: {
  icon: 'search' | 'alert';
  title: string;
  message: string;
}) {
  return (
    <div class="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
      <span class="flex h-11 w-11 items-center justify-center rounded border border-line bg-panel-2 text-faint">
        <Icon name={props.icon} size={20} />
      </span>
      <div>
        <p class="text-sm font-medium text-ink">{props.title}</p>
        <p class="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted">
          {props.message}
        </p>
      </div>
    </div>
  );
}

export function MiniStat(props: { value: string | number; label: string }) {
  return (
    <div>
      <p class="display text-2xl leading-none text-ink">{props.value}</p>
      <p class="eyebrow mt-1 text-[8px] text-faint">{props.label}</p>
    </div>
  );
}

export function Skeleton(props: { class?: string }) {
  return <div class={`skeleton rounded ${props.class ?? ''}`} aria-hidden="true" />;
}

export function Kbd(props: { children: JSX.Element }) {
  return (
    <kbd class="inline-flex h-5 min-w-5 items-center justify-center rounded-sm border border-line bg-panel-2 px-1 font-mono text-[10px] text-faint">
      {props.children}
    </kbd>
  );
}

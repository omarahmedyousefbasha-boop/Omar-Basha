/* ============================================================================
 * Performance, Lag Elimination & Network Compensation Module
 * Covers graphics presets (target 60 FPS + thermal throttling fallback),
 * object pooling for VFX/particles, asset preloading, decoupled HUD throttle,
 * pre-match connection ping probe, and client-side prediction constants.
 * ============================================================================ */

export type GraphicsPresetId = 'performance' | 'balanced' | 'high';

export interface GraphicsPresetConfig {
  id: GraphicsPresetId;
  labelAr: string;
  labelEn: string;
  descriptionAr: string;
  targetFps: number;
  pixelRatioCap: number;
  shadowsEnabled: boolean;
  antialiasPreferred: boolean;
  stadiumDetailLevel: 'minimal' | 'standard' | 'full';
  maxVfxParticles: number;
  /** Minimum ms between non-critical HUD state pushes to React (decouples UI from 60 FPS loop) */
  hudThrottleMs: number;
}

export const GRAPHICS_PRESET_STORAGE_KEY = 'simsom_fc_graphics_preset_v1';

export const GRAPHICS_PRESETS: Record<GraphicsPresetId, GraphicsPresetConfig> = {
  performance: {
    id: 'performance',
    labelAr: 'أداء 60 FPS',
    labelEn: 'Performance (60 FPS)',
    descriptionAr: 'ظلال مبسطة ودقة متوازنة لمنع التقطيع وتقليل سخونة الجهاز',
    targetFps: 60,
    pixelRatioCap: 1.0,
    shadowsEnabled: false,
    antialiasPreferred: false,
    stadiumDetailLevel: 'minimal',
    maxVfxParticles: 24,
    hudThrottleMs: 120,
  },
  balanced: {
    id: 'balanced',
    labelAr: 'متوازن',
    labelEn: 'Balanced',
    descriptionAr: 'توازن ذكي بين وضوح الملعب وسلاسة الإطارات',
    targetFps: 60,
    pixelRatioCap: 1.35,
    shadowsEnabled: true,
    antialiasPreferred: true,
    stadiumDetailLevel: 'standard',
    maxVfxParticles: 48,
    hudThrottleMs: 95,
  },
  high: {
    id: 'high',
    labelAr: 'عالية',
    labelEn: 'High Quality',
    descriptionAr: 'أعلى تفاصيل بصرية للأجهزة القوية',
    targetFps: 60,
    pixelRatioCap: 1.75,
    shadowsEnabled: true,
    antialiasPreferred: true,
    stadiumDetailLevel: 'full',
    maxVfxParticles: 80,
    hudThrottleMs: 80,
  },
};

export function loadGraphicsPresetId(): GraphicsPresetId {
  try {
    const raw = window.localStorage.getItem(GRAPHICS_PRESET_STORAGE_KEY);
    if (raw === 'performance' || raw === 'balanced' || raw === 'high') {
      return raw;
    }
  } catch {
    // Ignore storage access errors
  }
  const isCoarseMobile =
    typeof window !== 'undefined' &&
    Boolean(
      window.innerWidth < 768 ||
        window.matchMedia?.('(pointer: coarse)').matches,
    );
  return isCoarseMobile ? 'performance' : 'balanced';
}

export function saveGraphicsPresetId(preset: GraphicsPresetId): void {
  try {
    window.localStorage.setItem(GRAPHICS_PRESET_STORAGE_KEY, preset);
  } catch {
    // Ignore quota errors
  }
}

/* ============================================================================
 * Fixed-Capacity Object Pool (eliminates recurring allocations & GC stutters)
 * ============================================================================ */

export interface Poolable {
  active: boolean;
}

export class ObjectPool<T extends Poolable> {
  private readonly items: T[];
  private cursor = 0;

  constructor(capacity: number, factory: () => T) {
    const safeCap = Math.max(1, Math.floor(capacity));
    this.items = Array.from({ length: safeCap }, () => {
      const obj = factory();
      obj.active = false;
      return obj;
    });
  }

  acquire(): T {
    const len = this.items.length;
    for (let i = 0; i < len; i++) {
      const idx = (this.cursor + i) % len;
      if (!this.items[idx].active) {
        this.items[idx].active = true;
        this.cursor = (idx + 1) % len;
        return this.items[idx];
      }
    }
    // Recycle oldest slot to maintain zero heap growth under heavy bursts
    const recycled = this.items[this.cursor];
    recycled.active = true;
    this.cursor = (this.cursor + 1) % len;
    return recycled;
  }

  release(item: T): void {
    item.active = false;
  }

  releaseAll(): void {
    for (let i = 0; i < this.items.length; i++) {
      this.items[i].active = false;
    }
  }

  getActiveCount(): number {
    let count = 0;
    for (let i = 0; i < this.items.length; i++) {
      if (this.items[i].active) count += 1;
    }
    return count;
  }

  getCapacity(): number {
    return this.items.length;
  }

  forEachActive(cb: (item: T, index: number) => void): void {
    for (let i = 0; i < this.items.length; i++) {
      if (this.items[i].active) cb(this.items[i], i);
    }
  }
}

/* ============================================================================
 * Adaptive Frame-Time / Thermal Throttling Fallback Guard
 * Monitors rolling frame times; if average frame time exceeds threshold for a
 * sustained window, triggers a single downward preset step.
 * ============================================================================ */

export interface FrameGuardOptions {
  /** Frame time above which FPS is considered below ~40 FPS (default 26ms) */
  slowFrameThresholdMs?: number;
  /** Minimum rolling sample count before deciding (default 45 frames) */
  minSamples?: number;
  /** Consecutive slow windows needed to trigger thermal fallback (default 2) */
  sustainedWindows?: number;
}

export class AdaptiveFrameGuard {
  private readonly samples: number[] = [];
  private readonly maxSamples = 60;
  private readonly slowFrameThresholdMs: number;
  private readonly minSamples: number;
  private readonly sustainedWindows: number;
  private slowWindowCount = 0;
  private cooldownFrames = 0;

  constructor(opts: FrameGuardOptions = {}) {
    this.slowFrameThresholdMs = opts.slowFrameThresholdMs ?? 26;
    this.minSamples = opts.minSamples ?? 45;
    this.sustainedWindows = opts.sustainedWindows ?? 2;
  }

  recordFrame(deltaMs: number): {
    avgFrameMs: number;
    estimatedFps: number;
    shouldDowngrade: boolean;
  } {
    if (!Number.isFinite(deltaMs) || deltaMs <= 0 || deltaMs > 250) {
      return { avgFrameMs: 16.6, estimatedFps: 60, shouldDowngrade: false };
    }

    if (this.cooldownFrames > 0) {
      this.cooldownFrames -= 1;
      return { avgFrameMs: deltaMs, estimatedFps: Math.round(1000 / deltaMs), shouldDowngrade: false };
    }

    this.samples.push(deltaMs);
    if (this.samples.length > this.maxSamples) {
      this.samples.shift();
    }

    const sum = this.samples.reduce((a, b) => a + b, 0);
    const avgFrameMs = sum / this.samples.length;
    const estimatedFps = Math.max(1, Math.round(1000 / avgFrameMs));

    if (this.samples.length >= this.minSamples) {
      if (avgFrameMs >= this.slowFrameThresholdMs) {
        this.slowWindowCount += 1;
        this.samples.length = 0;
        if (this.slowWindowCount >= this.sustainedWindows) {
          this.slowWindowCount = 0;
          this.cooldownFrames = 120;
          return { avgFrameMs, estimatedFps, shouldDowngrade: true };
        }
      } else {
        this.slowWindowCount = 0;
      }
    }

    return { avgFrameMs, estimatedFps, shouldDowngrade: false };
  }

  reset(): void {
    this.samples.length = 0;
    this.slowWindowCount = 0;
    this.cooldownFrames = 0;
  }
}

export function stepDownGraphicsPreset(
  current: GraphicsPresetId,
): GraphicsPresetId | null {
  if (current === 'high') return 'balanced';
  if (current === 'balanced') return 'performance';
  return null;
}

/* ============================================================================
 * Asset & Screen Preloader (eliminates mid-transition stalls)
 * ============================================================================ */

const preloadedImageUrls = new Set<string>();

export async function preloadImageAssets(urls: readonly string[]): Promise<number> {
  if (typeof Image === 'undefined') return 0;
  const pending = urls.filter((u) => u && !preloadedImageUrls.has(u));
  if (pending.length === 0) return 0;

  let loaded = 0;
  await Promise.all(
    pending.map(
      (url) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          img.decoding = 'async';
          img.onload = () => {
            preloadedImageUrls.add(url);
            loaded += 1;
            resolve();
          };
          img.onerror = () => resolve();
          img.src = url;
        }),
    ),
  );
  return loaded;
}

/* ============================================================================
 * Pre-Match Network Ping / Connection Quality Indicator
 * Uses lightweight same-origin HEAD/GET probe with timeout fallback.
 * ============================================================================ */

export type ConnectionQuality = 'excellent' | 'good' | 'fair' | 'poor' | 'offline';

export interface PingResult {
  pingMs: number | null;
  quality: ConnectionQuality;
  labelAr: string;
  labelEn: string;
}

export function classifyPing(pingMs: number | null): PingResult {
  if (pingMs === null || !Number.isFinite(pingMs)) {
    return { pingMs: null, quality: 'offline', labelAr: 'وضع محلي', labelEn: 'Local / Offline' };
  }
  const rounded = Math.max(1, Math.round(pingMs));
  if (rounded <= 45) {
    return { pingMs: rounded, quality: 'excellent', labelAr: 'ممتاز', labelEn: 'Excellent' };
  }
  if (rounded <= 90) {
    return { pingMs: rounded, quality: 'good', labelAr: 'جيد', labelEn: 'Good' };
  }
  if (rounded <= 160) {
    return { pingMs: rounded, quality: 'fair', labelAr: 'متوسط', labelEn: 'Fair' };
  }
  return { pingMs: rounded, quality: 'poor', labelAr: 'بطيء', labelEn: 'High Latency' };
}

export async function measureConnectionPing(timeoutMs = 2500): Promise<PingResult> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return classifyPing(null);
  }
  if (typeof fetch !== 'function' || typeof performance === 'undefined') {
    return classifyPing(null);
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  const start = performance.now();

  try {
    await fetch(`${window.location.origin}/?ping=${Date.now()}`, {
      method: 'HEAD',
      cache: 'no-store',
      signal: controller.signal,
    });
    const rtt = performance.now() - start;
    return classifyPing(rtt);
  } catch {
    return classifyPing(null);
  } finally {
    clearTimeout(timer);
  }
}

/* ============================================================================
 * Cautious Client-Side Prediction & Latency Compensation Config
 * Ready for networked/PvP match handoff without rewriting simulation loop.
 * ============================================================================ */

export const NET_COMPENSATION_CONFIG = {
  /** Authoritative simulation tick rate (Hz) */
  fixedTickHz: 60,
  /** Client-side prediction max unacknowledged input frames */
  maxPredictionBufferFrames: 12,
  /** Reconciliation snap threshold (meters): below this smoothly lerp, above hard-snap */
  reconcileLerpThresholdMeters: 0.35,
  reconcileSnapThresholdMeters: 2.2,
  /** Exponential interpolation rate for remote actors */
  remoteActorInterpRate: 14,
  /** Maximum latency compensation rewind window (ms) */
  maxLagCompRewindMs: 120,
  /** Non-critical HUD updates decoupled from render tick */
  hudDecoupledThrottleRangeMs: [80, 120] as const,
} as const;

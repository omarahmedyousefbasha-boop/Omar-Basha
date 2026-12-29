interface FullscreenDoc extends Document {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}

interface FullscreenEl extends HTMLElement {
  webkitRequestFullscreen?: (opts?: FullscreenOptions) => Promise<void> | void;
}

interface LockableOrientation {
  lock?: (orientation: 'landscape' | 'portrait' | 'any') => Promise<void>;
}

/**
 * Safely checks whether the page is currently in fullscreen mode.
 */
export function isInFullscreen(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as FullscreenDoc;
  return Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
}

/**
 * Attempts to expand the game to fullscreen and fit mobile viewport cleanly.
 * Browsers block unprompted fullscreen without a user gesture, so failures are silently ignored.
 */
export async function tryEnterFullscreenAndFitMobile(): Promise<boolean> {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;

  let entered = isInFullscreen();
  if (!entered) {
    const canRequest =
      typeof navigator === 'undefined' ||
      !('userActivation' in navigator) ||
      Boolean((navigator as Navigator & { userActivation?: { isActive: boolean } }).userActivation?.isActive);
    if (canRequest) {
      try {
        const el = document.documentElement as FullscreenEl;
        if (el.requestFullscreen) {
          await el.requestFullscreen({ navigationUI: 'hide' });
          entered = true;
        } else if (el.webkitRequestFullscreen) {
          await el.webkitRequestFullscreen();
          entered = true;
        }
      } catch {
        // Gesture policy rejected fullscreen; will retry cleanly on first tap.
      }
    }
  }

  // On small/touch mobile devices, prefer fitting width cleanly in landscape when supported.
  try {
    const orientation = screen?.orientation as LockableOrientation | undefined;
    const isTouchMobile =
      window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth <= 900;
    if (isTouchMobile && orientation?.lock) {
      await orientation.lock('landscape');
    }
  } catch {
    // Orientation lock unsupported or restricted — CSS 100dvh/100dvw handles exact fit seamlessly.
  }

  return entered;
}

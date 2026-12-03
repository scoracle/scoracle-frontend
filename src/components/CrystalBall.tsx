import type { JSX } from "solid-js";
/**
 * CrystalBall — daily Scout and Vibe carousel.
 *
 * Shows the name and score of each daily high or low reading.
 * Art renders synchronously; readings arrive after hydration.
 * The cycle starts on mount and advances every 5s.
 * With no readings (backend empty/offline) the ball simply holds its fog.
 *
 * The reading fades in place while mist moves independently inside the glass.
 * The content swaps between the exit and entry fades in CrystalBall.css.
 *
 * Slides link to profiles when available (the cycle pauses on hover/focus so
 * the target holds still). The carousel does not publish to `$currentSport`;
 * home search resolves sport from the selected universal-search result.
 */
import { createSignal, onMount, onCleanup, Show } from 'solid-js';
import type { CrystalBallEntity } from '../lib/data/crystal-ball';
import { profilePath } from '../lib/utils/profile-url';
import './CrystalBall.css';
// ─── Types ──────────────────────────────────────────────────────────────────
interface CrystalBallProps {
    artwork?: JSX.Element;
    entities: CrystalBallEntity[];
}
// ─── Constants ──────────────────────────────────────────────────────────────
const CYCLE_INTERVAL = 5000;
/** One half of the reveal: exit dissolve, then the same again entering. Keep
 *  in sync with the animation durations in CrystalBall.css. */
const SWAP_HALF_MS = 450;
const SWIPE_THRESHOLD = 50;
function profileHref(entity: CrystalBallEntity): string {
    if (entity.entity_type === 'person')
        return `/profile/${entity.sport}/person/${entity.entity_id}`;
    return profilePath(entity.sport, entity.entity_type, entity.entity_id, { name: entity.name });
}
// ─── Component ──────────────────────────────────────────────────────────────
export default function CrystalBall(props: CrystalBallProps) {
    const [currentIndex, setCurrentIndex] = createSignal(0);
    const [phase, setPhase] = createSignal<'in' | 'out'>('in');
    let cycleTimer: number | undefined;
    let swapTimer: number | undefined;
    let reducedMotion = false;
    let touchStartX = 0;
    let touchStartY = 0;
    // ── Derived state ──────────────────────────────────────────────────────
    function entity(): CrystalBallEntity | undefined {
        const entities = props.entities;
        return entities.length ? entities[currentIndex() % entities.length] : undefined;
    }
    // ── Auto-cycle ──────────────────────────────────────────────────────────
    function startCycle() {
        if (reducedMotion || cycleTimer !== undefined)
            return;
        cycleTimer = window.setInterval(() => advance(1), CYCLE_INTERVAL);
    }
    function stopCycle() {
        if (cycleTimer !== undefined) {
            clearInterval(cycleTimer);
            cycleTimer = undefined;
        }
    }
    // ── Navigation ──────────────────────────────────────────────────────────
    function advance(dir: number) {
        // Fade out, swap the reading while invisible, then fade in at the same position.
        // A second advance mid-swap just re-targets the pending swap. A single
        // (or empty) deck has nowhere to go — hold the slide instead of blinking.
        const count = props.entities.length;
        if (count < 2)
            return;
        window.clearTimeout(swapTimer);
        setPhase('out');
        swapTimer = window.setTimeout(() => {
            setCurrentIndex((idx) => (idx + dir + count) % count);
            setPhase('in');
        }, reducedMotion ? 0 : SWAP_HALF_MS);
    }
    // ── Touch / Swipe ─────────────────────────────────────────────────────
    function onTouchStart(e: TouchEvent) {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
    }
    function onTouchEnd(e: TouchEvent) {
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        if (Math.abs(dx) > SWIPE_THRESHOLD && Math.abs(dx) > Math.abs(dy)) {
            advance(dx < 0 ? 1 : -1);
        }
    }
    // ── Lifecycle ─────────────────────────────────────────────────────────
    onMount(() => {
        const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
        const syncMotion = () => {
            reducedMotion = motion.matches;
            if (reducedMotion)
                stopCycle();
            else
                startCycle();
        };
        syncMotion();
        motion.addEventListener('change', syncMotion);
        onCleanup(() => motion.removeEventListener('change', syncMotion));
    });
    onCleanup(() => {
        // onCleanup ALSO runs during SSR disposal, where `window` does not exist —
        // both branches must stay behind the never-set-on-server timer guards.
        stopCycle();
        if (swapTimer !== undefined) {
            clearTimeout(swapTimer);
            swapTimer = undefined;
        }
    });
    // ── Render ──────────────────────────────────────────────────────────────
    return (<div class="crystal-ball-container" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <div class="logo-wrapper">
        <div class="crystal-art">
          {props.artwork}

          <div class="crystal-selector">
          <div class="slide-stage">
            <Show when={entity()}>
              {(m) => (<div class="slide" classList={{
                    'is-entering': phase() === 'in',
                    'is-exiting': phase() === 'out',
                }}>
                  {/* Pause the cycle while the pointer (or focus) is on the
          link so the target can't dissolve out from under a click. */}
                  <a class="mover-card" href={profileHref(m())} onMouseEnter={stopCycle} onMouseLeave={startCycle} onFocusIn={stopCycle} onFocusOut={startCycle}>
                    {/* Name and score only (Scott, 2026-09-07): no crest —
        the marks were a trademark exposure the ball doesn't
        need, and the mist is the picture now. */}
                    <span class="mover-name">{m().name ?? `${m().sport.toUpperCase()} ${m().entity_type}`}</span>
                    <span class="mover-delta" classList={{ 'is-up': m().extreme === 'high', 'is-down': m().extreme === 'low' }}>
                      <svg class="mover-arrow" viewBox="0 0 10 10" aria-hidden="true">
                        <path d={m().extreme === 'high' ? 'M5 1.5 9 8.5H1z' : 'M5 8.5 1 1.5h8z'}/>
                      </svg>
                      {m().score}
                      <span class="mover-metric">{m().score === m().scout_score ? 'Scout' : 'Vibe'}</span>
                    </span>
                  </a>
                </div>)}
            </Show>
          </div>
          </div>
        </div>
      </div>

    </div>);
}

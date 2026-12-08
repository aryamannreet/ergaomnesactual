# Motion

Motion in Erga Omnes is **weighted and composed**. Blocks have mass: they arrive, settle and rest. The feel is a stamp pressed firmly onto paper, not a slap. It is still square, flat and mechanical (no bounce, no spring, no fade-for-decoration, no parallax), but nothing should ever feel rushed or jarring. Every move is choreographed, short enough to stay out of the way and long enough to be read.

## Principles

1. **Weight, then rest.** Things decelerate into place with a long, soft settle. Nothing overshoots.
2. **Choreograph, don't pile on.** Elements enter in reading order, 80ms apart: label, rule, headline, standfirst, byline. A sequence never lasts more than 1.2 seconds in total.
3. **Motion explains.** It shows what changed or where to look: a highlighted term, a note linking to its word, a block that has been pressed. It is never ornament.
4. **Once only.** Scroll reveals play the first time an element enters the viewport and never again.
5. **Quiet by default.** At most one signature move runs per viewport. Everything else is still.
6. **Always optional.** `prefers-reduced-motion: reduce` shows every end state immediately and stops the ticker.

## Timing

| Name | Duration | Easing | Use |
| --- | --- | --- | --- |
| instant | 120ms | `cubic-bezier(.2, 0, 0, 1)` | Hover invert, press |
| snap | 240ms | `cubic-bezier(.2, 0, 0, 1)` | Card lift, focus ring, margin note shift |
| settle | 480ms | `cubic-bezier(.16, 1, .3, 1)` | Headline, block and card entrances |
| wipe | 720ms | `steps(16, end)` | Highlighter wipe over a key phrase |
| draw | 900ms | `steps(24, end)` | Headline rules drawing left to right |
| cut | 640ms | `cubic-bezier(.7, 0, .2, 1)` | Red block page transition |
| stagger | 80ms | n/a | Delay between sequence members |
| ticker | 60s per loop | `linear` | Citation ticker |

The stepped easings on wipe and draw are the one place the brand shows its blocky, printed character. Because they use many steps (16 and 24), they read as a deliberate ratchet, never as a stutter.

## Signature moves

1. **Settle.** A block or headline rises 32px into place while its hard shadow tightens from 16px to 8px (480ms). It overshoots nothing.
2. **Entrance sequence.** Label, rule, headline and standfirst settle in turn, 80ms apart. Use it on article headers and page tops only.
3. **Highlighter wipe.** The `mark` fill is drawn across a key phrase in 16 steps (720ms). Text is already readable before and after.
4. **Rule draw.** The `stroke-block` rule above a headline draws left to right in 24 steps (900ms).
5. **Press.** On hover a card or button moves 2px and its shadow turns red (120ms); on press it moves to meet the shadow and the shadow disappears.
6. **Marginal note link.** Hovering or focusing a glossed term wipes a highlight across it and the matching margin note moves 8px toward the text and takes a red shadow (240ms). Leaving returns both.
7. **Citation ticker.** A one-line mono marquee of case names and treaty references, 60 seconds per loop, pausing on hover and focus.
8. **Red cut.** A page transition: a full-height `red` block slides across (640ms), the new page replaces it, and the block exits. Use only for navigation between sections, not for every click.

## Rules

- Entrance sequences total at most 1.2 seconds. No single move lasts longer than 900ms.
- Nothing bounces, springs or overshoots. Opacity changes only for tooltips and menus (120ms), never for page content.
- No parallax, no scroll hijacking, no autoplaying media with sound.
- Content is readable immediately. Motion emphasizes text, it never delays it.
- Every animation has an instant end-state fallback under `prefers-reduced-motion: reduce`.
- Animate only `transform`, `box-shadow` and `background-size` so pages stay fast on cheap phones.
- Social video and stories: export at 24 fps, keep each move under 600ms, and every clip under 15 seconds.

## CSS starting points

```css
@keyframes settle { from { transform: translateY(32px); box-shadow: 16px 16px 0 var(--rule); }
                    to   { transform: none;             box-shadow: 8px 8px 0 var(--rule); } }
@keyframes wipe   { from { transform: scaleX(0); } to { transform: scaleX(1); } }
.settle { animation: settle 480ms cubic-bezier(.16, 1, .3, 1) both; }
.mark   { transform-origin: left; animation: wipe 720ms steps(16, end) both; }
.rule   { transform-origin: left; animation: wipe 900ms steps(24, end) both; }
.seq > * { animation: settle 480ms cubic-bezier(.16, 1, .3, 1) both; }
.seq > :nth-child(2) { animation-delay: 80ms; }
.seq > :nth-child(3) { animation-delay: 160ms; }
.seq > :nth-child(4) { animation-delay: 240ms; }
@media (prefers-reduced-motion: reduce) { .settle, .mark, .rule, .seq > * { animation: none; } }
```

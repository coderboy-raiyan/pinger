# Motion and animation

How the page moves. Animation uses [Motion](https://motion.dev/docs), the `motion` package.

## Prompt

> Animate the dashboard with Motion for React so it behaves like speed.cloudflare.com. Before the first test,
> cover the results with a blurred panel and a round Start button with a turning coloured ring. When it is
> pressed, lift the blur and reveal the measurement cards. Show progress as a row of arrows that fill in each
> phase's colour, with the current one pulsing, and let the stars light up in turn while waiting. Let sections rise in one after another, numbers glide to new
> values, charts flow as they grow, box plots and dots spring into place, stars pop in, and panels open
> smoothly. Give buttons a small response to hover and press. Respect the reduced-motion setting, and make
> sure animation does not change the measurements.

## How it works

| Part | Movement |
|---|---|
| Page opening | The logo draws itself, and sections rise in one after another |
| Start panel | The ring turns and the button grows on hover; pressing it lifts the blur and brings in the cards one by one |
| Progress bar | Arrows fill in the colour of each phase; the one being measured pulses, beside a turning ring |
| Numbers | Glide to each new value; screen readers get only the real one |
| Speed charts | Each update flows into the next, with a new dot for every reading |
| Cards | Boxes, lines and dots spring to their place, also when the scale changes |
| Stars while testing | Light up in turn, then pop in when earned |
| Map and location lines | Shimmer while loading |
| Stars, map pins, theme icon | Pop, drop and turn into place |
| Panels, tips, status text | Open, close and fade |
| Buttons | Grow a little on hover and shrink when pressed |

- When a visitor's system asks for reduced motion, movement is switched off and numbers change at once.
  Single fades stay, endless ones stop.
- Endless loops (ring, pulse, stars, shimmer) are plain CSS and everything else is Motion. CSS loops ask less
  of the browser while it is measuring.
- Cloudflare asks visitors to prove they are human before its test starts, so its running test was not recorded.
  That part follows its public page code and screenshots.
- Motion's ready-made number component is a paid extra, so `GlidingNumber` does this with a free spring.
- Charts always use 160 curve points, because Motion can only blend shapes with the same number of points.
- The [accuracy check](accuracy-check.md) runs with all animation on, so it would catch movement that slows a test.

## Files

`apps/web/components/motion.tsx` holds the shared pieces, `start-gate.tsx` the start panel, `apps/web/lib/progress.ts`
the progress steps, and `apps/web/app/globals.css` the endless loops. Each component animates its own parts.

## Check it

Run a test on the page. Then switch on reduced motion in your system settings and reload.

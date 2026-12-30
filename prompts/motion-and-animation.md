# Motion and animation

How the page moves. Animation uses [Motion](https://motion.dev/docs), the `motion` package.

## Prompt

> Animate the dashboard with Motion for React. Let sections rise in one after another, numbers glide to new
> values, charts flow as they grow, box plots and dots spring into place, stars pop in, and panels open
> smoothly. Give buttons a small response to hover and press. Respect the reduced-motion setting, and make
> sure animation does not change the measurements.

## How it works

| Part | Movement |
|---|---|
| Page opening | The logo draws itself, and sections rise in one after another |
| Numbers | Glide to each new value; screen readers get only the real one |
| Speed charts | Each update flows into the next, then dots appear along the curve |
| Cards | Boxes, lines and dots spring to their place, also when the scale changes |
| Stars, map pins, theme icon | Pop, drop and turn into place |
| Panels, tips, status text | Open, close and fade |
| Buttons | Grow a little on hover and shrink when pressed |

- When a visitor's system asks for reduced motion, movement is switched off and numbers change at once.
  Fades stay.
- Motion's ready-made number component is a paid extra, so `GlidingNumber` does this with a free spring.
- Charts always use 160 curve points, because Motion can only blend shapes with the same number of points.
- The [accuracy check](accuracy-check.md) runs with all animation on, so it would catch movement that slows a test.

## Files

`apps/web/components/motion.tsx` holds the shared pieces. Each component animates its own parts.

## Check it

Run a test on the page. Then switch on reduced motion in your system settings and reload.

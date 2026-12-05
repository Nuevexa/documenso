import type { TCssVarsSchema } from '../types/css-vars';

/**
 * !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
 *
 * KEEP THIS FILE IN SYNC WITH `packages/ui/styles/theme.css` AND `packages/ui/styles/nuevexa-theme.css`.
 *
 * These are the light-mode default values for the CSS custom properties
 * defined under `:root` in the theme stylesheet, exposed here as hex strings
 * so they can be used as defaults for colour-picker UI components and other
 * places that don't render through CSS variables.
 *
 * If you change a value in `theme.css`, update it here too. There is NO
 * automated check linking the two files; they have drifted historically
 * and will drift again unless you update both.
 *
 * Computed via `colord({ h, s, l }).toHex()` — see the inline HSL comments
 * for the source-of-truth values from `theme.css`.
 *
 * !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
 */
export const DEFAULT_BRAND_COLORS = {
  background: '#ffffff', //              0 0% 100%
  foreground: '#101117', // 231.4 17.9% 7.6% (Nuevexa)
  muted: '#f7f7fc', // 240 45.5% 97.8% (Nuevexa)
  mutedForeground: '#595d6d', // 228 10.1% 38.8% (Nuevexa)
  popover: '#ffffff', //                 0 0% 100%
  popoverForeground: '#101117', // 231.4 17.9% 7.6% (Nuevexa)
  card: '#ffffff', //                    0 0% 100%
  cardBorder: '#e4e6ee', // 228 22.7% 91.4% (Nuevexa)
  cardForeground: '#101117', // 231.4 17.9% 7.6% (Nuevexa)
  fieldCard: '#f2f0ff', // 248 100% 97.1% (Nuevexa)
  fieldCardBorder: '#5956d8', // 241.4 62.5% 59.2% (Nuevexa)
  fieldCardForeground: '#101117', // 231.4 17.9% 7.6% (Nuevexa)
  widget: '#f7f7f7', //                  0 0% 97%
  widgetForeground: '#f2f2f2', //        0 0% 95%
  border: '#e4e6ee', // 228 22.7% 91.4% (Nuevexa)
  input: '#e4e6ee', // 228 22.7% 91.4% (Nuevexa)
  primary: '#5956d8', // 241.4 62.5% 59.2% (Nuevexa)
  primaryForeground: '#ffffff', // 0 0% 100% (Nuevexa)
  secondary: '#f7f7fc', // 240 45.5% 97.8% (Nuevexa)
  secondaryForeground: '#101117', // 231.4 17.9% 7.6% (Nuevexa)
  accent: '#f2f0ff', // 248 100% 97.1% (Nuevexa)
  accentForeground: '#4542c4', // 241.4 52.4% 51.4% (Nuevexa)
  destructive: '#ff0000', //             0 100% 50%
  destructiveForeground: '#f8fafc', //   210 40% 98%
  ring: '#5956d8', // 241.4 62.5% 59.2% (Nuevexa)
  warning: '#e1cb05', //                 54 96% 45%
  envelopeEditorBackground: '#fafaff', // 240 100% 99% (Nuevexa)
  // `cardBorderTint` is intentionally excluded from the colour-picker UI:
  // unlike the rest of these tokens it is consumed via `rgb(var(--token))`
  // (not `hsl(...)`) and stored as raw RGB triplets in `theme.css`. It does
  // not flow through `toNativeCssVars` and is not user-customisable from the
  // branding form. `radius` is a length, not a colour, so it lives in
  // `DEFAULT_BRAND_RADIUS` below.
} as const satisfies Record<keyof Omit<TCssVarsSchema, 'radius' | 'cardBorderTint'>, string>;

export const DEFAULT_BRAND_RADIUS = '0.625rem';

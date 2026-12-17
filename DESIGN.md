# Visual & Adaptive Card System

## Card Dimensions & Layout
- Standard business card aspect ratio: `aspect-[1.75/1]` (3.5 x 2 inches) on desktop grids, responsive width with `min-h-[210px]`.
- All templates must display: `full_name`, `role`, `company`, `tagline`, and up to 3 `tags`.

## Constrained Theme Presets (`TemplateEnum`)
Map every card to one of 4 Tailwind-styled React components:
1. `executive`: Clean serif typography, hairline borders, high whitespace, subtle monogram badge. Best for law, finance, consulting, enterprise.
2. `tech_modern`: Sans-serif geometric font, dark/slate surface option, subtle grid background, pill-shaped status/skill tags. Best for software, AI, startups, SaaS.
3. `creative_studio`: Asymmetric layout, bold oversized display typography, duotone accent block. Best for designers, artists, agencies, media.
4. `warm_local`: Rounded corners, soft organic background tints, friendly typography, prominent location/contact badge. Best for hospitality, retail, trades, wellness.

## Accent Tokens (`AccentEnum`)
`slate`, `emerald`, `indigo`, `amber`, `rose`, `teal` — mapped strictly to curated Tailwind classes in `frontend/src/lib/cardThemes.ts`.


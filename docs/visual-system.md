# Deda: visual system and learning route

## Product rule

The lesson is the unit of navigation. A reading step is a small part of that lesson, never an unrelated daily assignment. The intro names the lesson, shows the exact letters used in the planned cards, and previews actual words from those cards. A completed step contributes to the reading count on the same lesson and can be followed by another step immediately.

Reading progress counts cards the reader has worked through; it does not claim spoken-pronunciation mastery. Existing game scores remain separate and are labelled as game scores. Old unlocked lessons stay accessible. Finishing a lesson's reading cards also opens the next lesson, without writing invented block-game scores.

## Foundations

- Warm neutral page, paper surfaces, dark green primary actions, restrained terracotta emphasis.
- System sans-serif for interface text; Georgian script itself is the primary visual material.
- 10–14 px support text, 14–16 px body, 28–48 px product headings, large Georgian reading samples.
- Shared buttons, focus outlines, borders, letter keys, answer cards and semantic colour states.
- Flat surfaces and clear spacing replace stacked gradients, heavy shadows and decorative pills.
- Light/dark palettes use semantic CSS variables. Mobile layout is designed first, with wider layouts using the same hierarchy.

The new reusable CSS foundations live in `app/product-design.css`. The primary views are `ReadingLanding`, `ReadingCourse` and `ReadingStep`. The block-game controls use the same palette and control language while retaining their behaviour.

## Scope and tools

Editable design file: [Deda · Чтение по шагам](https://www.figma.com/design/RMpHbwD1lgJueCamlyi0FR).

The Figma connection is now working. The file contains the reading flow, all nine lesson card views, the combined course, favorites (including empty state), card reverse/help/completion, game choices/input/error/pieces/completion, the alphabet, menus and the new reader. Desktop compositions include a 1280 × 800 game, 1440 × 900 game and cards, and 1280/1440 reader layouts. The file uses editable text, auto layout, component instances and semantic color variables; complete-screen rasters were not imported.

Figma's advertised SF Pro font reported `hasMissingFont=true` after loading and could not be used for editable text properties. Mockups use Noto Sans and Noto Sans Georgian. Production keeps its existing system font stack and Georgian font support. This is an explicit font substitution, not a pixel-exact screenshot conversion.

Figma Starter reached its MCP call limit after saving the expanded designs. Only some composition screenshots were returned. All created roots reported zero missing fonts, but the full visual review remains incomplete. In the alphabet mockup the small reading hints need taller key instances; production alphabet keys and audio were not replaced by that mockup. See `screen-coverage.md` for verification boundaries.

The previous screenshot gallery was removed because it illustrated the old interface. Georgian letter composition now demonstrates the actual learning mechanism. Existing lesson content, audio assets, SEO metadata and public routes remain available.

## Verification

TypeScript, production build, lesson-letter validation and 26 domain tests pass. All 33 mapped alphabet audio files exist and are nonempty. This checks assets, not audible playback.

The implementation is deployed to a Vercel preview from [draft PR #4](https://github.com/AlbinaUshakova/Deda/pull/4). Browser review covered 390 × 844, 1280 × 800 and 1440 × 900, all nine card routes, keyboard flips/navigation, Favorites, game choices and typed answers, completion/continuation of a short reading step, Reader sources/new letters and dark-mode menus. Production/main is unchanged. Local server binding was blocked with `listen EPERM`, so verification uses Vercel. See `screen-coverage.md` for the specific interactions and remaining boundaries.

The shared visual rules now cover study cards, all/favorites, both game routes and menus. Exercise containers can scroll within the available height; old fixed viewport clipping is not treated as a responsive strategy. The course always exposes All lessons and Favorites, explaining the existing unlock rule for the combined deck.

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

TypeScript, production build, lesson-letter validation and 30 domain tests pass. All 33 mapped alphabet audio files exist and are nonempty. This checks assets, not audible playback.

The implementation is deployed to a Vercel preview from [draft PR #4](https://github.com/AlbinaUshakova/Deda/pull/4). Browser review covered 390 × 844, 1280 × 800 and 1440 × 900, all nine card routes, keyboard translation reveal/navigation, Favorites, game choices, completion/continuation of a short reading step, Reader sources/new letters and dark-mode menus. Production/main is unchanged. Local server binding was blocked with `listen EPERM`, so verification uses Vercel. See `screen-coverage.md` for the specific interactions and remaining boundaries.

The shared visual rules now cover study cards, all/favorites, both game routes and menus. Exercise containers can scroll within the available height; old fixed viewport clipping is not treated as a responsive strategy. The course always exposes All lessons and Favorites, explaining the existing unlock rule for the combined deck.

## Paired cards and compact spacing

Owner feedback on 2026-12-08 supersedes the earlier flip-card mockups. The shared study deck now has two adjacent cards at every screen width: Georgian on the left, an initially hidden translation on the right. Clicking the right card reveals its meaning while the source stays in place. A new card hides the translation again. Reading, meaning hints and Favorites use a common toolbar; navigation and auto-play controls sit below the pair in normal flow. The translation is a native button, with Space/Enter support and an explicit expanded state. Arrow navigation and the S shortcut remain available.

The study and game mascots and their reaction timers are removed. Game pieces are centered in their column without the previous negative translation. Score spacing no longer reserves a mascot slot. The lesson heading, homepage hero, course and Reader use smaller gaps and padding; source text, audio, game mechanics and saved progress remain intact. The existing Figma file retains the earlier card composition; this follow-up is represented by the implementation and verified preview.

Browser checks covered 320 × 740, 390 × 844, 1280 × 800 and 1440 × 900, including a long phrase with reading and meaning visible together, all nine decks, All lessons, Favorites, light/dark mode and auto-play controls. See `screen-coverage.md` for exact scenarios. No dependency was added.

## Four-choice answers only

Subsequent owner feedback removes manual answers completely. Game questions now have one response method: four real course answers. The mode tabs and answer field no longer take space, and an old saved input-mode setting is ignored. Small Favorites and topic selections keep their own questions while borrowing missing distractors from their source course; familiar letters are preferred. The updated game was verified on mobile and desktop, including a one-word Favorites set in both translation directions. Earlier Figma input-mode mockups are historical, not a supported product state.

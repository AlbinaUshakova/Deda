# Deda: coverage and remaining checks

Updated: 2026-12-08.

## Constraints

- Reading Georgian is the goal; translation remains an aid. Card browsing, reading checks and game scores must not claim the same learning result.
- Preserve all nine lessons, All lessons and Favorites, existing cards, images, game mechanics and saved progress keys.
- Preserve the 33-letter interactive alphabet and its existing audio files on the homepage. The header button scrolls to it on the homepage and opens it on learning screens.
- Laptop learning is a first-class use case, alongside mobile. Design sizes: 1280 × 800 and 1440 × 900, with mobile layouts around 390 px.

## Surfaces

| Surface | Routes / states | Code | Figma |
| --- | --- | --- | --- |
| Homepage | Hero, first reading, full sound alphabet, FAQ | Existing interaction preserved, shared shell connected | Mobile/desktop key sections; separate complete 33-letter panel |
| Course | Lessons 1–9, current step, locked/open/completed, reading and game counts | Shared route and existing unlock rules; All/Favorites/Reader are visible | Full nine-lesson route and nine card views with source content |
| Short reading | Intro, card, answer, feedback, result, continuation | Existing implementation; Reader link added after a step | Intro/learning/check/result |
| Lesson cards | `/study/ep1`–`ep9`, paired source/hidden translation, transliteration, hint, favorite, shuffle, auto interval, completion | Two adjacent faces on mobile and desktop; Georgian stays visible when translation is revealed; controls use normal flow | Earlier nine lesson views and shared state views; paired layout follows subsequent owner feedback |
| All lessons | `/study/all`, `/play/all` | Common deck UI and original access rule preserved | Combined deck and shared game views |
| Favorites | `/study/favorites`, `/play/favorites`, populated/empty/small set | Empty-state return action; game now filters the actual saved favorites, including legacy key | Populated, empty, empty game; shared game controls |
| Game | `/play/ep1`–`ep9`, four choices, wrong/correct, translation, figures, board, game over | Four choices only; typing and its mode preference removed; board and scoring retained | Earlier mobile/desktop mocks; input mode superseded by later owner feedback |
| Legacy game | `/blocks/*` | Same visual foundations and favorites filtering; heading cleaned up | Covered by the shared game design |
| Reader | `/reader?lesson=epN`, lesson/archive, strict/new letters, empty archive | New implementation using source course sentences | Desktop/mobile and empty archive |
| Alphabet overlay | Available from lessons, study, play and reader | Audio mechanism retained; no automatic overlap on learning routes | 33 editable letter instances; hint height needs correction |
| Menu | Theme, transcription | Common palette and readable control sizes | Menu view |
| Settings | Translation direction, target score | Existing settings and persistence retained | Settings view |
| Progress | Game statuses, reset confirmation | Text distinguishes game progress from reading | Progress and confirmation views |
| Feedback | Form, error/sending/success | Existing send logic; readable form and explicit accessible labels | Form and success views |
| Compatibility routes | `/auth`, `/login`, `/signup`, `/landing` | Existing redirects retained | No invented login screens |

The owner-only feedback administration route is not part of the learner navigation; its existing logic is unchanged. Direct legacy phrase/merged-deck handling remains in the content loader and receives the same shared study/game styles.

## Reader behavior

- First version has 13 curated short texts assembled from exact existing course-card lines, with their original translations. The first is a single sentence that can be read after the first five-card step. It does not call an external language model.
- Lesson mode uses the letters of the selected and earlier lessons. Archive mode derives its basis from completed reading-card IDs in the browser; a game score does not invent a read-word history.
- Strict mode rejects every text containing an unfamiliar Georgian letter. Optional new-letter mode identifies all unfamiliar letters, highlights them in the text and lets the learner play their existing letter sounds.
- Texts may introduce words made from familiar letters. The UI explains this distinction instead of claiming that every word has been mastered.
- Translation and approximate reading are optional. Reader use does not silently increase lesson reading counts or game scores.

## Verified

- Production build and TypeScript.
- 30 domain tests, including reading progression/continuation, game answer options, small selections with course distractors, favorites filtering, reader source integrity and strict/optional letter constraints.
- Every reader sentence exists in the corresponding source lesson. Every lesson has a suitable strict-mode text.
- All lesson cards pass the existing introduced-letter validator.
- All 33 alphabet audio mappings resolve to nonempty existing files.
- `git diff --check`.
- Figma creation results: all roots have editable layers/components and zero missing fonts. Desktop card and complete alphabet screenshots were inspected, plus the earlier core flow/landing/game-control/state screenshots.
- Live Vercel preview: layouts inspected at 390 × 844, 1280 × 800 and 1440 × 900. All nine study routes load 35 cards without horizontal overflow at 390 px.
- Browser interactions: one ArrowRight advances one card; Space toggles only the translation once; adding/removing a favorite changes the Favorites deck; a one-card Favorites game offers four answers.
- Game: four answer choices, rejected wrong choice and feedback, translation reveal, correct-answer transition to figures and dragging a 3 × 3 figure onto the board were exercised. Long question controls remain inside the card.
- Reading step: five reveals and five checks complete the step, save 5/35, and continue into the next five cards of the same lesson. Browser review exposed the need for a first sentence using only the actual first-step letters; the archive test now uses the real lesson-card ordering.
- Reader: lesson selection, strict letters, optional unfamiliar-letter highlighting and sound buttons, empty archive and archive counts were exercised. After the first five-card step, the updated preview offers “Первая фиалка” in strict archive mode with no new letters.
- Homepage alphabet: all 33 keys remain present; the header scrolls to them and letter buttons respond without console errors. Menus, settings, progress and feedback form were inspected in dark mode; light mode was restored.
- The latest owner-requested layout removes mascots from cards and games, centers the piece palette and keeps scores in a compact row. The duplicate global lesson label stays hidden on narrow screens; the lesson heading remains in the page body. Game question cards use normal document flow so long prompts and their controls stay inside the surface.

## Paired-card follow-up

- Verified preview: https://deda-h7x9xicud-albinas-projects-8f465142.vercel.app/study/ep1 (code commit `da25ee6`).
- All nine study routes render two adjacent faces, a hidden initial translation, 35 cards and no mascot at 390 × 844; document width equals viewport width.
- Click and Space reveal/hide the translation without replacing Georgian text. ArrowRight advances exactly once and closes the translation. The reading hint, letter-by-letter meaning hint and S/favorite shortcut work; populated and emptied Favorites retain the shared layout.
- At 320 × 740 the longest combined source/meaning card (lesson 5, card 26) with reading help fits in both adjacent faces. Text scroll widths do not exceed their allocated widths; content remains in normal flow.
- The combined deck retains 315 cards. Card layouts were inspected in light/dark mode, including 1440 × 900. The mobile interval selector is available; auto-advance was observed, stopped, and its original 1.5-second preference restored.
- Game inspection at 1280 × 800 and 390 × 844 confirms compact scores without the mascot, readable answer controls and a centered palette. Correct-answer transition and dragging a single-cell piece onto the board were exercised in dark mode.
- Homepage, course and reader spacing was reduced. Homepage desktop and course/reader mobile layouts were checked; no horizontal overflow or console errors were observed. All existing tests, TypeScript, lesson-letter validation and the production build pass.

## Four-choice-only follow-up

- Verified preview: https://deda-e615ighkd-albinas-projects-8f465142.vercel.app/play/ep1 (code commit `fd496cc`).
- Manual input, the mode switch, input focus/letter-cell state and the old stored mode preference are removed from the shared game. `/play/*` and `/blocks/*` use the same four-choice component.
- Small Favorites/topic selections retain their own question queue. When fewer than three valid distractors exist, they borrow real answers from the unfiltered source deck, preferring fewer unfamiliar Georgian letters. Alternative valid meanings and duplicate answers are excluded across both sources. Full decks continue to use their own distractors.
- Added regression checks for selections of one to three words, fallback letter preference, valid-meaning exclusion and deck isolation. Every one of the 315 source cards can be the only favorite and still receive four unique choices in both directions.
- Browser review at 1280 × 800 and 390 × 844 verified four buttons with zero answer inputs/mode switches, wrong-answer feedback, translation reveal/highlight, next question and the correct-answer transition to pieces. A one-word Favorites deck works in both translation directions. `/blocks/favorites` and `/play/all` also display four choices. Test favorites were removed and translation direction restored.
- Production build, TypeScript, all 30 tests, lesson-letter validation and whitespace checks pass. The latest code is in draft PR #4; production/main remains unchanged.

## Verification boundaries

- Audible playback was not independently heard. Audio asset existence, button interactions and absence of console errors were checked.
- Line clearing/game-over progression, every card's auto-play timing, feedback submission and destructive progress reset were not exercised end to end.
- Some Figma composition screenshots were blocked by the Starter MCP limit. Do not label all desktop/game/reader layouts visually approved. The alphabet mockup has clipped small hints and needs taller key instances.
- The implementation is deployed to a Vercel preview from draft PR #4. Production/main was not changed. Local server binding remains blocked with `EPERM`, so browser checks use the deployed preview.

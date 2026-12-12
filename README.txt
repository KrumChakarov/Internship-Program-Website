===========================================================
 README
 Krum Chakarov — Software Engineering Portfolio
===========================================================

1. WHAT THIS PROJECT IS
-----------------------
A four-page portfolio for a software engineering internship application.
It is written in English and built with plain HTML, CSS and JavaScript:
no framework, no build step and no database.

  index.html      The portfolio: hero, about, focus areas, study plan
                  and the Wikipedia "Explore" panel.
  practice.html   A spaced-repetition practice deck for C#, web and AI.
  prompts.html    A prompt library with variables, live preview and copy.
  roadmap.html    A learning roadmap with four tracks and sixteen
                  milestones, connected to the study plan.

The design language is based on the reference video: oversized display
type, a dark hero, a pill navigation, a stat strip and small editorial
labels. It was adapted to a personal portfolio, not copied literally.

2. RUNNING THE SITE
-------------------
1) Open the folder "Internship-Program-Website".
2) Double-click index.html.
3) Use the top navigation to open Practice, Prompts and Roadmap.

No installation is required. An internet connection is needed for the
Google Fonts (Space Grotesk and Inter) and the Wikipedia search; without
it the site falls back to system fonts and the local pages still work.

Optional local server:
  python -m http.server 8000
then open http://localhost:8000.

The repository also contains a GitHub Pages workflow
(.github/workflows/static.yml), so the folder can be published as-is.

3. PROJECT STRUCTURE
--------------------
index.html
practice.html
prompts.html
roadmap.html

css/
  base.css        Design tokens, light/dark/accent palettes, reset,
                  typography, shared helpers and reduced motion.
  layout.css      Header, hero, stat strip, section grids, footer and
                  the home-page responsive rules.
  components.css  Buttons, form fields, plan widgets, API results,
                  dialog, toast and small-screen form behaviour.
  pages.css       Shared hero and toolbars for the three lab pages,
                  plus practice, prompt studio and roadmap components.

js/
  theme-boot.js   Runs in <head>, applies the saved theme before paint.
  icons.js        Injects one inline SVG sprite into each page.
  core.js         Configuration, limits and shared helpers.
  storage.js      Guarded localStorage access, JSON helpers and the
                  legacy goal migration.
  shell.js        Shared theme/accent controls, fixed header, active
                  navigation, scroll reveal and toast notifications.
  validation.js   Pure validation functions for goals and search topics.
  api.js          Wikipedia REST client with typed errors.
  ui.js           Home-page rendering (plan, explore, dialog).
  app.js          Home-page state and events.
  practice.js     Practice deck: scheduling, review session, cards.
  prompts.js      Prompt library: categories, variables, copy, backup.
  roadmap.js      Roadmap: tracks, statuses, notes, study-plan sync.

README.txt        This file.
TESTS.txt         Manual checks with expected and actual results.
REPORT.txt        Short report on the work and what remains.
SOURCES.txt       Sources, tools and AI disclosure.

4. PAGES AND FEATURES
---------------------
Home (index.html)
  • Editorial hero with outline typography and a rotating stamp.
  • Light and dark themes plus three accent colours.
  • Study plan: add, complete, filter, progress ring and undo deletion.
  • Export/import the plan as JSON.
  • "Explore": live Wikipedia search with summaries, thumbnails and
    loading/empty/error/retry states.

Practice deck (practice.html)
  • 24 seeded cards across C#, web and AI; add, edit and delete cards.
  • Review session: reveal the answer, then grade Again / Hard / Good /
    Easy with the mouse or keys 1–4. Space reveals, Esc exits.
  • A five-box schedule decides when each card is due next:
    Again = today, Hard = tomorrow, Good/Easy = further out.
  • Due count, daily streak, weekly reviews and recall rate.
  • Deck filter, card search, JSON export/import with undo.

Prompt studio (prompts.html)
  • 11 seeded prompts across Explain, Code, Learn, Plan and Create.
  • Search, category filters and a favourites filter.
  • Every prompt can contain variables such as {{topic}}; the detail
    view builds an input per variable and updates the final text live.
  • Copy the finished prompt to the clipboard.
  • Add, edit, favourite and delete prompts; JSON export/import with undo.
  • Notes record which model was tested and what changed after testing.

Learning roadmap (roadmap.html)
  • Four tracks — Foundations, C#, Web and AI — with four milestones each.
  • Each milestone has prerequisites, a description and official links.
  • Status: To do / In progress / Done; per-track and overall progress.
  • "Next up" recommendation based on completed prerequisites.
  • A note per milestone, saved locally.
  • "Add to study plan" creates a goal on the home page (or links an
    existing one). Marking a milestone Done also completes its goal, and
    a goal completed on the home page is reflected back on the roadmap.
  • Status filters and a legend.

5. INPUT VALIDATION
-------------------
All rules are explicit and return readable messages.

Home page
  • Goal: required, 5–160 characters, not spaces only, no duplicates
    after trimming, collapsing spaces and lowercasing.
  • Search: required, 2–60 characters.
  • Live character counter, aria-invalid, role="alert" errors.

Practice deck
  • Card question: 3–160 characters.
  • Card answer: 3–240 characters.
  • Explanation: up to 300 characters.

Prompt studio
  • Title: 3–80 characters.
  • Template: 20–2000 characters.
  • Description: up to 160; model: up to 40; notes: up to 300.
  • Tags: comma separated, at most 8.

Roadmap
  • Milestone note: up to 300 characters.

Import
  • JSON files are size-limited (1 MB), shape-checked, normalised and
    de-duplicated where relevant; invalid items are skipped and counted.

6. REST API INTEGRATION
-----------------------
Provider: Wikipedia / Wikimedia, public API, no key required.

  Search:
    GET https://en.wikipedia.org/w/rest.php/v1/search/page?q=<query>&limit=6

  Summary:
    GET https://en.wikipedia.org/api/rest_v1/page/summary/<title>

Implementation notes:
  • fetch + AbortController; a new search cancels the previous request.
  • A 12-second timeout shows a friendly message.
  • HTTP errors, rate limiting (429) and network failures have separate
    messages, and the retry button repeats the last query.
  • API text is inserted with textContent, never as HTML. Excerpt HTML is
    converted to text with DOMParser.
  • Summaries are cached in memory; thumbnails use referrerpolicy.
  • Attribution and a link to the Wikimedia REST API are shown in the UI.

7. DATA AND STORAGE
-------------------
Everything stays in the browser; there is no account and no server.

  portfolio.goals.v1     study goals
  portfolio.theme        light or dark
  portfolio.accent       purple, green or yellow
  portfolio.filter       last study-plan filter
  portfolio.practice.v1  practice cards and review log
  portfolio.prompts.v1   prompt library
  portfolio.roadmap.v1   milestone statuses, notes and goal links

Export formats:
  plan      { app: "krum-portfolio", version: 1, exportedAt, goals }
  practice  { app: "krum-practice",   version: 1, exportedAt, cards, log }
  prompts   { app: "krum-prompts",    version: 1, exportedAt, prompts }

The first version stored its three default goals in Bulgarian; those exact
strings are translated once on load, so returning visitors do not see a
mixed-language plan.

8. CODE ORGANISATION
--------------------
Every JS file attaches one object to window.Portfolio. Pages load the
shared modules in dependency order (core → storage → shell → page), so the
site works when opened directly from disk, without a bundler or server.
Shell code (theme, navigation, toast) exists once and is reused by all four
pages. Page-specific state lives in its own module.

9. BROWSER SUPPORT
------------------
Current Chrome, Edge, Firefox and Safari. The site uses CSS custom
properties, color-mix(), <dialog>, IntersectionObserver, fetch,
AbortController and the Clipboard API with a fallback. Older browsers may
show a simpler layout; the local tools remain usable.

10. TESTING
-----------
The main flows were checked manually in Chrome and re-checked with a
headless Chrome script that clicks the real controls and compares the DOM:

  • empty, whitespace-only, too short, too long, duplicate and valid goals;
  • counters and aria-invalid behaviour;
  • add, complete, filter, delete with cancel/confirm and undo;
  • reload persistence, theme/accent persistence and legacy migration;
  • export content and import with valid, invalid and partly valid files;
  • Wikipedia search, summary, chips, empty results, network failure, retry;
  • practice: due count, reveal, grading, scheduling, streak, session end,
    card add/edit/delete, search, filters and JSON backup;
  • prompts: variables, live preview, copy, favourite, add/edit/delete,
    category/search/favourite filters and JSON backup;
  • roadmap: statuses, notes, next-up logic, filters, add-to-plan,
    goal completion and sync back to the home page;
  • navigation and theme/accent persistence across all four pages;
  • responsive layouts at 1440, 768, 390 and 320 px wide, with no
    horizontal overflow and the active mobile nav kept in view.

Details and expected/actual values are in TESTS.txt.

11. KNOWN LIMITATIONS / NEXT STEPS
----------------------------------
• No backend, accounts or cross-device sync. Data lives in one browser.
• Goals have no dates, deadlines or reminders yet.
• The roadmap is static content in js/roadmap.js; adding a milestone means
  editing that file.
• Practice uses a simple five-box schedule, not a full SM-2 algorithm.
• Import replaces the current data; it does not merge.
• No automated test suite is committed; checks are manual and
  semi-automated.
• Not yet tested with a real screen reader or on a physical phone.
• A personal logo and photography would make the design more distinctive.

12. TOOLS AND AI
----------------
Tools: Windows 11, Google Chrome + DevTools, a text editor, and the
Wikimedia REST API documentation. Fonts: Google Fonts (Space Grotesk,
Inter). Icons: inline SVG drawn for this project.

AI assistance was used for code review, explanations and parts of the
implementation. Every behaviour described above was verified in the
browser, and the validation rules and API/error states were tested with
real input.

# hikaru-card

Hikaru Ogasawara's business card and link page, built as a deck of cards: Hikaru's card, his project cards, then two
printed Magic: The Gathering–style cards. Static site in `site/` (HTML, CSS and plain ES modules), with no build step and no
runtime dependencies. Live at https://hikaru-card.vercel.app/.

## What's on the page

- **Two ways to browse**
  - **Plain mode** (the default on touch screens): one continuous page that scrolls freely, without stops. The scroll
    position drives the motion: pictures open, titles assemble letter by letter (`split.js`) and the rest follows at the
    hand's own pace, back and forth, and what is half open finishes when the scroll rests (`reveal.js`). Four gold corners fly
    from Hikaru's photo to each project's picture, taking its colour, and on to the printed cards. The mouse wheel and the
    keys glide instead of jumping (`glide.js`). From 1280 px wide, an index of every card sits beside the page. It lights the
    current card and glides to any card on click. Small pieces of the projects drift in the empty margins (`gutter.js`).
    Behind everything, a ribbon of light threads weaves down the page from picture to picture in each project's colour. Only
    the scroll moves it: it twists, ripples and trails behind the page, then eases out and lies still (`ribbon.js`, WebGL).
    Where the system asks for reduced motion the page is still, and an **Animações** button turns the motion on (saved in
    `localStorage`).
  - **TCG mode** (the default on mouse and trackpad devices; switch it with the **TCG** button): each card is a 3D object.
    Drag to turn it, **Flip** to see its back, **Reset** to straighten it. Scrolling leafs through the deck: the top card
    arcs away onto the passed pile and the next swings in from under it (`tcg.js`, `deck.js`, `tcg-dom.js`). Your choice is
    saved in `localStorage`. In this mode Hikaru's card and the project cards are **full-art Magic cards**: an image per card
    with its own art, solid plates and mana cost, generated with Higgsfield from one blueprint (`design/magic-frame`), with
    every word still live text and every button a real link laid on the plaques (see `docs/adr/0001`).
- **Three languages**: Português, English and 日本語, from the switch at the top. The choice is saved. Every text, label,
  image description and the résumé link follow it (`i18n.js`). On a switch, the letters on screen scramble where they are and
  then settle one by one in the new language: left to right in Portuguese and English, from the right edge and more at random
  in Japanese (`scramble.js`).
- **Critters**: Hikaru's five cats and three dogs, in their real order of size, and eight pixel characters walk along the
  ground in both modes (`critters.js`, `design/critters`). The pointer over one, or a tap, stops it and shows its
  name. Dragged, it hangs from the pointer; let go, it flies off with the hand's speed and spin, bounces off the window's edges
  and gets up, stretching with the speed and flattening with each knock; each has
  frames of its own for the air, the cats land on their feet and Darkrai floats down (`physics.js`). Shaken, each does a trick
  of its own: snow, coins, a wave, an explosion (`tricks.js`). There are toys on the ground: thrown, or now and then by
  themselves, the critters that like one run after it and play (`toys.js`). On a phone only the pets, Totodile and Darkrai
  are there, with a ball and a ball of yarn.
- **Accessibility**: real links and buttons, alt text in all three languages for every card image, and reduced-motion support:
  when the system asks for less motion (on Windows, "Animation effects" off), nothing tilts, swings, lifts or glides. The
  language scramble stays, because the letters change in place.

## Deck order

`site/index.html` holds the cards in this order (`tests/page.test.mjs` enforces it):

1. **Hikaru's card**: contacts (e-mail, LinkedIn, GitHub, résumé), focus, languages and an About section.
2. **Project cards**: Portfolio, AquaSense, ECOS, Ferrovia, Procurando o Fábio, the IoT safe and
   MyLarpList. A new project goes after the last one.
3. **Printed Magic cards**, always last, each in a slot of its own: Hikaru's Magic business card (`mtg-hikaru`), then Kōgen,
   Keeper of the Root (`mtg-kogen`).

### Adding a project card

Copy a project's `.deck-slot` after the last project and add its strings. For its Magic card, add it to `CARDS` in
`design/magic-frame/template.py`, draw the blueprint, and follow `design/magic-frame/prompts.md`: one pass for the complete
card, one that clears its text. Save the second as `site/img/frame-<card>.webp` and give the slot its line of variables in the
Magic frame block of `site/styles.css`.

### Adding a Magic card

1. Put the front (and back, if it has one) in `site/img/` as `.webp`, 920 px wide, with the phone number removed (see below).
2. Copy the last `.deck-slot` in `site/index.html` and give the copy its `data-card`, images and string keys.
3. Add the keys it names (`rail…`, `…Label`, `…Alt`, `…BackAlt`) to **all three** languages in `site/i18n.js`.
4. Update the order list and the alt-text count in `tests/page.test.mjs`, then run `npm test`.

## The phone number stays off the site

No page, card image, alt text or résumé on the site shows the phone number. A test checks the HTML and every string. The
originals in the Data Vault keep it.

- **Résumés**: copy `CV_Hikaru_Ogasawara_{PT,EN,JP}.pdf` from the Data Vault
  (`!games/workdump/CVs_Hikaru_Ogasawara/CVs/`) into a temporary folder as `hikaru-{pt,en,ja}.pdf`, then run
  `python scripts/strip-phone.py <that-folder> site/resume` (needs `pymupdf`). Re-run it whenever the CV changes.
- **Magic cards** taken off the site in 2026-12 (the script stays for if one returns): `python scripts/build-mtg-cards.py "<Data-Vault>/!games/workdump/MEISHIs_Final/MTG-idea/Hikaru" site/img <preview-folder>`
  (needs `pymupdf`, `numpy` and `Pillow`). It renders the PDFs at 920 px wide and writes the webps. It also saves PNG copies to
  the preview folder so you can check them.
  - On the business card backs, it removes the phone text from the PDF and keeps the e-mail centred where the line was.
  - On the two "Wanted" fronts, the phone is part of the flat artwork. The script covers it with the parchment from just
    below and sets the e-mail flush right where the line ended. These positions are measured for those two artworks. If the
    art changes, check the assertion message and the preview PNGs.

## Project layout

```
site/                  everything that is served
  index.html           the deck markup; an inline script sets the mode before first paint
  styles.css           both modes, the motion, the card faces
  app.js               start-up: language, mode switch, labels, wires the modules below
  i18n.js              STRINGS for pt / en / ja, language choice, age, résumé URL
  scramble.js          the language switch: characters scrambling into the new language
  deck.js              pure deck math: card poses, spring
  tcg.js / tcg-dom.js  3D card rotation (quaternions) and the TCG-mode deck in the page
  glide.js             plain mode: the wheel and the keys ease the page along
  reveal.js / split.js plain-mode scroll motion, the flying corners, letter-by-letter titles
  ribbon.js            plain mode: the ribbon of light threads behind the page (WebGL)
  gutter.js            plain mode on wide screens: the card index and the drifting margins
  critters.js          pixel-art walkers
  tricks.js            what each walker does when shaken
  physics.js           how a walker hangs from the hand, flies and lands
  img/  fonts/  resume/
scripts/               strip-phone.py (résumés), build-mtg-cards.py (Magic cards)
tests/                 node:test suites, one per module, plus page.test.mjs for the markup
design/                source art: card backs, logo and icons; magic-frame/: the Magic cards' blueprint, prompts and complete versions; critters/: the pets and the pixel characters; pictures/: plain mode's project pictures; logo/hikari-cards.svg: the site's icon, 光 with a hand of cards for its top strokes
docs/                  design specs and implementation plans (docs/superpowers), decisions (docs/adr), agent notes (docs/agents)
vercel.json            Vercel: serve ./site as is, clean URLs
wrangler.jsonc         Cloudflare Workers static assets: serve ./site
```

## Requirements

- Node 22 or newer for the tests. The site itself needs nothing installed.
- Python with `pymupdf` (and `numpy` and `Pillow` for the card script), only to regenerate the résumés or the card images.

## Test

    npm test

These run the `node:test` suites in `tests/`. They cover the deck math, the language scramble, the quaternion rotation, the paging, the
i18n keys in every language, the markup (deck order, links, alt texts, image sizes), and the check that the phone number
never appears.

## Preview locally

    python -m http.server -d site 8080

Then open http://localhost:8080. (`.claude/launch.json` holds the same command for the Claude desktop preview.)

## Deploy

- **Vercel**: the site is served straight from `site/` (`vercel.json`), with no build or install step. If the Vercel project is connected to this repository, pushing deploys it.
- **Cloudflare Workers** (static assets):

      npx wrangler login   # once
      npm run deploy       # runs the tests, then wrangler deploy

## Age

Set `BIRTH_DATE` (ISO `YYYY-MM-DD`) in `site/i18n.js`. While it's empty, the page shows 21.

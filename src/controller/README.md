# The controller redesign

A second version of the site, at `/controller.html`, drawn as one DJ controller with a camera moving over it. It sits
beside the live site and changes nothing in it: `index.html`, `src/App.tsx` and `src/components` are as they were, and
both versions read the same words from `src/content`. (`copy.ts` holds the few shorter lines this one shows first.)

Run `npm run dev` and open `/controller.html`; add `?intro` to replay the intro.

## What can move on its own

| Piece | Where | Needs |
| --- | --- | --- |
| Top bar, icon turning into a name | `nav/TopBar` | the current section's id |
| Footer sheet, its glass and motion | `sheet/FooterSheet`, `sheet/sheetMotion` | `createSheet`, given the four elements it moves |
| Name whose letters spring to the cursor | `sheet/SpringName` | nothing |
| Links that grow toward the cursor | `sheet/useSwell` | `data-swell` on each link |
| Cue button press | `mixer/CueButton` | nothing |
| Song cards | `cases/SongCard`, `cases/cardPose` | something to call `poseCard` as it scrolls |
| Case study reader | `cases/CaseReader` | nothing |
| Item with the site's own expand | `sections/OpenItem` | nothing |
| Summary list | `sections/SummaryList` | nothing |
| Code intro | `intro/CodeIntro` | nothing |
| Telling a swipe from its leftover glide | `scroll/pushReader` | nothing |
| Scroll as a threshold between sections | `scroll/thresholdScroll`, `scroll/track` | Lenis, and pinned sections |
| Knobs and volume sliders | `mixer/Knob`, `mixer/VolumeSlider` | a face: the board draws theirs |
| The drawn board and its camera | `board/` | a canvas |

`sheet/useSwell` and `sheet/SpringName` also use `lib/math`. The colours and fonts come from
`controller.css`, over the site's own tokens.

## How it fits together

`ControllerPage` renders the parts with React. `createController` finds them by `data-part`, then runs one loop that
reads the scroll, moves the camera, draws the board and moves the content over it. React hears back only when something
it renders has to change: the section, the front card, an open item that was scrolled away from.

## Not carried over yet

- The Skills & tools strip and the education row from Experience.
- Light mode: this version is always dark.
- SoundCloud and YouTube in the footer, until there are links for them.

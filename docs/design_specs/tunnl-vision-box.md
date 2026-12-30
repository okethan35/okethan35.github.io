# Design Spec: Tunnl Vision

Built. The art is `portfolio/art/tunnl_vision/box.html`. Rebuild it with
`node scripts/build-box.mjs tunnl_vision` from `portfolio/`, then run `npm run sprites`.

**Idea:** a mole that can finally read. It sits in its tunnel, in glasses, holding a page.

| Element | Source |
|---|---|
| Logo in stone, dirt and grass | The team's own logo, `art/tunnl_vision/logo.png` |
| Sky, clouds, grass and rocky soil | The app's background |
| Mole | The app's mascot, redrawn from scratch with glasses |
| Blue `#1976d2` | The app's upload button |
| "Unjumble your text!" | The text on that button |
| OpenDyslexic | The font the app puts on pages |

- Every step and tool on the box was checked against the code. Gemini is left off because
  the code never uses it.
- The box has no QR code. The product's page links to the repository, which is on a
  teammate's account.

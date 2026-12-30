# Design Spec: Boardify

Built. The art is `portfolio/art/boardify/box.html`. Rebuild it with
`node scripts/build-box.mjs boardify` from `portfolio/`, then run `npm run sprites`.

**Idea:** the box is the boarding pass. Headphone cord from an iPod loops into the
paper plane from the Boardify logo.

Everything comes from the app's own code and sketches:

| Element | Source |
|---|---|
| Cream `#f2e5c1`, gold `#dcc289`, near-black `#222` | App theme and logo |
| Brown `#995f24` side with a white sound code | The pass's Spotify code strip |
| Maroon `#803125` | "BOARDIFY" on the pass |
| Teal iPod and cord | The team's first pass sketch |
| Inter Bold and Courier Prime | Closest free match to the logo and to Courier New |
| From, To, Passenger, Carrier | The pass's real fields |

- The QR codes are real and open the GitHub repository.
- The sound code is decoration. It isn't a scannable Spotify code.
- An earlier draft said "Your year in music" and "Gate: top genre". Neither is true of
  the app, so they were dropped.

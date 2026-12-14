# Screenshot gallery

These screenshots were captured on 14 December 2026 from a local production build of the application at Git revision `5337600`. The [public demo](https://rumah-gadang-pdikm.web.app/) still displayed an earlier arrangement of the time and lighting controls on that date.

| View | Settings | Screenshot |
|---|---|---|
| Desktop exterior | Three-quarter Orbit view at noon, 1440 × 920 | [Desktop exterior](screenshots/desktop.jpg) |
| Museum interior | Interior preset at noon, 1440 × 920 | [Museum interior](screenshots/interior.jpg) |
| Night lighting | Three-quarter Orbit view at 20:00, 1440 × 920 | [Exterior at night](screenshots/night.jpg) |
| Mobile layout | Touch input and Orbit view at noon, 390 × 844 | [Mobile layout](screenshots/mobile.jpg) |

## Refresh the gallery

Install the dependencies and Chromium, then start the production preview:

```bash
npm ci
npx playwright install chromium
npm run build
npm run preview -- --host 127.0.0.1 --strictPort
```

Leave the preview running and capture the gallery from a second terminal:

```bash
npm run capture:docs
```

To capture another deployment, pass its URL with `npm run capture:docs -- <url>`.

The script writes four JPEGs to `docs/screenshots/`. Review the images, update the capture date and source here, and commit those changes together. The [verification guide](verification.md) describes browser checks and the historical evidence stored under `evidence/`. The source photographs have their own [attribution and license records](../references/sources.md).

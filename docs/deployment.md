# Deployment

The production site is configured for Firebase Hosting. The Firebase project alias and hosting site are recorded in [`.firebaserc`](../.firebaserc) and [`firebase.json`](../firebase.json). The public project URL referenced by the repository is <https://rumah-gadang-pdikm.web.app>.

## Build locally

```bash
npm ci
npm run build
npm run preview
```

The build creates `dist/`, which is the directory configured for Firebase Hosting. The build lifecycle hook synchronizes selected research and reference documents into `public/references/` before Vite bundles the site.

## Automated deployment

The GitHub Actions workflow in [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) gates deployment on the `build-and-test` job.

- PR previews are opt-in. The workflow deploys a seven-day preview only when a pull request targeting `main` has the `deploy-preview` label at the time the workflow is triggered. Add the label before the next source branch push to request a preview.
- Pushes to `main` and manual workflow dispatches on `main` may deploy the live channel.
- Both deploy jobs require the `FIREBASE_SERVICE_ACCOUNT` repository secret. If it is absent, the workflow skips the hosting action.

CI deployment status depends on repository settings and secrets. Check the workflow run and Firebase Hosting result before reporting a deployment as complete.

## Manual deployment

The npm `deploy` script runs `npm run build` followed by `firebase deploy --only hosting`. It targets the Firebase project configured in `.firebaserc`. Use it only from an authorized environment with the Firebase CLI installed and credentials for the intended project. A deployment changes the public site, so confirm the target and approval before running this command.

This guide describes the configured procedure. It does not claim that a deployment has been performed or that the live site currently matches this checkout.

## Hosting configuration

Firebase serves the contents of `dist/`. The configuration applies long-lived immutable caching to `/assets/**` and sets a Content Security Policy, `X-Content-Type-Options`, `Referrer-Policy`, and `Permissions-Policy` headers. Review these settings when adding external assets, APIs, embedded content, or new browser capabilities. The current content policy restricts scripts and connections to the same origin.

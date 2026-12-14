# Contributing

## Report a problem

For an app bug, include the steps to reproduce it, the expected and observed behavior, and your browser and device. For a correction to the reconstruction or a cultural description, identify the PDIKM feature or file and link to the supporting source. [Open a GitHub issue](https://github.com/Reiii0-0/Model-Rumah-Gadang/issues/new/choose).

## Prepare a change

- Use the [development guide](development.md) to set up the project. Consult the [architecture guide](architecture.md) for changes that span the model, scene, or controls.
- When changing the model, keep exterior geometry, interior surfaces, and walking collision bounds aligned. Reuse shared dimensions where possible.
- Update the relevant English guide when you change controls, scripts, setup, deployment, or known limitations. Preserve the evidence that explains existing design decisions.
- Keep `node_modules/`, local caches, and unrelated capture output out of the pull request. Remove credentials and private data from shared logs and screenshots.

## Source and cultural evidence

Use the [source notes](../references/sources.md) to identify which details are visible at PDIKM, which draw on other buildings, and which are interpretations. Describe visual approximations as such. Assign a motif name or meaning only when the evidence supports that identification for the specific PDIKM panel.

Keep original photographs intact. Link crops, texture maps, and other derivatives to their original files. Record the creator or institution credit, source URL, license, and access date for external material. Label AI-assisted material as an interpretation and record how it was made.

Check the terms for each external asset before reuse. The [repository README](../README.md#project-status-and-reuse) explains the status of the project source license.

## Open a pull request

Target `main` and use the pull request template. Run the checks relevant to your change and record their results. For changes to app behavior or rendering, follow the [verification guide](verification.md). Check desktop and narrow viewports for interface changes. Include the revision and browser environment with any visual evidence.

GitHub Actions runs verification for pull requests targeting `main`. With the `deploy-preview` label and Firebase credentials, the workflow can publish a [hosting preview](deployment.md#automated-deployment).

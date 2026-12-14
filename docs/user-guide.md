# User guide

This guide explains how to explore the Rumah Gadang PDIKM reconstruction in the browser. The model is an educational, photo-informed reconstruction. Its dimensions and details are not a measured survey of the building.

## Open the application

Open the [live demo](https://rumah-gadang-pdikm.web.app), or run the project locally with `npm install` followed by `npm run dev`. The application requires JavaScript and WebGL. The interface labels and component descriptions are available in Indonesian (`ID`) and Baso Minang (`MIN`).

## Choose a viewing mode

The mode switch above the model offers two ways to explore:

- **Orbit** rotates around the model and supports the view presets, zoom, pan, component framing, and camera tour.
- **Walk** provides a first-person route around the site, through the entrance, and inside the hall. Walk mode is intended for a keyboard and mouse and is unavailable on touch-only devices. It starts at the entrance path, or uses the current camera pose when that pose is a valid indoor position.

### Orbit controls

| Action | Mouse or touch | On-screen control |
| --- | --- | --- |
| Rotate the camera | Drag with the left mouse button or one finger | Choose a preset view |
| Zoom | Scroll the wheel or pinch with two fingers | `+` and `−` |
| Pan | Drag with the right mouse button or two fingers | — |
| Return to the default view | — | `Reset` |
| Frame a component | Select it in the 3D view or component list | Select a component |

The view presets are **Perspective**, **Front**, **Side**, **Back**, **Entrance** (`Masuk`), **Carving** (`Ukiran`), **Interior** (`Dalam`), and **Under the House** (`Kolong`). The back and side views show modeled surfaces; the associated interface notes identify views that rely on reconstruction assumptions.

Selecting an architectural component from the list frames it in Orbit mode. Selecting an interior object opens a cutaway if needed. The interface has separate **Architecture** and **Museum Collection** tabs. Selecting an item updates the detail card with its description and an evidence note. Press `Esc` to clear the current selection.

## Explore the model

- **Roof cutaway:** Choose `Open roof` (`Buka atap`) to hide the roof and interior ceiling, then choose it again to restore them. The cutaway is also available with `C`.
- **Doors:** Use `Open door` (`Buka pintu`) or press `D` to animate both entrance leaves.
- **Windows:** Use the window button to open or close the modeled shutters together. Individual windows can also be selected or clicked in the model.
- **Camera tour:** Choose `Camera tour` (`Tur kamera`) to rotate automatically. Manual camera interaction stops the tour.
- **Time of day:** Drag the time slider or choose Morning, Noon, Dusk, or Night. The cycle button runs an accelerated, stylized sun and moon path. It is a visual presentation, not an astronomical simulation.
- **Lighting:** The Lamps panel offers automatic behavior and separate indoor and outdoor groups. Individual controls cover chandelier, tube, garden, and path lights. Opening the settings menu exposes the exposure slider and the HD/photo carving texture comparison.
- **Language:** Use the `ID / MIN` button or press `L` to change interface language.
- **Sidebar:** Use the arrow beside the viewport to collapse or restore the component panel. The preference is saved in local storage when available.

### Keyboard shortcuts in Orbit mode

| Key | Action |
| --- | --- |
| `R` | Return to the default perspective |
| `D` | Open or close the entrance doors |
| `C` | Toggle the roof cutaway |
| `I` | Switch to the interior preset |
| `J` | Enter Walk mode |
| `N` | Toggle between the noon and night lighting presets |
| `T` | Start or stop the camera tour |
| `L` | Switch between Indonesian and Baso Minang |
| `Esc` | Clear the component selection or close an open dialog |

Shortcuts are ignored while a text input is focused, a dialog is open, or a browser modifier key is held.

## Walk mode

Use `W`, `A`, `S`, and `D` to move and hold `Shift` to run. Hold the left mouse button and drag to look around; a short click remains available for selecting model parts and interacting with doors. Press `E` near an entrance door to open or close it. The door can also be clicked within interaction range. Press `J` or `Esc` to return to Orbit mode. `L` and `N` remain available for language and lighting changes. Other letter shortcuts are disabled while walking so they do not conflict with movement.

When the site is opened with the `?debug` query parameter, the backtick key (`` ` ``) toggles the walk collider overlay. This diagnostic view is not part of the ordinary controls.

Walk mode uses a simple first-person controller rather than a general physics engine. The player collides with axis-aligned boxes, climbs discrete steps, and follows modeled floor levels. There is no jumping, gravity simulation, or mobile movement control. Door leaves do not push the player while they animate, and closing a door is prevented when the doorway is occupied.

## What the component lists contain

The **Architecture** tab contains the primary roof, body, supports and underfloor space, entrance stairs, porch and doors, windows, carved surfaces, interior, and site rangkiang. The **Museum Collection** tab provides descriptions for modeled collection categories such as textiles, ceremonial objects, musical instruments, household tools, and cultural records.

These entries explain the educational model. They do not claim to reproduce or inventory verified PDIKM artifacts. See [Sources and attributions](../references/sources.md) for the reference coverage and documented assumptions.

## Accessibility and device notes

The layout adapts to narrow screens, touch input is supported for Orbit mode, and the component list and controls use semantic buttons and keyboard-accessible tabs. Walk mode requires a keyboard and mouse. Rendering quality and performance depend on the browser, GPU, and WebGL implementation.

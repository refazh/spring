# Sprig

**Think visually. Connect freely. Present naturally.**

Sprig is a small, local-first web app for turning ideas into maps, boards, and presentations, without rebuilding the same work in separate tools. Like a sprig that branches out as it grows, it starts simple and lets your thoughts expand in whatever direction makes sense.

[![License: MIT](https://img.shields.io/badge/license-MIT-8256e9.svg)](LICENSE) [![Status: In development](https://img.shields.io/badge/status-in%20development-f59e0b.svg)](#project-status) [![No build step](https://img.shields.io/badge/build-none-159e88.svg)](#try-it-locally) [![Local-first](https://img.shields.io/badge/storage-local--first-4284db.svg)](#privacy-and-storage)

![Sprig mind map editor](docs/screenshots/mind-map.png)

## What is Sprig?

Sprig offers three connected ways to work with your ideas:

- **Mind map:** Give thoughts structure with a mind map, logic chart, or org chart. Add notes to topics, style them individually, draw cross-branch relationships, and present branches step by step.
- **Board:** **FigJam meets a red-string board.** Spread ideas out on a freeform canvas: profile cards, sticky notes, media, checklists, text, and stamps. Group them in sections, then connect them with labeled lines (the digital equivalent of red string between pins) to show relationships, dependencies, clues, or flow. It is open-ended enough for planning, research, storytelling, lessons, or any tangled idea you want to make sense of.
- **Present:** Share your thinking without rebuilding it as slides. Turn a mind map into a spatial **Canvas** tour or a clean **Slides** deck. Board mode has its own guided presentation flow and a Presentation Studio for arranging cards into custom slides.

Sprig runs entirely in your browser. No account, no backend, no build step.

## Screenshots

| Board mode: FigJam meets a red-string board | Slides presentation |
|---|---|
| ![Board mode with planning cards, sections, and labeled connections](docs/screenshots/board.png) | ![Slides presentation with a brace overview and presenter note](docs/screenshots/slides-presentation.png) |

![Canvas presentation showing a full map overview and topic note](docs/screenshots/canvas-presentation.png)

## Presentations

Press **Present** to walk through your work without rebuilding it as slides.

### Mind map presentation

Tour a mind map as a spatial **Canvas** or a clean **Slides** deck.

![Mind map presentation touring Lantern Fest branches in Canvas mode](docs/screenshots/mind-map-presentation.gif)

### Board presentation

Walk through board cards slide by slide. Each slide glides to its cards, dims the rest, and can show a caption plus private presenter notes.

![Board presentation moving chronologically through a four-day Kyoto travel plan](docs/screenshots/board-presentation.gif)

## Try it locally

No installation or build tools are required.

1. Download this repository (or clone it).
2. Open `index.html` in a modern browser.

For the smoothest experience with media embeds, storage, and fullscreen, serve the folder locally instead:

```bash
python -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000).

Chrome or Edge is recommended. For YouTube videos, use a local server rather than opening `index.html` directly from disk.

## Privacy and storage

Sprig is local-first. Your mind map and board are saved in your browser's LocalStorage, with no account and no server involved. Export JSON backups when you want to move or keep your work. Clearing browser data will remove local copies.

## Project status

**In development.** Sprig is an early MVP that is actively being built and refined. It is usable today, but features, data formats, and the interface may still change.

Sprig is built with plain HTML, CSS, and JavaScript, and is available under the [MIT License](LICENSE).

# Reverse Controls

A web-based game project built with HTML5 Canvas, CSS, and modular ES6 JavaScript.

## Project Structure

```text
reverse-controls/
├── index.html          # Main HTML entry point
├── css/
│   └── style.css       # Game layout and styling
├── src/
│   ├── main.js         # Entry point and requestAnimationFrame game loop
│   ├── game.js         # Core game state, update, and render logic
│   └── input.js        # Keyboard input handler with reverse-controls support
└── assets/
    ├── images/         # Sprites, tilesets, and backgrounds
    ├── audio/          # Sound effects and background music
    └── fonts/          # Custom typography
```

## Running Locally

Because `src/main.js` uses ES modules (`type="module"`), serve the folder with a local HTTP server (e.g., `npx serve .` or VS Code Live Server) rather than opening `index.html` directly via `file://`.

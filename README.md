# PlayTogether v2

A responsive multiplayer 2D game platform with four playable game prototypes: Drawing & Guessing, Hunter vs Survivors, Coffee Brewing Simulator, and Tree Evolution.

## Requirements
- Node.js 18 or newer (Node.js 22 is supported)
- npm

## Run on Windows
1. Extract the ZIP.
2. Open the `PlayTogether` folder in File Explorer.
3. Click the address bar, type `cmd`, and press Enter.
4. Run `npm install`.
5. Run `npm start`.
6. Visit `http://localhost:3000`.

To test multiplayer on the same computer, open multiple browser tabs, create a room in one, copy its four-character code, and join from the other tabs. The host can start when everyone in the room is ready. The host can start a solo room too.

## Controls
- Hunter / Coffee: WASD or arrow keys to move; Shift to sprint; E to interact; Space uses the ability. On touch screens, use the directional buttons and Interact.
- Drawing: the drawer chooses a private word and draws on the canvas. Other players type guesses in the chat panel.
- Tree Evolution: use the trait sliders and Water / Compost actions. The ecosystem advances in generations.

## What's included
- `server.js`: Node HTTP server, Socket.IO rooms, player presence, room readiness, drawing events and server-validated drawing guesses / points.
- `public/index.html`: platform, lobby, scoreboard and game layouts.
- `public/style.css`: responsive visual design and game-specific scenes.
- `public/app.js`: canvas rendering, movement, interactions, UI and client networking.

## Current prototype scope and limitations
This is a playable prototype, not a finished commercial game. The four game worlds are drawn procedurally with Canvas, so no external art pack is required. Drawing strokes and guesses synchronize in rooms, and the secret word is held on the server rather than included in public room state. Hunter movement and coffee movement are local-player driven with remote position display; the full hunter capture/rescue rules, full object collision and all game-state authority still need additional server-side implementation. Coffee preparation is a station-based interaction loop rather than a detailed fluid simulation. Tree Evolution models growth, water, generations and seedling population with simplified ecological rules. Global account persistence, friends, achievements, matchmaking, voice, and deployed public hosting are not included.

## Multiplayer hosting
The project uses Socket.IO and needs a Node.js host that supports persistent WebSocket connections. Static Firebase Hosting by itself cannot run `server.js`. For public multiplayer, deploy the complete Node application to a Node-capable service and configure its port as `process.env.PORT`.

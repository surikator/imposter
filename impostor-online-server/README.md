# IMPOSTOR Online Server App

A real cross-device online version of the Impostor party game.

## What it includes

- Node.js + Express server
- Socket.IO real-time multiplayer
- Public and private rooms
- Long room codes and shareable `/room/<code>` links
- Join as player or observer
- Max 10 active players per room
- Unlimited observers
- Pending player queue while a round is active
- Private role delivery: civilians receive the word, impostors receive only the theme clue
- Always gives impostors a final word guess
- SCORE and round history per room
- Score reset when setup/player roster changes
- 30 themes with 20+ words each
- Avatar emoji picker and 4096-color background grid

## Local setup

```bash
npm install
npm start
```

Open:

```text
http://localhost:3000
```

On another phone/computer on the same Wi-Fi, use your computer's LAN IP:

```text
http://YOUR-LAN-IP:3000
```

Example:

```text
http://192.168.1.20:3000
```

## Deploying online

This can be deployed to any Node host that supports WebSockets, such as Render, Railway, Fly.io, DigitalOcean, or a VPS.

Start command:

```bash
npm start
```

Environment variable:

```text
PORT=3000
```

Many platforms provide `PORT` automatically.

## Important production notes

This version stores rooms in server memory. That is fine for a party game prototype, but rooms disappear when the server restarts.

For heavier production use, add:

- Redis or a database for room persistence
- Rate limiting
- Room host/admin permissions
- Reconnection cleanup after a timeout
- HTTPS and secure deployment
- Optional profanity filtering for usernames and clues


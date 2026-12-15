# Titli Poker

A Texas Hold'em helper for playing with real cards at home. Enter the cards each player was dealt, street by street, and Titli Poker shows each player's best hand as the game goes. At the end it says who won and explains why.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000.

To use it from phones on the same Wi-Fi, start it with `npm run dev -- -H 0.0.0.0` and open `http://<this-computer's-IP>:3000` on the phone.

## Features

- 2 to 10 players with names
- Step-by-step flow: pre-flop, flop, turn, river, showdown
- Optional chip tracking: blinds, turn order, check/call/raise/fold/all-in, pot and side pots, rebuys
- Live best-hand label and strength bar for every player
- Showdown explanation: how the winning hand was made, why it beat each other hand (including kickers), and split pots
- Hand rankings cheat sheet and betting glossary
- "Random cards" button for practice
- Private mode (on by default) for one shared phone: a "pass the phone" screen for each player, cards face down until showdown, press and hold to peek at your own cards
- The game survives a page refresh (saved in the browser)

## Code map

- `src/lib/evaluator.ts`: hand evaluation (best 5 of 7)
- `src/lib/explain.ts`: plain-language "why X beat Y"
- `src/lib/game.ts`: game state, betting engine, side pots
- `src/components/`: UI (motion for animation)

# Knightfall: The Iron Kingdom — v0.9 Prototype

A colorful 2D cartoon-fantasy platformer prototype built with
HTML5 Canvas, CSS and vanilla JavaScript. No frameworks, no
build tools, no external assets.

## How to run

Double-click `index.html` (or open it in any modern desktop
browser — Chrome, Edge or Firefox). That's it.

Optionally you can serve the folder with any static file server.

## Controls

| Input | Action |
| --- | --- |
| A / D or ← / → | Move |
| Space, W or ↑ | Jump |
| J or Left Mouse | Shoot magic bolts |
| R | Restart the level (anytime) |
| M | Back to the main menu |
| P or 🔊 button | Music on / off |
| Enter | Start game (menu) |

## What's in v0.3

- 1280×720 canvas, scaled responsively (16:9)
- Sir Nova: run / jump / idle states, gravity, platform collision
- **10 levels** of rising difficulty, each with a unique layout and sky:
  1. Green Hills · 2. Sky Steps · 3. Iron Keep ·
  4. Crystal Peaks (narrow platforms) · 5. Ember Forge (island hops) ·
  6. The Iron Crown · 7. Shattered Ruins (crumble bridges + gliders) ·
  8. Skyforge Spire · 9. Fractured Falls (cracked causeways) ·
  10. The Iron Throne · 11. The Obsidian King (BOSS)
- **THE OBSIDIAN KING**: a giant crowned boss (12 hits) who spits
  three-fireball spreads, fires fast homing lasers that chase you,
  leaps at you and calls down falling stone walls - all at a fast
  pace. Orange, red-tank and blue-laser slimes fight at his side,
  and Sir Nova carries 15 magic bolts (they slowly recharge).
  Defeat the king to free the blue coin, then take the coin to
  win the game
- **Crumbling platforms**: sandy platforms shake and break ~half a
  second after you land, then rebuild after a short wait
- **Cracked platforms**: pale slabs split into two tumbling halves
  the moment you stand on them, then rebuild after a longer wait
- **Moving platforms**: wooden platforms glide back and forth on
  rails — hop on and they carry you across
- **Enemy variants**: fast slimes, dark-red tank slimes (3 hits),
  blue laser slimes that shoot at you (hard levels only), and
  friendly green heal slimes that give a heart when touched
- **Magic portal** at the end of each level — it only opens once every
  coin in the level is collected; the final portal triggers the victory screen
- **Level select** on the main menu (jump straight into any level)
- Try Again / R replays your current level with hearts refilled;
  M returns to the main menu; hearts carry over through portals
- Magic bolt shooting with a small cooldown
- 3 hearts, damage on enemy touch, GAME OVER + restart
- Collectible coins with a HUD progress counter
  (15/17/14/18/16/20/17/18/18/22 per level)
- Smooth side-scrolling camera with parallax sky/hills/clouds
- **Sound effects** synthesized in code (no audio files): shooting,
  coins, hurt, healing, slime defeat, game over, victory and portals
- Start menu and HOW TO PLAY screen

## Project structure

```
knightfall/
├── index.html        canvas + menu overlays
├── style.css         layout, 16:9 scaling, menu styling
└── js/
    ├── main.js       game loop, states, camera, collisions, HUD
    ├── player.js     Sir Nova: movement, health, drawing
    ├── enemy.js      patrolling gloom slimes
    ├── projectile.js magic bolts
    ├── level.js      all level data (platforms, coins, enemies, decor)
    ├── input.js      keyboard + mouse → game actions
    ├── audio.js      background music playlist
    └── sfx.js        synthesized sound effects (Web Audio)
```

The soundtrack lives in `music/` as a playlist - drop new tracks into
the folder and list them in `js/audio.js` (TRACKS array). They play in
order and loop. Music starts on your first click or key press (a
browser rule, not ours).

## Next steps (not in this prototype)

More levels, an actual goal/flag, more enemy types, sound effects,
touch controls, and splitting entity behavior further.

// ============================================================
// KNIGHTFALL: THE IRON KINGDOM - level.js
// All level data. Each entry in LEVELS is one level; the global
// `LEVEL` always points at the level currently being played
// (main.js switches it when you enter a portal or pick a level).
//
// Design rules for placement with the current player physics:
//   max step UP ~140px, max flat GAP ~180px, any drop is fine.
// ============================================================

const PORTAL_W = 60;   // portal hitbox + drawing size (shared)
const PORTAL_H = 110;

const LEVELS = [
  // ----------------------------------------------------------
  // LEVEL 1 - GREEN HILLS: the original starter level
  // ----------------------------------------------------------
  {
    name: 'GREEN HILLS',
    WORLD_WIDTH: 2560,
    DEATH_Y: 900,
    SPAWN: { x: 110, y: 560 },
    sky: { top: '#5db9ff', mid: '#9fd9ff', bottom: '#d8f3ff', hillFar: '#a5dd8c', hillNear: '#79c765', sunColor: '#ffe27a' },
    portal: { x: 2470, y: 510 },
    platforms: [
      { x: 0,    y: 620, w: 920,  h: 100, type: 'grass' },
      { x: 1100, y: 620, w: 1460, h: 100, type: 'grass' },
      { x: 360,  y: 505, w: 170,  h: 30,  type: 'stone' },
      { x: 640,  y: 395, w: 150,  h: 30,  type: 'stone' },
      { x: 950,  y: 485, w: 180,  h: 30,  type: 'stone' },
      { x: 1240, y: 480, w: 160,  h: 30,  type: 'stone' },
      { x: 1500, y: 370, w: 170,  h: 30,  type: 'stone' },
      { x: 1810, y: 495, w: 190,  h: 30,  type: 'stone' },
      { x: 2130, y: 410, w: 170,  h: 30,  type: 'stone' },
    ],
    coins: [
      { x: 210,  y: 560 }, { x: 260, y: 560 }, { x: 310, y: 560 },
      { x: 445,  y: 455 },
      { x: 715,  y: 345 },
      { x: 1000, y: 445 }, { x: 1060, y: 445 },
      { x: 1320, y: 430 },
      { x: 1585, y: 320 },
      { x: 1700, y: 565 }, { x: 1760, y: 565 },
      { x: 1905, y: 445 },
      { x: 2215, y: 360 },
      { x: 2380, y: 565 }, { x: 2430, y: 565 },
    ],
    enemies: [
      { x: 520,  y: 580, minX: 430,  maxX: 870 },
      { x: 1660, y: 580, minX: 1560, maxX: 2000 },
      { x: 1840, y: 455, minX: 1815, maxX: 1952 },
    ],
    healSlimes: [
      { x: 700, y: 584, minX: 640, maxX: 870 },
    ],
    clouds: [
      { x: 150,  y: 110, s: 1.0 },
      { x: 520,  y: 70,  s: 0.8 },
      { x: 900,  y: 150, s: 1.2 },
      { x: 1280, y: 90,  s: 0.9 },
      { x: 1620, y: 160, s: 1.1 },
      { x: 1950, y: 75,  s: 0.85 },
    ],
    hillsFar: [
      { x: 200,  w: 600, h: 150 },
      { x: 750,  w: 480, h: 110 },
      { x: 1300, w: 620, h: 170 },
      { x: 1850, w: 520, h: 120 },
    ],
    hillsNear: [
      { x: 420,  w: 520, h: 180 },
      { x: 1000, w: 460, h: 130 },
      { x: 1580, w: 560, h: 190 },
      { x: 2050, w: 500, h: 140 },
    ],
  },

  // ----------------------------------------------------------
  // LEVEL 2 - SKY STEPS: wider world, two pits, lots of platforms
  // ----------------------------------------------------------
  {
    name: 'SKY STEPS',
    WORLD_WIDTH: 2880,
    DEATH_Y: 900,
    SPAWN: { x: 100, y: 560 },
    sky: { top: '#ffd98f', mid: '#ffe7b8', bottom: '#fff3d9', hillFar: '#c9b0ef', hillNear: '#8fd076', sunColor: '#ffb050' },
    portal: { x: 2790, y: 510 },
    platforms: [
      { x: 0,    y: 620, w: 720,  h: 100, type: 'grass' },
      { x: 920,  y: 620, w: 680,  h: 100, type: 'grass' },
      { x: 1800, y: 620, w: 1080, h: 100, type: 'grass' },
      { x: 250,  y: 500, w: 170,  h: 30,  type: 'stone' },
      { x: 470,  y: 390, w: 150,  h: 30,  type: 'stone' },
      { x: 700,  y: 480, w: 170,  h: 30,  type: 'stone' },
      { x: 1050, y: 490, w: 160,  h: 30,  type: 'stone' },
      { x: 1290, y: 380, w: 160,  h: 30,  type: 'stone' },
      { x: 1500, y: 470, w: 150,  h: 30,  type: 'stone' },
      { x: 1700, y: 500, w: 150,  h: 30,  type: 'stone' },
      { x: 2050, y: 500, w: 180,  h: 30,  type: 'stone' },
      { x: 2330, y: 400, w: 170,  h: 30,  type: 'stone' },
      { x: 2570, y: 480, w: 170,  h: 30,  type: 'stone' },
    ],
    coins: [
      { x: 120,  y: 560 }, { x: 170, y: 560 },
      { x: 335,  y: 450 },
      { x: 545,  y: 340 },
      { x: 785,  y: 430 },
      { x: 990,  y: 565 },
      { x: 1130, y: 440 },
      { x: 1370, y: 330 },
      { x: 1440, y: 565 },
      { x: 1575, y: 420 },
      { x: 1775, y: 450 },
      { x: 1900, y: 565 }, { x: 1950, y: 565 },
      { x: 2140, y: 450 },
      { x: 2415, y: 350 },
      { x: 2655, y: 430 },
      { x: 2750, y: 565 },
    ],
    enemies: [
      { x: 300,  y: 580, minX: 240,  maxX: 670 },
      { x: 1250, y: 580, minX: 1160, maxX: 1550 },
      { x: 1540, y: 430, minX: 1505, maxX: 1600 },
      { x: 2150, y: 580, minX: 2060, maxX: 2520 },
    ],
    healSlimes: [
      { x: 1000, y: 584, minX: 940, maxX: 1180 },
    ],
    clouds: [
      { x: 200,  y: 100, s: 1.0 },
      { x: 600,  y: 70,  s: 0.85 },
      { x: 1000, y: 150, s: 1.15 },
      { x: 1400, y: 90,  s: 0.9 },
      { x: 1750, y: 140, s: 1.05 },
    ],
    hillsFar: [
      { x: 150,  w: 600, h: 150 },
      { x: 720,  w: 480, h: 110 },
      { x: 1300, w: 560, h: 170 },
      { x: 1900, w: 500, h: 120 },
    ],
    hillsNear: [
      { x: 350,  w: 520, h: 180 },
      { x: 950,  w: 460, h: 130 },
      { x: 1550, w: 540, h: 190 },
      { x: 2150, w: 480, h: 140 },
    ],
  },

  // ----------------------------------------------------------
  // LEVEL 3 - IRON KEEP: narrow grounds, big gaps, a high climb
  // ----------------------------------------------------------
  {
    name: 'IRON KEEP',
    WORLD_WIDTH: 2560,
    DEATH_Y: 900,
    SPAWN: { x: 90, y: 560 },
    sky: { top: '#39508f', mid: '#6a7fb8', bottom: '#a8bce0', hillFar: '#7a6ab0', hillNear: '#5a6a9a', sunColor: '#e8ecff' },
    portal: { x: 2440, y: 510 },
    platforms: [
      { x: 0,    y: 620, w: 560,  h: 100, type: 'grass' },
      { x: 980,  y: 620, w: 520,  h: 100, type: 'grass' },
      { x: 2200, y: 620, w: 360,  h: 100, type: 'grass' },
      { x: 300,  y: 480, w: 150,  h: 30,  type: 'stone' },
      { x: 520,  y: 370, w: 140,  h: 30,  type: 'stone' },
      { x: 730,  y: 300, w: 140,  h: 30,  type: 'stone' },
      { x: 640,  y: 490, w: 150,  h: 30,  type: 'stone' },
      { x: 850,  y: 420, w: 130,  h: 30,  type: 'stone' },
      { x: 1560, y: 490, w: 150,  h: 30,  type: 'stone' },
      { x: 1830, y: 390, w: 140,  h: 30,  type: 'stone' },
      { x: 2010, y: 300, w: 140,  h: 30,  type: 'stone' },
    ],
    coins: [
      { x: 150,  y: 560 },
      { x: 375,  y: 430 },
      { x: 590,  y: 320 },
      { x: 800,  y: 250 },
      { x: 715,  y: 440 },
      { x: 915,  y: 370 },
      { x: 1100, y: 565 }, { x: 1150, y: 565 }, { x: 1300, y: 565 },
      { x: 1635, y: 440 },
      { x: 1900, y: 340 },
      { x: 2080, y: 250 },
      { x: 2320, y: 565 }, { x: 2380, y: 565 },
    ],
    enemies: [
      { x: 380,  y: 580, minX: 60,   maxX: 510 },
      { x: 1050, y: 580, minX: 990,  maxX: 1180 },
      { x: 1350, y: 580, minX: 1250, maxX: 1450 },
      { x: 880,  y: 380, minX: 855,  maxX: 930 },
      { x: 2260, y: 580, minX: 2210, maxX: 2350 },
    ],
    healSlimes: [
      { x: 1150, y: 584, minX: 1100, maxX: 1300 },
    ],
    clouds: [
      { x: 150,  y: 110, s: 1.0 },
      { x: 520,  y: 70,  s: 0.85 },
      { x: 900,  y: 150, s: 1.1 },
      { x: 1300, y: 90,  s: 0.9 },
      { x: 1650, y: 160, s: 1.0 },
    ],
    hillsFar: [
      { x: 150,  w: 600, h: 150 },
      { x: 750,  w: 480, h: 110 },
      { x: 1300, w: 560, h: 160 },
    ],
    hillsNear: [
      { x: 300,  w: 520, h: 180 },
      { x: 950,  w: 460, h: 130 },
      { x: 1600, w: 540, h: 190 },
    ],
  },

  // ----------------------------------------------------------
  // LEVEL 4 - CRYSTAL PEAKS (hard): narrow platforms, slimes
  // guarding tiny perches, one fast slime per ground
  // ----------------------------------------------------------
  {
    name: 'CRYSTAL PEAKS',
    WORLD_WIDTH: 2880,
    DEATH_Y: 900,
    SPAWN: { x: 90, y: 560 },
    sky: { top: '#7ec8e8', mid: '#b8e4f5', bottom: '#e8f7ff', hillFar: '#d4ecf7', hillNear: '#a8d4e8', sunColor: '#f0f8ff' },
    portal: { x: 2700, y: 510 },
    platforms: [
      { x: 0,    y: 620, w: 480,  h: 100, type: 'grass' },
      { x: 1060, y: 620, w: 360,  h: 100, type: 'grass' },
      { x: 1960, y: 620, w: 920,  h: 100, type: 'grass' },
      // cracked climb + crossings (perches under slimes stay solid)
      { x: 260,  y: 490, w: 120,  h: 30,  type: 'cracked' },
      { x: 470,  y: 400, w: 110,  h: 30,  type: 'cracked' },
      { x: 660,  y: 330, w: 100,  h: 30,  type: 'cracked' },
      { x: 850,  y: 380, w: 100,  h: 30,  type: 'stone' },
      { x: 1020, y: 470, w: 120,  h: 30,  type: 'cracked' },
      { x: 1520, y: 500, w: 110,  h: 30,  type: 'cracked' },
      { x: 1700, y: 410, w: 100,  h: 30,  type: 'stone' },
      { x: 1820, y: 480, w: 110,  h: 30,  type: 'cracked' },
      { x: 2180, y: 490, w: 110,  h: 30,  type: 'cracked' },
      { x: 2380, y: 390, w: 100,  h: 30,  type: 'cracked' },
      { x: 2560, y: 300, w: 100,  h: 30,  type: 'cracked' },
    ],
    coins: [
      { x: 100,  y: 560 }, { x: 160, y: 560 },
      { x: 320,  y: 440 },
      { x: 525,  y: 350 },
      { x: 710,  y: 280 },
      { x: 770,  y: 240 },
      { x: 900,  y: 330 },
      { x: 1080, y: 420 },
      { x: 1200, y: 560 }, { x: 1300, y: 560 },
      { x: 1575, y: 450 },
      { x: 1750, y: 360 },
      { x: 1875, y: 430 },
      { x: 2050, y: 565 },
      { x: 2235, y: 440 },
      { x: 2430, y: 340 },
      { x: 2610, y: 250 },
      { x: 2660, y: 565 },
    ],
    enemies: [
      { x: 340,  y: 580, minX: 60,   maxX: 430 },
      { x: 870,  y: 340, minX: 855,  maxX: 900,  speed: 130 },
      { x: 1150, y: 580, minX: 1075, maxX: 1360, speed: 130 },
      { x: 1730, y: 370, minX: 1705, maxX: 1747 },
      { x: 2050, y: 580, minX: 1990, maxX: 2150 },
      { x: 2450, y: 580, minX: 2430, maxX: 2620, hp: 3 },
    ],
    healSlimes: [
      { x: 1250, y: 584, minX: 1200, maxX: 1350 },
    ],
    laserSlimes: [
      { x: 2250, y: 580, minX: 2200, maxX: 2350, kind: 'laser' },
    ],
    clouds: [
      { x: 200,  y: 100, s: 1.0 },
      { x: 600,  y: 70,  s: 0.85 },
      { x: 1000, y: 150, s: 1.15 },
      { x: 1400, y: 90,  s: 0.9 },
      { x: 1750, y: 140, s: 1.05 },
    ],
    hillsFar: [
      { x: 150,  w: 600, h: 150 },
      { x: 720,  w: 480, h: 110 },
      { x: 1300, w: 560, h: 170 },
      { x: 1900, w: 500, h: 120 },
    ],
    hillsNear: [
      { x: 350,  w: 520, h: 180 },
      { x: 950,  w: 460, h: 130 },
      { x: 1550, w: 540, h: 190 },
      { x: 2150, w: 480, h: 140 },
    ],
  },

  // ----------------------------------------------------------
  // LEVEL 5 - EMBER FORGE (harder): narrow island grounds,
  // long pit hops, tanky 3-hit slimes on the islands
  // ----------------------------------------------------------
  {
    name: 'EMBER FORGE',
    WORLD_WIDTH: 3200,
    DEATH_Y: 900,
    SPAWN: { x: 80, y: 560 },
    sky: { top: '#5c2a4a', mid: '#c95a3f', bottom: '#ffb27a', hillFar: '#8a4a5c', hillNear: '#6a3a4f', sunColor: '#ffd28f' },
    portal: { x: 3080, y: 510 },
    platforms: [
      { x: 0,    y: 620, w: 400,  h: 100, type: 'grass' },
      { x: 780,  y: 620, w: 300,  h: 100, type: 'grass' },
      { x: 1460, y: 620, w: 300,  h: 100, type: 'grass' },
      { x: 2140, y: 620, w: 300,  h: 100, type: 'grass' },
      { x: 2820, y: 620, w: 380,  h: 100, type: 'grass' },
      // cracked hop chain over the first pit (perches stay solid)
      { x: 200,  y: 480, w: 110,  h: 30,  type: 'cracked' },
      { x: 390,  y: 390, w: 100,  h: 30,  type: 'cracked' },
      { x: 550,  y: 500, w: 130,  h: 30,  type: 'cracked' },
      { x: 1230, y: 490, w: 120,  h: 30,  type: 'stone' },
      { x: 1870, y: 490, w: 130,  h: 30,  type: 'cracked' },
      { x: 2580, y: 490, w: 120,  h: 30,  type: 'stone' },
    ],
    coins: [
      { x: 80,   y: 560 },
      { x: 255,  y: 430 },
      { x: 440,  y: 340 },
      { x: 615,  y: 450 },
      { x: 840,  y: 565 }, { x: 1020, y: 565 },
      { x: 1290, y: 440 },
      { x: 1520, y: 565 }, { x: 1700, y: 565 },
      { x: 1935, y: 440 },
      { x: 2200, y: 565 }, { x: 2380, y: 565 },
      { x: 2640, y: 440 },
      { x: 2880, y: 565 }, { x: 2940, y: 565 }, { x: 3000, y: 565 },
    ],
    enemies: [
      { x: 200,  y: 580, minX: 40,   maxX: 350 },
      { x: 860,  y: 580, minX: 800,  maxX: 1030, hp: 3 },
      { x: 1560, y: 580, minX: 1480, maxX: 1600, speed: 125 },
      { x: 2240, y: 580, minX: 2170, maxX: 2380, hp: 3 },
      { x: 2900, y: 580, minX: 2840, maxX: 3070, speed: 125 },
      { x: 1250, y: 450, minX: 1235, maxX: 1297, speed: 125 },
      { x: 2600, y: 450, minX: 2585, maxX: 2647 },
    ],
    healSlimes: [
      { x: 850,  y: 584, minX: 800,  maxX: 1060 },
      { x: 2280, y: 584, minX: 2230, maxX: 2360 },
    ],
    laserSlimes: [
      { x: 1640, y: 580, minX: 1630, maxX: 1710, kind: 'laser' },
    ],
    clouds: [
      { x: 150,  y: 110, s: 1.0 },
      { x: 550,  y: 70,  s: 0.85 },
      { x: 950,  y: 150, s: 1.1 },
      { x: 1350, y: 90,  s: 0.9 },
      { x: 1750, y: 160, s: 1.0 },
    ],
    hillsFar: [
      { x: 150,  w: 600, h: 150 },
      { x: 750,  w: 480, h: 110 },
      { x: 1400, w: 560, h: 160 },
      { x: 2050, w: 520, h: 130 },
    ],
    hillsNear: [
      { x: 300,  w: 520, h: 180 },
      { x: 950,  w: 460, h: 130 },
      { x: 1650, w: 540, h: 190 },
      { x: 2300, w: 480, h: 140 },
    ],
  },

  // ----------------------------------------------------------
  // LEVEL 6 - THE IRON CROWN (hardest): everything at once -
  // fast + tanky slimes, narrow islands and a guarded portal
  // ----------------------------------------------------------
  {
    name: 'THE IRON CROWN',
    WORLD_WIDTH: 3200,
    DEATH_Y: 900,
    SPAWN: { x: 80, y: 560 },
    sky: { top: '#2a2450', mid: '#4a3a7f', bottom: '#8f7ab8', hillFar: '#5a4a8f', hillNear: '#3f3566', sunColor: '#ffe9a0' },
    portal: { x: 3080, y: 510 },
    platforms: [
      { x: 0,    y: 620, w: 360,  h: 100, type: 'grass' },
      { x: 720,  y: 620, w: 280,  h: 100, type: 'grass' },
      { x: 1360, y: 620, w: 240,  h: 100, type: 'grass' },
      { x: 1960, y: 620, w: 240,  h: 100, type: 'grass' },
      { x: 2560, y: 620, w: 640,  h: 100, type: 'grass' },
      // cracked platforms everywhere on The Iron Crown (the perch
      // under the tank slime stays solid)
      { x: 200,  y: 480, w: 110,  h: 30,  type: 'cracked' },
      { x: 700,  y: 390, w: 100,  h: 30,  type: 'cracked' },
      { x: 940,  y: 300, w: 100,  h: 30,  type: 'cracked' },
      { x: 1120, y: 240, w: 100,  h: 30,  type: 'cracked' },
      { x: 480,  y: 500, w: 120,  h: 30,  type: 'cracked' },
      { x: 1120, y: 490, w: 120,  h: 30,  type: 'cracked' },
      { x: 1700, y: 490, w: 120,  h: 30,  type: 'stone' },
      { x: 2300, y: 490, w: 120,  h: 30,  type: 'cracked' },
      { x: 2700, y: 490, w: 110,  h: 30,  type: 'cracked' },
      { x: 2880, y: 400, w: 100,  h: 30,  type: 'cracked' },
    ],
    coins: [
      { x: 70,   y: 560 },
      { x: 255,  y: 430 },
      { x: 750,  y: 340 },
      { x: 990,  y: 250 },
      { x: 1170, y: 190 },
      { x: 540,  y: 450 },
      { x: 800,  y: 565 }, { x: 940, y: 565 },
      { x: 1180, y: 440 },
      { x: 1420, y: 565 }, { x: 1540, y: 565 },
      { x: 1760, y: 440 },
      { x: 2020, y: 565 }, { x: 2140, y: 565 },
      { x: 2360, y: 440 },
      { x: 2620, y: 565 },
      { x: 2755, y: 440 },
      { x: 2930, y: 350 },
      { x: 3000, y: 565 }, { x: 3050, y: 565 },
    ],
    enemies: [
      { x: 150,  y: 580, minX: 40,   maxX: 305,  speed: 130 },
      { x: 225,  y: 440, minX: 205,  maxX: 257 },
      { x: 820,  y: 580, minX: 740,  maxX: 820,  hp: 3 },
      { x: 1420, y: 580, minX: 1380, maxX: 1550, speed: 130 },
      { x: 1720, y: 450, minX: 1705, maxX: 1765, hp: 3 },
      { x: 2020, y: 580, minX: 1980, maxX: 2150, speed: 130 },
      { x: 2600, y: 580, minX: 2580, maxX: 2680, hp: 3 },
      { x: 3010, y: 580, minX: 3000, maxX: 3100, speed: 130 },
    ],
    healSlimes: [
      { x: 2050, y: 584, minX: 1990, maxX: 2150 },
    ],
    laserSlimes: [
      { x: 860,  y: 580, minX: 830,  maxX: 945,  kind: 'laser' },
      { x: 2900, y: 580, minX: 2860, maxX: 2980, kind: 'laser' },
    ],
    clouds: [
      { x: 150,  y: 110, s: 1.0 },
      { x: 520,  y: 70,  s: 0.9 },
      { x: 920,  y: 150, s: 1.1 },
      { x: 1320, y: 90,  s: 0.9 },
      { x: 1720, y: 160, s: 1.0 },
    ],
    hillsFar: [
      { x: 200,  w: 600, h: 150 },
      { x: 850,  w: 480, h: 110 },
      { x: 1500, w: 560, h: 160 },
      { x: 2150, w: 520, h: 130 },
    ],
    hillsNear: [
      { x: 350,  w: 520, h: 180 },
      { x: 1050, w: 460, h: 130 },
      { x: 1750, w: 540, h: 190 },
      { x: 2400, w: 480, h: 140 },
    ],
  },

  // ----------------------------------------------------------
  // LEVEL 7 - SHATTERED RUINS (hard): crumbling bridges over
  // pits and the first swinging platforms to ride across
  // ----------------------------------------------------------
  {
    name: 'SHATTERED RUINS',
    WORLD_WIDTH: 3200,
    DEATH_Y: 900,
    SPAWN: { x: 80, y: 560 },
    sky: { top: '#4a8f7a', mid: '#8fc4a8', bottom: '#d4ecd8', hillFar: '#6a9f7a', hillNear: '#4f7f5f', sunColor: '#f5ffd9' },
    portal: { x: 3080, y: 510 },
    platforms: [
      { x: 0,    y: 620, w: 520,  h: 100, type: 'grass' },
      { x: 1140, y: 620, w: 340,  h: 100, type: 'grass' },
      { x: 1780, y: 620, w: 300,  h: 100, type: 'grass' },
      { x: 2660, y: 620, w: 540,  h: 100, type: 'grass' },
      // crumbling bridge over the first pit - keep moving!
      { x: 600,  y: 540, w: 110,  h: 30,  type: 'crumble' },
      { x: 780,  y: 540, w: 110,  h: 30,  type: 'crumble' },
      { x: 960,  y: 540, w: 110,  h: 30,  type: 'crumble' },
      // crumbling stair climb to the high coin (first step is cracked)
      { x: 2170, y: 510, w: 110,  h: 30,  type: 'cracked' },
      { x: 2340, y: 420, w: 110,  h: 30,  type: 'crumble' },
      { x: 2510, y: 330, w: 110,  h: 30,  type: 'crumble' },
      // wooden platforms gliding along rails
      { x: 1500, y: 540, w: 130, h: 26, range: 170, speed: 80, type: 'moving' },
      { x: 2840, y: 540, w: 130, h: 26, range: 140, speed: 80, type: 'moving' },
    ],
    coins: [
      { x: 90,   y: 560 }, { x: 150, y: 560 },
      { x: 655,  y: 490 }, { x: 835, y: 490 }, { x: 1015, y: 490 },
      { x: 1230, y: 565 }, { x: 1400, y: 565 },
      { x: 1560, y: 480 },
      { x: 1850, y: 565 }, { x: 2000, y: 565 },
      { x: 2225, y: 460 },
      { x: 2395, y: 370 },
      { x: 2565, y: 280 },
      { x: 2750, y: 565 }, { x: 2820, y: 565 },
      { x: 2900, y: 495 },
      { x: 3000, y: 565 },
    ],
    enemies: [
      { x: 300,  y: 580, minX: 60,   maxX: 320,  speed: 100 },
      { x: 1250, y: 580, minX: 1160, maxX: 1210, hp: 3 },
      { x: 1850, y: 580, minX: 1800, maxX: 2030, speed: 130 },
      { x: 1980, y: 580, minX: 1810, maxX: 2030, speed: 130 },
      { x: 2750, y: 580, minX: 2700, maxX: 2790, hp: 3 },
      { x: 2980, y: 580, minX: 2920, maxX: 3080, speed: 130 },
    ],
    healSlimes: [
      { x: 1300, y: 584, minX: 1220, maxX: 1420 },
      { x: 2820, y: 584, minX: 2800, maxX: 2870 },
    ],
    laserSlimes: [
      { x: 400, y: 580, minX: 340, maxX: 470, kind: 'laser' },
    ],
    clouds: [
      { x: 150,  y: 110, s: 1.0 },
      { x: 550,  y: 70,  s: 0.85 },
      { x: 950,  y: 150, s: 1.1 },
      { x: 1350, y: 90,  s: 0.9 },
      { x: 1750, y: 160, s: 1.0 },
    ],
    hillsFar: [
      { x: 150,  w: 600, h: 150 },
      { x: 750,  w: 480, h: 110 },
      { x: 1400, w: 560, h: 160 },
      { x: 2050, w: 520, h: 130 },
    ],
    hillsNear: [
      { x: 300,  w: 520, h: 180 },
      { x: 950,  w: 460, h: 130 },
      { x: 1650, w: 540, h: 190 },
      { x: 2300, w: 480, h: 140 },
    ],
  },

  // ----------------------------------------------------------
  // LEVEL 8 - SKYFORGE SPIRE (hardest): a swing-and-crumble
  // climb with the toughest slime guard mix in the game
  // ----------------------------------------------------------
  {
    name: 'SKYFORGE SPIRE',
    WORLD_WIDTH: 3200,
    DEATH_Y: 900,
    SPAWN: { x: 80, y: 560 },
    sky: { top: '#2a3a5c', mid: '#4a6a9f', bottom: '#9fc4e8', hillFar: '#3f5f8f', hillNear: '#2f4f6f', sunColor: '#e8f0ff' },
    portal: { x: 3120, y: 510 },
    platforms: [
      { x: 0,    y: 620, w: 400,  h: 100, type: 'grass' },
      { x: 1740, y: 620, w: 320,  h: 100, type: 'grass' },
      { x: 2340, y: 620, w: 300,  h: 100, type: 'grass' },
      { x: 3060, y: 620, w: 140,  h: 100, type: 'grass' },
      // stepping stones between the gliders (one cracked hop)
      { x: 680,  y: 470, w: 110,  h: 30,  type: 'cracked' },
      { x: 1080, y: 380, w: 110,  h: 30,  type: 'stone' },
      { x: 2040, y: 490, w: 110,  h: 30,  type: 'stone' },
      // wooden platforms gliding along rails
      { x: 420,  y: 540, w: 120, h: 26, range: 130, speed: 60, type: 'moving' },
      { x: 820,  y: 440, w: 120, h: 26, range: 130, speed: 65, type: 'moving' },
      { x: 2080, y: 460, w: 130, h: 26, range: 150, speed: 70, type: 'moving' },
      // crumbling runs
      { x: 1250, y: 420, w: 110,  h: 30,  type: 'crumble' },
      { x: 1420, y: 420, w: 110,  h: 30,  type: 'crumble' },
      { x: 1590, y: 420, w: 110,  h: 30,  type: 'crumble' },
      { x: 2720, y: 500, w: 110,  h: 30,  type: 'crumble' },
      { x: 2900, y: 500, w: 110,  h: 30,  type: 'crumble' },
    ],
    coins: [
      { x: 80,   y: 560 }, { x: 150, y: 560 },
      { x: 480,  y: 475 },
      { x: 680,  y: 420 },
      { x: 880,  y: 395 },
      { x: 1080, y: 330 },
      { x: 1305, y: 370 }, { x: 1475, y: 370 }, { x: 1645, y: 370 },
      { x: 1800, y: 565 }, { x: 1950, y: 565 },
      { x: 2095, y: 440 },
      { x: 2160, y: 320 },
      { x: 2420, y: 565 }, { x: 2560, y: 565 },
      { x: 2775, y: 450 }, { x: 2955, y: 450 },
      { x: 3100, y: 565 },
    ],
    enemies: [
      { x: 200,  y: 580, minX: 40,   maxX: 350,  speed: 130 },
      { x: 2065, y: 450, minX: 2045, maxX: 2097 },
      { x: 1820, y: 580, minX: 1760, maxX: 1940, hp: 3 },
      { x: 2400, y: 580, minX: 2360, maxX: 2560, hp: 3 },
      { x: 2450, y: 580, minX: 2360, maxX: 2550, speed: 130 },
      { x: 1105, y: 340, minX: 1085, maxX: 1127, speed: 130 },
      { x: 3100, y: 580, minX: 3070, maxX: 3150, hp: 3 },
    ],
    healSlimes: [
      { x: 1900, y: 584, minX: 1950, maxX: 2000 },
    ],
    laserSlimes: [
      { x: 1450, y: 380, minX: 1430, maxX: 1478, kind: 'laser' },
      { x: 2570, y: 580, minX: 2565, maxX: 2585, kind: 'laser' },
    ],
    clouds: [
      { x: 150,  y: 110, s: 1.0 },
      { x: 520,  y: 70,  s: 0.9 },
      { x: 920,  y: 150, s: 1.1 },
      { x: 1320, y: 90,  s: 0.9 },
      { x: 1720, y: 160, s: 1.0 },
    ],
    hillsFar: [
      { x: 200,  w: 600, h: 150 },
      { x: 850,  w: 480, h: 110 },
      { x: 1500, w: 560, h: 160 },
      { x: 2150, w: 520, h: 130 },
    ],
    hillsNear: [
      { x: 350,  w: 520, h: 180 },
      { x: 1050, w: 460, h: 130 },
      { x: 1750, w: 540, h: 190 },
      { x: 2400, w: 480, h: 140 },
    ],
  },

  // ----------------------------------------------------------
  // LEVEL 9 - FRACTURED FALLS (hard): long causeways of cracked
  // platforms - they split under your feet, so keep hopping!
  // ----------------------------------------------------------
  {
    name: 'FRACTURED FALLS',
    WORLD_WIDTH: 3200,
    DEATH_Y: 900,
    SPAWN: { x: 80, y: 560 },
    sky: { top: '#3a8f8f', mid: '#7fc4b8', bottom: '#d4f0e8', hillFar: '#5f9f97', hillNear: '#437f77', sunColor: '#f0fff0' },
    portal: { x: 3120, y: 510 },
    platforms: [
      { x: 0,    y: 620, w: 460,  h: 100, type: 'grass' },
      { x: 1000, y: 620, w: 300,  h: 100, type: 'grass' },
      { x: 1900, y: 620, w: 300,  h: 100, type: 'grass' },
      { x: 2880, y: 620, w: 320,  h: 100, type: 'grass' },
      // cracked causeway over the first pit
      { x: 560,  y: 540, w: 110,  h: 30,  type: 'cracked' },
      { x: 720,  y: 540, w: 110,  h: 30,  type: 'cracked' },
      { x: 880,  y: 540, w: 110,  h: 30,  type: 'cracked' },
      // the long cracked causeway over the second pit
      { x: 1360, y: 540, w: 110,  h: 30,  type: 'cracked' },
      { x: 1520, y: 540, w: 110,  h: 30,  type: 'cracked' },
      { x: 1680, y: 540, w: 110,  h: 30,  type: 'cracked' },
      { x: 1840, y: 540, w: 110,  h: 30,  type: 'cracked' },
      // high route: cracked steps, a stone rest, then a glider
      { x: 2260, y: 500, w: 110,  h: 30,  type: 'cracked' },
      { x: 2420, y: 420, w: 110,  h: 30,  type: 'stone' },
      { x: 2580, y: 340, w: 110,  h: 30,  type: 'cracked' },
      { x: 2760, y: 500, w: 130,  h: 26, range: 100, speed: 70, type: 'moving' },
    ],
    coins: [
      { x: 90,   y: 560 }, { x: 200, y: 560 },
      { x: 615,  y: 490 }, { x: 775, y: 490 }, { x: 935, y: 490 },
      { x: 1150, y: 565 },
      { x: 1415, y: 490 }, { x: 1575, y: 490 }, { x: 1735, y: 490 }, { x: 1895, y: 490 },
      { x: 1950, y: 565 }, { x: 2050, y: 565 },
      { x: 2315, y: 450 },
      { x: 2475, y: 370 },
      { x: 2635, y: 290 },
      { x: 2820, y: 450 },
      { x: 3000, y: 565 }, { x: 3060, y: 565 },
    ],
    enemies: [
      { x: 250,  y: 580, minX: 60,   maxX: 420,  speed: 110 },
      { x: 1100, y: 580, minX: 1020, maxX: 1260, hp: 3 },
      { x: 2000, y: 580, minX: 1920, maxX: 2030, speed: 130 },
      { x: 2450, y: 380, minX: 2425, maxX: 2515, speed: 100 },
    ],
    healSlimes: [
      { x: 2100, y: 584, minX: 2050, maxX: 2160 },
    ],
    laserSlimes: [
      { x: 380,  y: 580, minX: 330,  maxX: 440,  kind: 'laser' },
      { x: 2950, y: 580, minX: 2900, maxX: 3020, kind: 'laser' },
    ],
    clouds: [
      { x: 150,  y: 110, s: 1.0 },
      { x: 550,  y: 70,  s: 0.9 },
      { x: 950,  y: 150, s: 1.1 },
      { x: 1350, y: 90,  s: 0.9 },
      { x: 1750, y: 160, s: 1.0 },
    ],
    hillsFar: [
      { x: 150,  w: 600, h: 150 },
      { x: 750,  w: 480, h: 110 },
      { x: 1400, w: 560, h: 160 },
      { x: 2050, w: 520, h: 130 },
    ],
    hillsNear: [
      { x: 300,  w: 520, h: 180 },
      { x: 950,  w: 460, h: 130 },
      { x: 1650, w: 540, h: 190 },
      { x: 2300, w: 480, h: 140 },
    ],
  },

  // ----------------------------------------------------------
  // LEVEL 10 - THE IRON THRONE (final): every mechanic at once -
  // cracked bridges, a crumbling gauntlet under laser fire, a
  // glide across the void and a guarded throne approach
  // ----------------------------------------------------------
  {
    name: 'THE IRON THRONE',
    WORLD_WIDTH: 3200,
    DEATH_Y: 900,
    SPAWN: { x: 80, y: 560 },
    sky: { top: '#1f1f3a', mid: '#4a3a5f', bottom: '#8f6a8f', hillFar: '#3a2f52', hillNear: '#2a2340', sunColor: '#ffd9a0' },
    portal: { x: 3120, y: 510 },
    platforms: [
      { x: 0,    y: 620, w: 380,  h: 100, type: 'grass' },
      { x: 820,  y: 620, w: 240,  h: 100, type: 'grass' },
      { x: 1700, y: 620, w: 240,  h: 100, type: 'grass' },
      { x: 2600, y: 620, w: 600,  h: 100, type: 'grass' },
      // cracked bridge over the first pit
      { x: 440,  y: 540, w: 110,  h: 30,  type: 'cracked' },
      { x: 580,  y: 540, w: 110,  h: 30,  type: 'cracked' },
      { x: 720,  y: 540, w: 110,  h: 30,  type: 'cracked' },
      // crumbling gauntlet under the laser perch
      { x: 1120, y: 540, w: 110,  h: 30,  type: 'crumble' },
      { x: 1260, y: 540, w: 110,  h: 30,  type: 'crumble' },
      { x: 1400, y: 540, w: 110,  h: 30,  type: 'crumble' },
      { x: 1540, y: 540, w: 110,  h: 30,  type: 'crumble' },
      { x: 1300, y: 410, w: 120,  h: 30,  type: 'stone' },
      // glide across the void, then cracked hops to the throne
      { x: 2020, y: 520, w: 130,  h: 26, range: 160, speed: 75, type: 'moving' },
      { x: 2280, y: 440, w: 110,  h: 30,  type: 'cracked' },
      { x: 2440, y: 520, w: 110,  h: 30,  type: 'cracked' },
      // bonus perch guarded on the final approach
      { x: 2900, y: 490, w: 120,  h: 30,  type: 'stone' },
    ],
    coins: [
      { x: 70,   y: 560 }, { x: 160, y: 560 },
      { x: 495,  y: 490 }, { x: 635, y: 490 }, { x: 775, y: 490 },
      { x: 900,  y: 565 }, { x: 1000, y: 565 },
      { x: 1175, y: 490 }, { x: 1315, y: 490 }, { x: 1455, y: 490 }, { x: 1595, y: 490 },
      { x: 1360, y: 360 },
      { x: 1760, y: 565 }, { x: 1860, y: 565 },
      { x: 2100, y: 470 },
      { x: 2335, y: 390 }, { x: 2495, y: 470 },
      { x: 2700, y: 565 }, { x: 2800, y: 565 },
      { x: 2960, y: 440 },
      { x: 3040, y: 565 }, { x: 3090, y: 565 },
    ],
    enemies: [
      { x: 180,  y: 580, minX: 40,   maxX: 330,  speed: 120 },
      { x: 880,  y: 580, minX: 840,  maxX: 940,  hp: 3 },
      { x: 1780, y: 580, minX: 1720, maxX: 1900, speed: 130 },
      { x: 2700, y: 580, minX: 2650, maxX: 2800, hp: 3 },
      { x: 2900, y: 580, minX: 2830, maxX: 2960, speed: 130 },
      { x: 2940, y: 450, minX: 2905, maxX: 3005, speed: 110 },
    ],
    healSlimes: [
      { x: 1000, y: 584, minX: 975,  maxX: 1050 },
      { x: 1850, y: 584, minX: 1810, maxX: 1930 },
    ],
    laserSlimes: [
      { x: 1330, y: 370, minX: 1305, maxX: 1395, kind: 'laser' },
      { x: 3040, y: 580, minX: 3020, maxX: 3070, kind: 'laser' },
    ],
    clouds: [
      { x: 150,  y: 110, s: 1.0 },
      { x: 550,  y: 70,  s: 0.9 },
      { x: 950,  y: 150, s: 1.1 },
      { x: 1350, y: 90,  s: 0.9 },
      { x: 1750, y: 160, s: 1.0 },
    ],
    hillsFar: [
      { x: 200,  w: 600, h: 150 },
      { x: 850,  w: 480, h: 110 },
      { x: 1500, w: 560, h: 160 },
      { x: 2150, w: 520, h: 130 },
    ],
    hillsNear: [
      { x: 350,  w: 520, h: 180 },
      { x: 1050, w: 460, h: 130 },
      { x: 1750, w: 540, h: 190 },
      { x: 2400, w: 480, h: 140 },
    ],
  },

  // ----------------------------------------------------------
  // LEVEL 12 - GRAY HOLLOW: the first gray shooters. They stand
  // still, soak 10 hp of bolts, and only snap back at you when a
  // bolt lands on them (a 20% roll every hit).
  // ----------------------------------------------------------
  {
    name: 'GRAY HOLLOW',
    WORLD_WIDTH: 3200,
    DEATH_Y: 900,
    SPAWN: { x: 80, y: 560 },
    sky: { top: '#5a6472', mid: '#8d97a3', bottom: '#c9d2da', hillFar: '#7f8a96', hillNear: '#636d78', sunColor: '#eef2f8' },
    portal: { x: 3120, y: 510 },
    platforms: [
      { x: 0,    y: 620, w: 460,  h: 100, type: 'grass' },
      { x: 1000, y: 620, w: 360,  h: 100, type: 'grass' },
      { x: 1900, y: 620, w: 360,  h: 100, type: 'grass' },
      { x: 2880, y: 620, w: 320,  h: 100, type: 'grass' },
      // cracked hop chain over the first pit
      { x: 560,  y: 540, w: 110,  h: 30,  type: 'cracked' },
      { x: 720,  y: 540, w: 110,  h: 30,  type: 'cracked' },
      { x: 880,  y: 540, w: 110,  h: 30,  type: 'cracked' },
      // stone reliefs to shoot the shooters from
      { x: 1100, y: 470, w: 120,  h: 30,  type: 'stone' },
      { x: 1380, y: 420, w: 110,  h: 30,  type: 'stone' },
      // second pit: stepping stones across the sand
      { x: 1430, y: 580, w: 110,  h: 40,  type: 'stone' },
      { x: 1600, y: 580, w: 110,  h: 40,  type: 'stone' },
      { x: 1770, y: 580, w: 110,  h: 40,  type: 'stone' },
      // high perch guarded by a shooter
      { x: 2360, y: 470, w: 120,  h: 30,  type: 'stone' },
      { x: 2650, y: 420, w: 110,  h: 30,  type: 'stone' },
    ],
    coins: [
      { x: 90,   y: 560 }, { x: 180, y: 560 },
      { x: 615,  y: 490 }, { x: 775, y: 490 }, { x: 935, y: 490 },
      { x: 1080, y: 565 }, { x: 1160, y: 420 },
      { x: 1435, y: 370 },
      { x: 1485, y: 530 }, { x: 1655, y: 530 }, { x: 1825, y: 530 },
      { x: 1980, y: 565 }, { x: 2100, y: 565 },
      { x: 2420, y: 420 },
      { x: 2705, y: 370 },
      { x: 2950, y: 565 }, { x: 3060, y: 565 },
    ],
    enemies: [
      { x: 200,  y: 580, minX: 60,   maxX: 400,  speed: 110 },
      { x: 1200, y: 580, minX: 1050, maxX: 1320 },
      { x: 2050, y: 580, minX: 1950, maxX: 2220 },
      { x: 2950, y: 580, minX: 2900, maxX: 3100, speed: 120 },
    ],
    healSlimes: [
      { x: 1100, y: 584, minX: 1050, maxX: 1200 },
      { x: 2100, y: 584, minX: 2050, maxX: 2200 },
    ],
    laserSlimes: [
      { x: 1080, y: 580, minX: 1020, maxX: 1150, kind: 'laser' },
    ],
    shooterSlimes: [
      { x: 1400, y: 380, minX: 1390, maxX: 1415, kind: 'shooter' },  // on the stone perch
      { x: 2400, y: 430, minX: 2395, maxX: 2425, kind: 'shooter' },
      { x: 3000, y: 580, minX: 2990, maxX: 3015, kind: 'shooter' },
    ],
    clouds: [
      { x: 180,  y: 110, s: 1.0 },
      { x: 620,  y: 70,  s: 0.85 },
      { x: 1100, y: 150, s: 1.1 },
      { x: 1600, y: 90,  s: 0.9 },
      { x: 2100, y: 160, s: 1.0 },
    ],
    hillsFar: [
      { x: 180,  w: 600, h: 150 },
      { x: 850,  w: 480, h: 110 },
      { x: 1500, w: 560, h: 160 },
      { x: 2150, w: 520, h: 130 },
    ],
    hillsNear: [
      { x: 350,  w: 520, h: 180 },
      { x: 1050, w: 460, h: 130 },
      { x: 1750, w: 540, h: 190 },
      { x: 2400, w: 480, h: 140 },
    ],
  },

  // ----------------------------------------------------------
  // LEVEL 13 - ASHEN MARCH: two shooters at a time and a corpse
  // of falling ash. Shoot them from a distance, never up close.
  // ----------------------------------------------------------
  {
    name: 'ASHEN MARCH',
    WORLD_WIDTH: 3200,
    DEATH_Y: 900,
    SPAWN: { x: 80, y: 560 },
    sky: { top: '#3a3730', mid: '#6b6355', bottom: '#a89f8c', hillFar: '#5c5548', hillNear: '#453f36', sunColor: '#ffdca8' },
    portal: { x: 3120, y: 510 },
    platforms: [
      { x: 0,    y: 620, w: 400,  h: 100, type: 'grass' },
      { x: 760,  y: 620, w: 300,  h: 100, type: 'grass' },
      { x: 1560, y: 620, w: 300,  h: 100, type: 'grass' },
      { x: 2360, y: 620, w: 300,  h: 100, type: 'grass' },
      { x: 3000, y: 620, w: 200,  h: 100, type: 'grass' },
      // cracked causeways between the islands
      { x: 450,  y: 540, w: 110,  h: 30,  type: 'cracked' },
      { x: 610,  y: 540, w: 110,  h: 30,  type: 'cracked' },
      { x: 1160, y: 540, w: 110,  h: 30,  type: 'cracked' },
      { x: 1320, y: 540, w: 110,  h: 30,  type: 'cracked' },
      { x: 1960, y: 540, w: 110,  h: 30,  type: 'cracked' },
      { x: 2120, y: 540, w: 110,  h: 30,  type: 'cracked' },
      { x: 2720, y: 540, w: 110,  h: 30,  type: 'cracked' },
      { x: 2880, y: 540, w: 110,  h: 30,  type: 'cracked' },
      // high shooting perches
      { x: 900,  y: 460, w: 120,  h: 30,  type: 'stone' },
      { x: 1700, y: 400, w: 110,  h: 30,  type: 'stone' },
      { x: 2500, y: 460, w: 120,  h: 30,  type: 'stone' },
    ],
    coins: [
      { x: 80,   y: 560 }, { x: 220, y: 560 },
      { x: 505,  y: 490 }, { x: 665, y: 490 },
      { x: 820,  y: 565 }, { x: 960, y: 410 },
      { x: 1215, y: 490 }, { x: 1375, y: 490 },
      { x: 1620, y: 565 }, { x: 1760, y: 350 },
      { x: 2015, y: 490 }, { x: 2175, y: 490 },
      { x: 2420, y: 565 }, { x: 2560, y: 410 },
      { x: 2775, y: 490 }, { x: 2935, y: 490 },
      { x: 3050, y: 565 }, { x: 3100, y: 565 },
    ],
    enemies: [
      { x: 180,  y: 580, minX: 60,   maxX: 340,  speed: 120 },
      { x: 820,  y: 580, minX: 780,  maxX: 1010, speed: 120 },
      { x: 1620, y: 580, minX: 1580, maxX: 1820, speed: 125 },
      { x: 2420, y: 580, minX: 2380, maxX: 2620, speed: 125 },
      { x: 3050, y: 580, minX: 3020, maxX: 3160, speed: 130 },
    ],
    healSlimes: [
      { x: 2400, y: 584, minX: 2370, maxX: 2500 },
    ],
    laserSlimes: [
      { x: 1350, y: 500, minX: 1335, maxX: 1385, kind: 'laser' },  // resting on the cracked slab
    ],
    shooterSlimes: [
      { x: 950,  y: 420, minX: 940,  maxX: 970,  kind: 'shooter' },
      { x: 1750, y: 360, minX: 1740, maxX: 1770, kind: 'shooter' },
      { x: 2550, y: 420, minX: 2540, maxX: 2570, kind: 'shooter' },
      { x: 2130, y: 500, minX: 2125, maxX: 2160, kind: 'shooter' },  // on the cracked slab
    ],
    clouds: [
      { x: 200,  y: 110, s: 1.0 },
      { x: 700,  y: 70,  s: 0.85 },
      { x: 1200, y: 150, s: 1.1 },
      { x: 1700, y: 90,  s: 0.9 },
      { x: 2200, y: 160, s: 1.0 },
    ],
    hillsFar: [
      { x: 200,  w: 600, h: 150 },
      { x: 900,  w: 480, h: 110 },
      { x: 1550, w: 560, h: 160 },
      { x: 2200, w: 520, h: 130 },
    ],
    hillsNear: [
      { x: 380,  w: 520, h: 180 },
      { x: 1100, w: 460, h: 130 },
      { x: 1800, w: 540, h: 190 },
      { x: 2450, w: 480, h: 140 },
    ],
  },

  // ----------------------------------------------------------
  // LEVEL 14 - THE SUNKEN COIL: a nest of gray shooters... and
  // THE BURROWER, a snake under the sand that guards the last
  // coin. Nothing ends this level but killing it.
  // ----------------------------------------------------------
  {
    name: 'THE SUNKEN COIL',
    WORLD_WIDTH: 3200,
    DEATH_Y: 900,
    SPAWN: { x: 80, y: 560 },
    sky: { top: '#4a3a2a', mid: '#a8804a', bottom: '#f0d0a0', hillFar: '#8f6a42', hillNear: '#6a4f30', sunColor: '#ffc06a' },
    portal: { x: 3100, y: 510 },
    platforms: [
      // one unbroken floor: no pits to fall into on this level.
      // (cracked hops were removed so the whole level is solid ground)
      { x: 0,    y: 620, w: 3200, h: 100, type: 'grass' },
      // safe stone ledges above the snake's hunting ground -
      // the high ground near the last coin
      { x: 2150, y: 360, w: 150,  h: 30,  type: 'stone' },
      { x: 2450, y: 360, w: 150,  h: 30,  type: 'stone' },
    ],
    coins: [
      { x: 80,   y: 560 }, { x: 230, y: 560 },
      { x: 635,  y: 560 }, { x: 795, y: 560 },
      { x: 980,  y: 560 },
      { x: 1405, y: 560 }, { x: 1565, y: 560 }, { x: 1725, y: 560 },
      { x: 1980, y: 560 }, { x: 2120, y: 560 },
      { x: 2405, y: 560 }, { x: 2565, y: 560 },
      { x: 2920, y: 560 }, { x: 3020, y: 560 },
      { x: 3140, y: 480 },   // the last coin: buried with the snake
    ],
    enemies: [
      { x: 240,  y: 580, minX: 60,   maxX: 440,  speed: 120 },
      { x: 1000, y: 580, minX: 940,  maxX: 1200, speed: 125 },
      { x: 2000, y: 580, minX: 1940, maxX: 2220, speed: 130 },
      { x: 2900, y: 580, minX: 2880, maxX: 3040, speed: 120 },
    ],
    healSlimes: [
      { x: 2920, y: 584, minX: 2880, maxX: 3000 },
    ],
    shooterSlimes: [
      { x: 1400, y: 580, minX: 1395, maxX: 1425, kind: 'shooter' },
      { x: 2220, y: 320, minX: 2210, maxX: 2240, kind: 'shooter' },
      { x: 2500, y: 320, minX: 2490, maxX: 2520, kind: 'shooter' },
    ],
    // THE BURROWER. He lives with his coil under the sand; the last
    // coin hangs from his tail above the ground.
    snake: {
      x: 2700, y: 560,
      minX: 2320, maxX: 3140,
      hp: 24,
      coin: { x: 3140, y: 480 },
    },
    clouds: [
      { x: 200,  y: 110, s: 1.0 },
      { x: 700,  y: 70,  s: 0.85 },
      { x: 1250, y: 150, s: 1.1 },
      { x: 1800, y: 90,  s: 0.9 },
      { x: 2300, y: 160, s: 1.0 },
    ],
    hillsFar: [
      { x: 200,  w: 620, h: 140 },
      { x: 900,  w: 480, h: 110 },
      { x: 1600, w: 560, h: 150 },
      { x: 2300, w: 520, h: 130 },
    ],
    hillsNear: [
      { x: 400,  w: 520, h: 170 },
      { x: 1150, w: 460, h: 130 },
      { x: 1850, w: 540, h: 180 },
      { x: 2500, w: 480, h: 140 },
    ],
  },

  // ----------------------------------------------------------
  // LEVEL 11 - THE OBSIDIAN KING (BOSS): no portal here! The
  // giant king guards the blue coin - defeat him to free it,
  // then take the coin to finish the level.
  // ----------------------------------------------------------
  {
    name: 'THE OBSIDIAN KING',
    WORLD_WIDTH: 1800,
    DEATH_Y: 900,
    SPAWN: { x: 80, y: 560 },
    sky: { top: '#1a1030', mid: '#3a2a5f', bottom: '#6a4a8f', hillFar: '#2a1f45', hillNear: '#1f1830', sunColor: '#ff9a5c' },
    portal: null,
    limitedAmmo: 15,   // Sir Nova carries 15 bolts here (they recharge)
    boss: { x: 1350, y: 470 },
    blueCoin: { x: 185, y: 520 },
    // SECRET: a hidden portal above the blue coin. A single jump from the
    // coin pedestal reaches y~374; only a DOUBLE JUMP gets to ~245, so
    // this 250..340 doorway can only be touched by the Golden King.
    secretPortal: { x: 157, y: 250, w: 56, h: 90 },
    platforms: [
      { x: 0,    y: 620, w: 1800, h: 100, type: 'grass' },
      { x: 140,  y: 580, w: 90,   h: 40,  type: 'stone' },  // coin pedestal
      { x: 500,  y: 480, w: 150,  h: 30,  type: 'stone' },
      { x: 1100, y: 480, w: 150,  h: 30,  type: 'stone' },
    ],
    coins: [
      { x: 700,  y: 430 }, { x: 760, y: 430 },
      { x: 1170, y: 430 }, { x: 1230, y: 430 },
    ],
    enemies: [
      { x: 550,  y: 580, minX: 480,  maxX: 660 },                  // orange helper
      { x: 1250, y: 580, minX: 1180, maxX: 1330, hp: 3 },          // red tank helper
    ],
    healSlimes: [
      { x: 730, y: 584, minX: 690, maxX: 780 },
    ],
    laserSlimes: [
      { x: 950, y: 580, minX: 880, maxX: 1020, kind: 'laser' },    // blue laser helper
    ],
    clouds: [
      { x: 200,  y: 110, s: 1.1 },
      { x: 700,  y: 80,  s: 0.9 },
      { x: 1200, y: 150, s: 1.2 },
      { x: 1650, y: 100, s: 1.0 },
    ],
    hillsFar: [
      { x: 300, w: 500, h: 130 },
      { x: 900, w: 520, h: 150 },
      { x: 1500, w: 480, h: 120 },
    ],
    hillsNear: [
      { x: 550, w: 460, h: 160 },
      { x: 1300, w: 500, h: 170 },
    ],
  },
];

// The level currently being played (switched by main.js)
let LEVEL = LEVELS[0];

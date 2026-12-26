// Everything that is a list: missions, creatures, blocks, trophies, balls to unlock.

export const MISSIONS = [
  { id: 'asteroids', name: 'ASTEROID STORM', hint: 'SMASH 10 ROCKS', secs: 50, goal: 10, color: '#ff9a3c' },
  { id: 'meteor', name: 'METEOR RUN', hint: 'FLIPPERS STEER!', video: true, color: '#ff5cc8' },
  { id: 'comet', name: 'COMET CHASE', hint: 'HIT THE LIT SHOT', secs: 55, goal: 4, color: '#5ce1ff' },
  { id: 'aliens', name: 'ALIEN INVASION', hint: 'ZAP THE FLEET', secs: 55, goal: 15, color: '#7dff5c' },
  { id: 'warp', name: 'WARP DRIVE', hint: 'RAMPS + ORBITS', secs: 50, goal: 100, color: '#b48cff' },
];

export const WORLDS = {
  blocks: { name: 'BLOCK WORLD', secs: 60, balls: 2, color: '#7ad14a', hint: 'DIG FOR THE STAR CORE' },
  safari: { name: 'MONSTER SAFARI', secs: 70, balls: 2, color: '#ffd23c', hint: 'HIT THEM TO CATCH THEM' },
  boss: { name: 'MOTHERSHIP', secs: 80, balls: 2, color: '#ff4d6d', hint: 'BREAK THE SHIELDS' },
};
/** Hits needed to light each world: the first visit, then each one after. */
export const NEEDS = { blocks: [1, 2, 3], safari: [2, 4, 6], boss: [12, 30, 45] };

// r: 0 common, 1 uncommon, 2 rare, 3 legendary. Drawn by render/creatures.js from
// body, two colours, ears, tail and element.
export const CREATURES = [
  { id: 'embercub', name: 'EMBERCUB', r: 0, body: 'quad', c: '#ff8a3c', c2: '#ffe0a8', ears: 'round', tail: 'flame' },
  { id: 'splashlet', name: 'SPLASHLET', r: 0, body: 'fish', c: '#46b4ff', c2: '#e4f7ff', ears: 'fin', tail: 'fin' },
  { id: 'mossbun', name: 'MOSSBUN', r: 0, body: 'blob', c: '#7fcf5a', c2: '#f0ffd8', ears: 'long', tail: 'puff' },
  { id: 'zapsqueak', name: 'ZAPSQUEAK', r: 0, body: 'blob', c: '#ffdf4a', c2: '#7a4a1c', ears: 'point', tail: 'bolt' },
  { id: 'pebblit', name: 'PEBBLIT', r: 0, body: 'rock', c: '#a99b8c', c2: '#d8cdbf', ears: 'none', tail: 'none' },
  { id: 'puddlepup', name: 'PUDDLEPUP', r: 0, body: 'quad', c: '#5aa7e8', c2: '#d6efff', ears: 'floppy', tail: 'puff' },
  { id: 'twigling', name: 'TWIGLING', r: 0, body: 'plant', c: '#b07a42', c2: '#6fc24a', ears: 'leaf', tail: 'none' },
  { id: 'gustling', name: 'GUSTLING', r: 0, body: 'bird', c: '#8fd3e8', c2: '#ffffff', ears: 'tuft', tail: 'fan' },
  { id: 'bubbloon', name: 'BUBBLOON', r: 0, body: 'ghost', c: '#ff9ad5', c2: '#ffe3f4', ears: 'none', tail: 'none' },
  { id: 'cocoapuff', name: 'COCOAPUFF', r: 0, body: 'blob', c: '#8a5a3c', c2: '#f3d9bd', ears: 'round', tail: 'puff' },
  { id: 'frostkit', name: 'FROSTKIT', r: 1, body: 'quad', c: '#bfe9ff', c2: '#ffffff', ears: 'point', tail: 'crystal' },
  { id: 'magmole', name: 'MAGMOLE', r: 1, body: 'rock', c: '#5a3a3a', c2: '#ff6a2c', ears: 'none', tail: 'flame' },
  { id: 'gloomoth', name: 'GLOOMOTH', r: 1, body: 'bird', c: '#7a5cc8', c2: '#e0c8ff', ears: 'feeler', tail: 'none' },
  { id: 'thornling', name: 'THORNLING', r: 1, body: 'plant', c: '#3f9a4a', c2: '#ff5c8a', ears: 'flower', tail: 'none' },
  { id: 'voltvole', name: 'VOLTVOLE', r: 1, body: 'quad', c: '#3cc8a0', c2: '#fff27a', ears: 'round', tail: 'bolt' },
  { id: 'shadowisp', name: 'SHADOWISP', r: 1, body: 'ghost', c: '#4a3c78', c2: '#c86aff', ears: 'point', tail: 'none' },
  { id: 'coralisk', name: 'CORALISK', r: 1, body: 'fish', c: '#ff6f61', c2: '#ffe08a', ears: 'crest', tail: 'fin' },
  { id: 'twinkowl', name: 'TWINKOWL', r: 2, body: 'bird', c: '#31407a', c2: '#ffe66a', ears: 'point', tail: 'fan' },
  { id: 'gemtoise', name: 'GEMTOISE', r: 2, body: 'rock', c: '#2f8f8a', c2: '#8affef', ears: 'none', tail: 'crystal' },
  { id: 'galaxolotl', name: 'GALAXOLOTL', r: 2, body: 'fish', c: '#6a3cc8', c2: '#ff8ae0', ears: 'gill', tail: 'fin' },
  { id: 'stormmane', name: 'STORMMANE', r: 2, body: 'quad', c: '#4a5a8a', c2: '#ffe23c', ears: 'mane', tail: 'bolt' },
  { id: 'phoenling', name: 'PHOENLING', r: 2, body: 'bird', c: '#ff4a2c', c2: '#ffd23c', ears: 'flame', tail: 'flame' },
  { id: 'novadrake', name: 'NOVADRAKE', r: 3, body: 'dragon', c: '#2c2f7a', c2: '#5cf0ff', ears: 'horn', tail: 'star' },
  { id: 'solarion', name: 'SOLARION', r: 3, body: 'dragon', c: '#ffb01c', c2: '#fff3b0', ears: 'horn', tail: 'flame' },
];
export const RARITY = [
  { name: 'COMMON', hp: 1, weight: 10, pts: 1e6 }, { name: 'UNCOMMON', hp: 2, weight: 5, pts: 2.5e6 },
  { name: 'RARE', hp: 2, weight: 2, pts: 6e6 }, { name: 'LEGENDARY', hp: 4, weight: 0, pts: 25e6 },
];

export const BLOCKS = {
  dirt: { hp: 1, pts: 50e3, c: '#8a5c38' }, grass: { hp: 1, pts: 50e3, c: '#8a5c38' }, wood: { hp: 1, pts: 75e3, c: '#a9773f' },
  stone: { hp: 1, pts: 80e3, c: '#85888c' }, coal: { hp: 1, pts: 150e3, c: '#6c6f73' }, iron: { hp: 2, pts: 300e3, c: '#c9a58c' },
  gold: { hp: 2, pts: 600e3, c: '#ffd23c' }, ruby: { hp: 2, pts: 900e3, c: '#ff3c5a' }, gem: { hp: 2, pts: 2e6, c: '#5cf0e8' },
  tnt: { hp: 1, pts: 200e3, c: '#e0402c' }, chest: { hp: 1, pts: 1e6, c: '#c98a2c' }, core: { hp: 4, pts: 15e6, c: '#c86aff' },
};

export const POWERS = {
  fire: { name: 'FIREBALL', secs: 15, c: '#ff7a1c', i: 'F' }, double: { name: 'DOUBLE SCORE', secs: 25, c: '#ffe23c', i: '2X' },
  laser: { name: 'LASER FLIPPERS', hint: 'FLIP TO FIRE', secs: 15, c: '#ff3c6a', i: 'L' }, bomb: { name: 'MEGA BOMB', secs: 0, c: '#b0b8c8', i: 'B' },
  topsy: { name: 'TOPSY TURVY', hint: 'TRIPLE SCORES!', secs: 20, c: '#ff5cc8', i: '3X' }, storm: { name: 'BALL STORM', secs: 12, c: '#ffffff', i: '81' },
  antigrav: { name: 'ANTIGRAVITY', hint: 'FLOATING! DOUBLE SCORES', secs: 13, c: '#8a7cff', i: 'G' },
  multi: { name: 'EXTRA METEOR', secs: 0, c: '#5cff9a', i: '+1' }, saver: { name: 'FORCE FIELD', secs: 15, c: '#5cc8ff', i: 'S' },
};

// What the Director can make happen (happen.js). tier: 1 from the start, 2 and 3 later on, 0 only
// by way of another one. light: can run alongside other things.
export const HAPPENINGS = {
  coins: { name: 'COIN RAIN', hint: 'CATCH THEM', tier: 1, light: true, c: '#ffd23c' },
  lightning: { name: 'LIGHTNING BALL', hint: 'IT ZAPS BY ITSELF', tier: 1, light: true, c: '#8ad8ff' },
  blaze: { name: 'TRAIL OF FIRE', hint: 'CROSS YOUR OWN FIRE', tier: 1, light: true, c: '#ff7a1c' },
  cats: { name: 'CAT TV', hint: 'MIND THE PAW', tier: 1, light: true, c: '#ffb0d8' },
  plasma: { name: 'PLASMA LASER', hint: 'THE BALL IS A BEAM', tier: 2, light: true, c: '#5cffe0' },
  train: { name: 'TRAIN ROBBERY', hint: 'SMASH THE CARS', tier: 1, c: '#ffb03c' },
  pong: { name: 'PONG', hint: 'HOLD A FLIPPER TO SLIDE', tier: 1, c: '#ffffff' },
  muncher: { name: 'MUNCHER', hint: 'FLIP TO TURN HIM', tier: 2, c: '#ffe23c' },
  blocks: { name: 'BLOCK DROP', hint: 'FLIP TO SLIDE THEM', tier: 2, c: '#5ce1ff' },
  flood: { name: 'FLOOD', hint: 'FLIP TO MAKE WAVES', tier: 2, c: '#3c9aff' },
  giant: { name: 'GIANT', hint: 'WATCH FOR THE SHADOW', tier: 2, c: '#ff9a7a' },
  rival: { name: 'RIVAL BALL', hint: 'RACE FOR THE STARS', tier: 2, c: '#ff3c5a' },
  freeze: { name: 'TIME FREEZE', hint: 'FLIP TO FIRE', tier: 2, c: '#a8f0ff' },
  kraken: { name: 'KRAKEN', hint: 'HIT THE TENTACLES', tier: 3, c: '#c83cff' },
  tunnel: { name: 'TUNNEL', hint: 'TO ANOTHER DIMENSION', tier: 3, c: '#5cff9a' },
  grenade: { name: 'LIVE GRENADE', hint: 'THREE BANGS', tier: 3, c: '#9ac83c' },
  breakout: { name: 'BREAKOUT', hint: 'SMASH THE WALL', tier: 2, c: '#ffb03c' },
  fight: { name: 'SIDE QUEST', hint: 'L PUNCH  R KICK', tier: 3, c: '#ff4d4d' },
  space: { name: 'DEEP SPACE', hint: 'HIT ALL 8 PLANETS', tier: 0, c: '#5ce1ff' },
  dimension: { name: 'NEW DIMENSION', hint: '2X SCORES', tier: 0, light: true, c: '#5cff9a' },
};
export const FOES = [
  { name: 'ROBO REX', c: '#8a9ab8', c2: '#ff4d4d', look: 'robot' }, { name: 'MADAME MEOW', c: '#ff9a3c', c2: '#ffffff', look: 'cat' },
  { name: 'COUNT TILT', c: '#7a3cc8', c2: '#ff3c5a', look: 'count' }, { name: 'KING BUMPER', c: '#ffd23c', c2: '#ff3c8a', look: 'king' },
];
// sizes and distances are nothing like the real ones, or there would be nothing to hit
export const PLANETS = [
  { name: 'MERCURY', r: 20, rx: 140, ry: 140, v: 0.62, c: '#b8a898', c2: '#6a5c50', k: 0 }, { name: 'VENUS', r: 27, rx: 195, ry: 200, v: -0.46, c: '#ffd890', c2: '#c8803c', k: 1 },
  { name: 'EARTH', r: 30, rx: 255, ry: 270, v: 0.38, c: '#3c8aff', c2: '#3cb85a', k: 2 }, { name: 'MARS', r: 24, rx: 312, ry: 340, v: -0.33, c: '#ff6a3c', c2: '#8a2c1c', k: 0 },
  { name: 'JUPITER', r: 54, rx: 370, ry: 420, v: 0.2, c: '#f0c8a0', c2: '#a8603c', k: 1 }, { name: 'SATURN', r: 44, rx: 410, ry: 500, v: -0.17, c: '#f0dc9a', c2: '#b89850', k: 1, ring: true },
  { name: 'URANUS', r: 34, rx: 425, ry: 560, v: 0.15, c: '#9af0f0', c2: '#5cb8d0', k: 1 }, { name: 'NEPTUNE', r: 33, rx: 440, ry: 610, v: -0.13, c: '#4a6aff', c2: '#2c3cb8', k: 1 },
];

export const TROPHIES = [
  { id: 'skill', name: 'Sharp Shooter', how: 'Hit a skill shot' },
  { id: 'multi', name: 'Big Bang', how: 'Start multiball' },
  { id: 'super', name: 'Super Duper', how: 'Score a super jackpot' },
  { id: 'combo', name: 'Combo King', how: 'Make a 5-shot combo' },
  { id: 'antigrav', name: 'Weightless', how: 'Make a 4-shot combo to switch gravity off' },
  { id: 'storm', name: 'Eighty-One!', how: 'Get 81 balls going in a Ball Storm' },
  { id: 'hole', name: 'Event Horizon', how: 'Ride the black hole slingshot' },
  { id: 'mission', name: 'Cadet', how: 'Complete a mission' },
  { id: 'missions', name: 'Space Commander', how: 'Complete 4 missions in one game' },
  { id: 'meteor', name: 'Ace Pilot', how: 'Survive Meteor Run' },
  { id: 'core', name: 'Master Miner', how: 'Break the Star Core in Block World' },
  { id: 'tnt', name: 'Kaboom!', how: 'Break 12 blocks in one chain of explosions' },
  { id: 'catch1', name: 'First Friend', how: 'Catch a creature' },
  { id: 'catch12', name: 'Explorer', how: 'Find 12 kinds of creature' },
  { id: 'catchall', name: 'Professor', how: 'Find every creature' },
  { id: 'shiny', name: 'Ooh, Shiny', how: 'Catch a shiny creature' },
  { id: 'legend', name: 'Legend', how: 'Catch a legendary creature' },
  { id: 'boss', name: 'Planet Saver', how: 'Destroy the Mothership' },
  { id: 'wizard', name: 'SUPERNOVA', how: 'Reach the Supernova finale' },
  { id: 'm100', name: 'Hundred Million', how: 'Score 100,000,000' },
  { id: 'm500', name: 'Half a Billion', how: 'Score 500,000,000' },
  { id: 'billion', name: 'Billionaire', how: 'Score 1,000,000,000' },
  { id: 'buddies', name: 'Best Buddies', how: 'Score 50,000,000 as Flipper Buddies' },
  { id: 'space', name: 'Escape Velocity', how: 'Get blown off the edge of the table' },
  { id: 'tour', name: 'Grand Tour', how: 'Hit all 8 planets in Deep Space' },
  { id: 'tunnel', name: 'Dimension Hopper', how: 'Ride a tunnel to another dimension' },
  { id: 'fight', name: 'Black Belt', how: 'Win a side quest fight' },
  { id: 'kraken', name: 'Sushi Chef', how: 'Defeat the Kraken' },
  { id: 'muncher', name: 'Full Up', how: 'Eat every dot in Muncher' },
  { id: 'pong', name: 'Since 1972', how: 'Win at Pong while playing pinball' },
  { id: 'blocks', name: 'Lining Up', how: 'Clear 3 lines in Block Drop' },
  { id: 'breakout', name: 'Since 1976', how: 'Break through the wall in Breakout' },
  { id: 'wall', name: 'Wall? What Wall?', how: 'Clear the whole Breakout wall' },
  { id: 'train', name: 'Train Robber', how: 'Smash the whole train' },
  { id: 'giant', name: 'Toe Tickler', how: "Tickle the Giant's toes 5 times" },
  { id: 'rival', name: 'Top Ball', how: 'Beat your rival to the stars' },
  { id: 'builder', name: 'World Tour', how: 'Play all five tables in one game' },
  { id: 'duck', name: 'Quackers', how: 'Hit the duck 5 times in one flood', secret: true },
  { id: 'gasp', name: 'Not Today!', how: 'Pull off a last-gasp save', secret: true },
  { id: 'spin', name: 'Whirlwind', how: 'Spin the spinner 100 times in a game', secret: true },
  { id: 'santa', name: 'Ho Ho Ho', how: "Hit Santa's sleigh in December", secret: true },
  { id: 'tilt', name: 'Butterfingers', how: 'Tilt the table', secret: true },
];

// need: the trophy that unlocks it (null: always there)
export const BALLS = [
  { id: 'chrome', name: 'Chrome', need: null, c: '#dfe8f5', t: '#9fc8ff' },
  { id: 'gold', name: 'Gold', need: 'skill', c: '#ffd23c', t: '#ffe89a' },
  { id: 'ice', name: 'Ice', need: 'mission', c: '#a8ecff', t: '#d8f8ff' },
  { id: 'lava', name: 'Lava', need: 'multi', c: '#ff5a1c', t: '#ffb03c' },
  { id: 'block', name: 'Block', need: 'core', c: '#7ad14a', t: '#a9e87a' },
  { id: 'orb', name: 'Catch Orb', need: 'catch1', c: '#ff4d8a', t: '#ffffff' },
  { id: 'alien', name: 'Alien', need: 'boss', c: '#5cff6a', t: '#b8ff5c' },
  { id: 'disco', name: 'Disco', need: 'combo', c: '#ffffff', t: 'rainbow' },
  { id: 'rainbow', name: 'Rainbow', need: 'catch12', c: 'rainbow', t: 'rainbow' },
  { id: 'diamond', name: 'Diamond', need: 'wizard', c: '#e8ffff', t: '#ffffff' },
];

export const short = (n) => (n >= 1e9 ? `${+(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `${+(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}K` : String(n));
export const commas = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',');

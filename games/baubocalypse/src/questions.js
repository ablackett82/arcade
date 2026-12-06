// Times-tables question generator and bauble colour difficulty tiers.

export const ALL_TABLES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
export const DEFAULT_TABLES = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export const BAUBLE_STYLES = {
  1: {
    tier: 1,
    name: 'Frost Emerald',
    label: 'Warm-up',
    base: ['#57f2aa', '#14b866', '#065f35', '#022c19'],
    accent: '#e8fff4',
    cap: 'silver',
    motif: 'dots',
    glow: 'rgba(52, 235, 143, 0.55)',
  },
  2: {
    tier: 2,
    name: 'North Pole Sapphire',
    label: 'Steady',
    base: ['#7ce0ff', '#1b88e5', '#0b3d8c', '#051b47'],
    accent: '#e6f8ff',
    cap: 'silver',
    motif: 'snowflake',
    glow: 'rgba(74, 185, 255, 0.55)',
  },
  3: {
    tier: 3,
    name: 'Festive Ruby',
    label: 'Classic',
    base: ['#ff7b8b', '#df1b38', '#7c091b', '#38030c'],
    accent: '#ffd86b',
    cap: 'gold',
    motif: 'chevron',
    glow: 'rgba(255, 64, 92, 0.6)',
  },
  4: {
    tier: 4,
    name: 'Royal Amethyst',
    label: 'Tricky',
    base: ['#f39bff', '#a82be2', '#520d80', '#24043b'],
    accent: '#ffe27a',
    cap: 'gold',
    motif: 'stars',
    glow: 'rgba(204, 92, 255, 0.62)',
  },
  5: {
    tier: 5,
    name: 'Starlight Gold',
    label: 'Boss Fact',
    base: ['#fff7b8', '#f5b82e', '#9c5b08', '#472402'],
    accent: '#ff2e4c',
    cap: 'gold',
    motif: 'crown',
    glow: 'rgba(255, 214, 74, 0.78)',
  },
};

const EASY_FACTORS = new Set([1, 2, 10]);
const HARD_FACTORS = new Set([6, 7, 8, 9, 12]);

/**
 * Rate a times-table question from 1 (easiest) to 5 (hardest) so the bauble
 * colour shows off how tough that fact was.
 */
export function rateDifficulty(a, b, kind = 'times') {
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);

  let tier = 3;
  if (lo === 1 || EASY_FACTORS.has(a) && EASY_FACTORS.has(b)) {
    tier = 1;
  } else if (a === 2 || b === 2 || a === 10 || b === 10) {
    tier = hi >= 11 ? 2 : 1;
  } else if (a === 5 || b === 5) {
    tier = hi >= 9 && kind === 'into' ? 3 : 2;
  } else if ((a === 11 || b === 11) && lo <= 9) {
    tier = 2;
  } else if (HARD_FACTORS.has(a) && HARD_FACTORS.has(b) && a * b >= 42) {
    tier = 5;
  } else if ((a === 11 || b === 11) && hi >= 11) {
    tier = 5;
  } else if ((a === 12 || b === 12) && lo >= 6) {
    tier = 5;
  } else if (HARD_FACTORS.has(a) || HARD_FACTORS.has(b) || hi === 12) {
    tier = lo <= 3 ? 3 : 4;
  } else {
    tier = hi <= 4 ? 2 : 3;
  }

  // Division inverses on mid-tier facts feel a notch trickier
  if (kind === 'into' && tier >= 2 && tier < 5 && a * b >= 24 && !EASY_FACTORS.has(a) && !EASY_FACTORS.has(b)) {
    tier = Math.min(5, tier + 1);
  }
  return tier;
}

/**
 * Format a fact (table, mult) in one of the three festive phrasings:
 *  - 'times': "12 × 3"
 *  - 'lots':  "What is 7 lots of 8?"
 *  - 'into':  "How many 8s go into 56?"
 */
const DIVISION_KINDS = new Set(['into', 'divsym', 'divide', 'share', 'groups', 'quotient']);

export function buildQuestion(table, mult, kind, flip = false) {
  const a = flip ? mult : table;
  const b = flip ? table : mult;
  const product = table * mult;

  let prompt;
  let answer;
  if (DIVISION_KINDS.has(kind)) {
    // dividing `product` by a gives b
    answer = b;
    prompt = {
      into: `How many ${a}s go into ${product}?`,
      divsym: `${product} ÷ ${a}`,
      divide: `Divide ${product} by ${a}`,
      share: `Share ${product} equally between ${a}. How many each?`,
      groups: `How many groups of ${a} in ${product}?`,
      quotient: `What is the quotient of ${product} and ${a}?`,
    }[kind];
  } else if (kind === 'missing') {
    // a × ? = product  (or ? × a = product)
    answer = b;
    prompt = flip ? `? × ${a} = ${product}` : `${a} × ? = ${product}`;
  } else {
    answer = product;
    prompt = {
      times: `${a} × ${b}`,
      lots: `What is ${a} lots of ${b}?`,
      timesword: `${a} times ${b}`,
      groupsof: `${a} groups of ${b}`,
      multiply: `Multiply ${a} by ${b}`,
      product: `What is the product of ${a} and ${b}?`,
      rows: `${a} rows of ${b}. How many altogether?`,
    }[kind];
  }

  const tier = rateDifficulty(a, b, DIVISION_KINDS.has(kind) ? 'into' : 'times');
  return {
    a,
    b,
    product,
    kind,
    prompt,
    answer,
    answerText: String(answer),
    tier,
    style: BAUBLE_STYLES[tier],
  };
}

export class QuestionDeck {
  constructor(tables = DEFAULT_TABLES, rng = Math.random) {
    this.rng = rng;
    this.recent = [];
    this.lastKind = null;
    this.setTables(tables);
  }

  setTables(tables) {
    const clean = [...new Set((tables || []).map(Number).filter((n) => n >= 1 && n <= 12))].sort((a, b) => a - b);
    this.tables = clean.length ? clean : DEFAULT_TABLES.slice();
    this.recent = [];
  }

  next() {
    const pool = [];
    for (const t of this.tables) {
      for (let m = 1; m <= 12; m++) {
        pool.push([t, m]);
      }
    }

    // Avoid repeating any of the last few facts when pool is large enough
    const maxRecent = Math.min(8, Math.floor(pool.length / 2));
    const candidates = pool.filter(([t, m]) => {
      const key = `${Math.min(t, m)}x${Math.max(t, m)}`;
      return !this.recent.includes(key);
    });
    const list = candidates.length ? candidates : pool;
    const [table, mult] = list[Math.floor(this.rng() * list.length)];

    const key = `${Math.min(table, mult)}x${Math.max(table, mult)}`;
    this.recent.push(key);
    if (this.recent.length > maxRecent) this.recent.shift();

    // Pick phrasing: symbols (× ÷) are most common, with every wording a
    // primary student meets. Never repeat the same wording twice running.
    const weighted = [
      ['times', 5], ['divsym', 5], ['lots', 2], ['timesword', 2], ['groupsof', 2], ['multiply', 2],
      ['product', 1], ['rows', 1], ['missing', 3], ['into', 2], ['divide', 2], ['share', 2],
      ['groups', 2], ['quotient', 1],
    ].filter(([k]) => k !== this.lastKind);
    let pick = this.rng() * weighted.reduce((s, [, w]) => s + w, 0);
    let kind = weighted[0][0];
    for (const [k, w] of weighted) {
      if ((pick -= w) < 0) { kind = k; break; }
    }
    this.lastKind = kind;

    const flip = this.rng() < 0.5;
    return buildQuestion(table, mult, kind, flip);
  }
}

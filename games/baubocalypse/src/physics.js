// Tree branch geometry, moments calculation (M = weight * distance), and
// auto-balancing bauble placement.
//
// 5 tiers from top (0) to bottom (4), each with a left (-1) and right (+1)
// branch sticking out from the trunk. Top branches are shorter and bottom
// branches are longer to follow the classic Christmas tree silhouette.

export const MAX_QUESTION_SECONDS = 10;
export const BAUBLE_WEIGHT = 1; // uniform weight per bauble
export const MIN_BRANCH_DIST = 5; // cm from trunk centreline where hooks begin

// Branch lengths in cm from top tier (0) to bottom tier (4)
export const TIER_LENGTHS = [22, 29, 36, 43, 50];

export const DIFFICULTIES = {
  easy: {
    id: 'easy',
    name: 'Easy',
    subtitle: 'Mighty Nordic Fir — sturdy boughs',
    threshold: 33.5, // N·cm per branch before the tree bucks
  },
  medium: {
    id: 'medium',
    name: 'Medium',
    subtitle: 'Classic Spruce — balanced challenge',
    threshold: 19.5,
  },
  hard: {
    id: 'hard',
    name: 'Hard',
    subtitle: 'Delicate Silver Pine — hair-trigger boughs!',
    threshold: 6,
  },
};

export function createBranches() {
  const branches = [];
  for (let tier = 0; tier < TIER_LENGTHS.length; tier++) {
    const length = TIER_LENGTHS[tier];
    for (const side of [-1, 1]) {
      branches.push({
        id: branches.length,
        tier,
        side, // -1 = left, +1 = right
        length,
        baubles: [],
        moment: 0,
      });
    }
  }
  return branches;
}

/**
 * Map answer speed (0..10s) to distance along a branch of length `branchLength`.
 * Faster answers sit right in near the trunk (small moment); 10s timeouts sit
 * right out at the tip of the branch (large moment).
 */
export function timeToDistance(elapsedSeconds, branchLength) {
  const clamped = Math.max(0, Math.min(MAX_QUESTION_SECONDS, Number(elapsedSeconds) || 0));
  const u = clamped / MAX_QUESTION_SECONDS;
  return MIN_BRANCH_DIST + u * (branchLength - MIN_BRANCH_DIST);
}

/**
 * Nudge slightly if another bauble already occupies almost the exact same spot
 * on this branch, keeping within [MIN_BRANCH_DIST, branch.length] and staying as
 * close as possible to the speed-determined distance.
 */
export function resolveSpotOnBranch(branch, rawDist) {
  const lo = MIN_BRANCH_DIST;
  const hi = branch.length;
  const target = Math.max(lo, Math.min(hi, rawDist));
  const minGap = 1.9;
  const clashes = (d) => branch.baubles.some((b) => Math.abs(b.distance - d) < minGap);
  if (!clashes(target)) return target;

  for (let step = 1; step <= 12; step++) {
    const delta = step * 1.15;
    // Try both directions symmetrically, preferring whichever stays closer to target
    for (const cand of [target + delta, target - delta]) {
      if (cand >= lo && cand <= hi && !clashes(cand)) return cand;
    }
  }
  return target;
}

/**
 * Recalculate a branch's total moment: sum(weight * distance).
 */
export function computeBranchMoment(branch) {
  let total = 0;
  for (const b of branch.baubles) {
    total += b.weight * b.distance;
  }
  return total;
}

/**
 * Pick the branch that keeps moments across all branches as even as possible
 * after placing a bauble answered in `elapsedSeconds`.
 */
export function chooseBalancedBranch(branches, elapsedSeconds) {
  let best = null;

  for (const cand of branches) {
    const rawDist = timeToDistance(elapsedSeconds, cand.length);
    const distance = resolveSpotOnBranch(cand, rawDist);
    const addedMoment = BAUBLE_WEIGHT * distance;

    const moments = branches.map((b) => (b.id === cand.id ? b.moment + addedMoment : b.moment));
    const maxMoment = Math.max(...moments);
    const mean = moments.reduce((s, m) => s + m, 0) / moments.length;
    const variance = moments.reduce((s, m) => s + (m - mean) * (m - mean), 0) / moments.length;

    let leftTorque = 0;
    let rightTorque = 0;
    branches.forEach((b, idx) => {
      if (b.side < 0) leftTorque += moments[idx];
      else rightTorque += moments[idx];
    });
    const lrImbalance = Math.abs(rightTorque - leftTorque);

    // Primary goal: keep the peak branch moment as low as possible and the
    // spread (variance) across all 10 branches minimal, with left/right trunk
    // balance as a gentle tie-breaker.
    const cost = maxMoment * 1000 + Math.sqrt(variance) * 120 + lrImbalance * 1.5 + cand.baubles.length * 0.25;

    if (!best || cost < best.cost) {
      best = {
        branch: cand,
        distance,
        addedMoment,
        newBranchMoment: cand.moment + addedMoment,
        maxMoment,
        cost,
      };
    }
  }

  return best;
}

export class TreePhysics {
  constructor(difficultyId = 'medium') {
    this.setDifficulty(difficultyId);
    this.reset();
  }

  setDifficulty(difficultyId) {
    this.difficulty = DIFFICULTIES[difficultyId] || DIFFICULTIES.medium;
  }

  reset() {
    this.branches = createBranches();
    this.baubles = [];
    this.bucked = false;
    this.buckingBranchId = null;
  }

  get threshold() {
    return this.difficulty.threshold;
  }

  /** Safe baubles hung on the tree prior to buckling. */
  get score() {
    return this.bucked ? Math.max(0, this.baubles.length - 1) : this.baubles.length;
  }

  /** Sum of moments on all branches. */
  get totalMoment() {
    return this.branches.reduce((s, b) => s + b.moment, 0);
  }

  /** Cumulative buckling limit = per-branch threshold x number of branches. */
  get totalThreshold() {
    return this.threshold * this.branches.length;
  }

  /** Total moment divided by the cumulative threshold (0..1+). Drives the strain UI. */
  get maxStrain() {
    return this.totalMoment / this.totalThreshold;
  }

  /** Mean branch strain across all 10 branches (0..1+). */
  get averageStrain() {
    const sum = this.branches.reduce((s, b) => s + b.moment, 0);
    return sum / (this.branches.length * this.threshold);
  }

  /** Net trunk lean (-1..+1) from right vs left moments. */
  get netLean() {
    let left = 0, right = 0;
    for (const b of this.branches) {
      if (b.side < 0) left += b.moment;
      else right += b.moment;
    }
    return (right - left) / (this.threshold * 5);
  }

  /**
   * Place a bauble for an answer completed in `elapsedSeconds` (use 10 on timeout).
   * Returns details of the placement and whether the tree just bucked!
   */
  placeBauble({ elapsedSeconds, timedOut = false, question }) {
    if (this.bucked) throw new Error('Tree has already bucked');
    const effectiveTime = timedOut ? MAX_QUESTION_SECONDS : Math.max(0, Math.min(MAX_QUESTION_SECONDS, elapsedSeconds));
    const choice = chooseBalancedBranch(this.branches, effectiveTime);
    const branch = choice.branch;

    const bauble = {
      id: this.baubles.length + 1,
      branchId: branch.id,
      tier: branch.tier,
      side: branch.side,
      distance: choice.distance,
      fraction: (choice.distance - MIN_BRANCH_DIST) / (branch.length - MIN_BRANCH_DIST),
      weight: BAUBLE_WEIGHT,
      moment: choice.addedMoment,
      elapsedSeconds: effectiveTime,
      timedOut: !!timedOut,
      colourTier: question?.tier ?? 3,
      style: question?.style ?? null,
      prompt: question?.prompt ?? '',
      answer: question?.answer ?? null,
    };

    branch.baubles.push(bauble);
    branch.moment = computeBranchMoment(branch);
    this.baubles.push(bauble);

    // Cumulative: the tree bucks when the sum of all branch moments exceeds the total limit.
    if (this.totalMoment > this.totalThreshold) {
      this.bucked = true;
      this.buckingBranchId = branch.id;
    }

    return {
      bauble,
      branch,
      bucked: this.bucked,
      score: this.score,
      maxStrain: this.maxStrain,
      averageStrain: this.averageStrain,
    };
  }
}

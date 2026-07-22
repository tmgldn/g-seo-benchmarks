/**
 * For each sample size N, computes the exact mean squared error of the
 * sample mean: E[(mean(N random digits, each uniform on 0-9) - 4.5)^2].
 *
 * Uses an incremental convolution approach where only the 9N+1 reachable sums
 * are allocated. Replacing median absolute deviation with mean squared error
 * simplifies the calculation to a probability-weighted sum over all outcomes,
 * requiring a single O(M) pass per N with no sorting or symmetry tricks.
 */

const MU = 4.5;

export interface MeanSquaredErrorResult {
  n: number;
  meanSquaredError: number;
}

// Computes E[(mean - 4.5)^2] for every N from 1 to maxN
export function computeMeanSquaredErrors(maxN = 100) {
  const results: MeanSquaredErrorResult[] = [];

  // sumProbabilities[s] = P(sum of the digits drawn so far == s), for N = 0
  let sumProbabilities: number[] = [1.0];

  for (let n = 1; n <= maxN; n++) {
    sumProbabilities = convolveWithOneDigit(sumProbabilities);
    results.push({ n, meanSquaredError: meanSquaredError(sumProbabilities, n) });
  }

  return results;
}

// Convolves a sum distribution with one more uniform digit draw (0-9)
function convolveWithOneDigit(sumProbabilities: number[]) {
  const next = new Array<number>(sumProbabilities.length + 9).fill(0);
  for (let s = 0; s < sumProbabilities.length; s++) {
    const p = sumProbabilities[s];
    if (p === 0) continue;
    for (let v = 0; v <= 9; v++) {
      next[s + v] += p * 0.1;
    }
  }
  return next;
}

// E[(sum/n - MU)^2] over the exact distribution of `sum`
function meanSquaredError(sumProbabilities: number[], n: number) {
  let mse = 0;
  for (let s = 0; s < sumProbabilities.length; s++) {
    const p = sumProbabilities[s];
    if (p === 0) continue;
    const diff = s / n - MU;
    mse += p * diff * diff;
  }
  return mse;
}

// ---- run ----
const results = computeMeanSquaredErrors(1000);
for (const { n, meanSquaredError } of results) {
  console.log(`${n}\t${(meanSquaredError * 10).toFixed(5)}`);
}

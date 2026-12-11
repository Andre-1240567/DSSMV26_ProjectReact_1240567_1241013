import { accelerationMagnitude, ShakeDetector } from '../ShakeDetector';
import { MovieSuggestionPool } from '../MovieSuggestionPool';
import { Movie } from '../../types';

const REST = [0, 0, 1] as const; // device lying still: 1 g on the z axis
const SPIKE = [3, 2, 1] as const; // ~3.74 g

function feed(detector: ShakeDetector, samples: [readonly number[], number][]): boolean[] {
  return samples.map(([[x, y, z], t]) => detector.onSample(x, y, z, t));
}

describe('ShakeDetector (US6 AC01/AC02)', () => {
  it('computes the acceleration magnitude', () => {
    expect(accelerationMagnitude(0, 0, 1)).toBe(1);
    expect(accelerationMagnitude(3, 4, 0)).toBe(5);
  });

  it('triggers on two peaks inside 900 ms', () => {
    const detector = new ShakeDetector(3.2);
    expect(feed(detector, [[SPIKE, 0], [REST, 100], [SPIKE, 400]])).toEqual([false, false, true]);
  });

  it('ignores a single peak and readings below the threshold', () => {
    const detector = new ShakeDetector(3.2);
    expect(feed(detector, [[SPIKE, 0], [REST, 100], [[0, 3, 1], 200], [REST, 300]])).toEqual([
      false,
      false,
      false,
      false,
    ]);
  });

  it('counts a long spike over several samples as one peak', () => {
    const detector = new ShakeDetector(3.2);
    expect(feed(detector, [[SPIKE, 0], [SPIKE, 100], [SPIKE, 200]])).toEqual([false, false, false]);
  });

  it('does not trigger when the peaks are more than 900 ms apart', () => {
    const detector = new ShakeDetector(3.2);
    expect(feed(detector, [[SPIKE, 0], [REST, 100], [SPIKE, 1000]])).toEqual([false, false, false]);
  });

  it('applies a 1200 ms cooldown after triggering', () => {
    const detector = new ShakeDetector(3.2);
    const results = feed(detector, [
      [SPIKE, 0],
      [REST, 100],
      [SPIKE, 200], // trigger
      [REST, 300],
      [SPIKE, 400],
      [REST, 500],
      [SPIKE, 600], // within cooldown
      [REST, 1500],
      [SPIKE, 1600],
      [REST, 1700],
      [SPIKE, 1800], // cooldown over
    ]);
    expect(results.map((triggered, i) => (triggered ? i : -1)).filter((i) => i >= 0)).toEqual([2, 10]);
  });

  it('uses the configured threshold (sensitivity)', () => {
    const detector = new ShakeDetector(3.8);
    expect(feed(detector, [[SPIKE, 0], [REST, 100], [SPIKE, 200]])).toEqual([false, false, false]);
    detector.setThreshold(2.7);
    expect(feed(detector, [[SPIKE, 300], [REST, 400], [SPIKE, 500]])).toEqual([false, false, true]);
  });
});

function movie(id: number): Movie {
  return {
    id,
    title: `Movie ${id}`,
    overview: '',
    posterPath: null,
    backdropPath: null,
    releaseDate: '',
    voteAverage: 7,
    voteCount: 100,
  };
}

function page(ids: number[], pageNumber = 1, totalPages = 3) {
  return { movies: ids.map(movie), page: pageNumber, totalPages, totalResults: totalPages * 20 };
}

describe('MovieSuggestionPool (US6 AC06)', () => {
  it('never repeats a movie until reset', () => {
    const pool = new MovieSuggestionPool();
    pool.addPage(page([1, 2, 3]));
    const picked = [pool.pickRandom(), pool.pickRandom(), pool.pickRandom()].map((m) => m?.id);
    expect(new Set(picked)).toEqual(new Set([1, 2, 3]));
    expect(pool.pickRandom()).toBeNull();
  });

  it('uses the random source to choose among unseen movies', () => {
    const pool = new MovieSuggestionPool();
    pool.addPage(page([10, 20, 30]));
    expect(pool.pickRandom(() => 0.99)?.id).toBe(30);
    expect(pool.pickRandom(() => 0)?.id).toBe(10);
  });

  it('asks for the next page when fewer than 5 unseen movies remain', () => {
    const pool = new MovieSuggestionPool();
    pool.addPage(page([1, 2, 3, 4, 5, 6]));
    expect(pool.needsPrefetch).toBe(false);
    pool.pickRandom();
    pool.pickRandom();
    expect(pool.remainingUnseen).toBe(4);
    expect(pool.needsPrefetch).toBe(true);
    expect(pool.nextPage).toBe(2);
  });

  it('stops prefetching after the last page and ignores duplicates', () => {
    const pool = new MovieSuggestionPool();
    pool.addPage(page([1, 2], 1, 2));
    pool.addPage(page([2, 3], 2, 2));
    expect(pool.remainingUnseen).toBe(3);
    expect(pool.nextPage).toBeNull();
    expect(pool.needsPrefetch).toBe(false);
  });

  it('starts over after reset', () => {
    const pool = new MovieSuggestionPool();
    pool.addPage(page([1]));
    pool.pickRandom();
    pool.reset();
    expect(pool.remainingUnseen).toBe(0);
    expect(pool.nextPage).toBe(1);
  });
});

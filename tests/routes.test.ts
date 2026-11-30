import { describe, expect, it } from 'vitest';
import { routes } from '../src/routes';

describe('app routes', () => {
  it('has Board and Study pages under the layout', () => {
    const paths = (routes[0].children ?? []).map((r) => (r.index ? '(index)' : r.path));
    expect(routes[0].path).toBe('/');
    expect(paths).toEqual(['(index)', 'board', 'study', 'study/template', 'study/sims', 'study/sims/:id', 'study/:unit', 'practice', 'practice/review', '*']);
  });
});

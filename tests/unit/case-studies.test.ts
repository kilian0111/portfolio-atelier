import { describe, expect, it } from 'vitest';
import { CASE_STUDIES, nextCaseStudy, type CaseStudyId } from '../../src/site/lib/case-studies.ts';

describe('nextCaseStudy', () => {
  it('fait le tour de toutes les études de cas, puis revient à la première', () => {
    const visited: CaseStudyId[] = [];
    let current: CaseStudyId = 'hermes';
    do {
      visited.push(current);
      current = nextCaseStudy(current).id;
    } while (current !== 'hermes');
    expect(visited).toEqual(Object.keys(CASE_STUDIES));
  });
});

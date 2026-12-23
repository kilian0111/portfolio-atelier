import { describe, expect, it } from 'vitest';
import { describeOffer } from '../../../src/offer/verdict.ts';

const verdict = (...ids: string[]) => describeOffer(new Set(ids));

describe('describeOffer', () => {
  it('compte les outils reconnus, niveau par niveau', () => {
    expect(verdict('java', 'vue', 'nestjs', 'symfony', 'angular', 'kubernetes')).toBe(
      'J’ai reconnu 6 outils ou méthodes : 2 pratiqués au travail, 1 pratiqué en projet, 1 essayé et 2 absents de mon CV.',
    );
  });

  it('s’accorde au pluriel, à tous les niveaux', () => {
    expect(verdict('nestjs', 'docker', 'python', 'symfony')).toBe(
      'J’ai reconnu 4 outils ou méthodes : 2 pratiqués en projet et 2 essayés.',
    );
  });

  it('n’annonce pas les niveaux absents', () => {
    expect(verdict('java', 'symfony')).toBe(
      'J’ai reconnu 2 outils ou méthodes : 1 pratiqué au travail et 1 essayé.',
    );
  });

  it('s’accorde au singulier', () => {
    expect(verdict('angular')).toBe('J’ai reconnu 1 outil ou méthode : 1 absent de mon CV.');
  });

  it('ne compte pas les questions sur le poste comme des outils', () => {
    expect(verdict('java', 'cdi', 'lieu')).toBe('J’ai reconnu 1 outil ou méthode : 1 pratiqué au travail.');
  });

  it('le dit simplement quand il n’a rien reconnu', () => {
    expect(verdict()).toMatch(/^Je n’ai reconnu aucun outil/);
    expect(verdict('cdi')).toMatch(/^Je n’ai reconnu aucun outil/);
  });
});

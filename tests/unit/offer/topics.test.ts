import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { analyseOffer } from '../../../src/offer/analysis.ts';
import { ANSWERS } from '../../../src/offer/answers.ts';
import { SKILLS, skillNames } from '../../../src/offer/skills.ts';
import { PLACES } from '../../../src/offer/places.ts';
import { LEVELS, type Topic } from '../../../src/offer/topic.ts';

const topics: readonly Topic[] = [...SKILLS, ...ANSWERS];
const spellings = ({ words, exact = [] }: Topic) => [...words, ...exact];

describe('ma liste d’outils et de méthodes', () => {
  it('donne à chaque sujet un nom et une adresse uniques', () => {
    for (const key of ['id', 'name'] as const) {
      const values = topics.map((topic) => topic[key]);
      expect(values).toEqual([...new Set(values)]);
    }
    for (const { id } of topics) expect(id).toMatch(/^[a-z0-9-]+$/);
  });

  it('ne range aucun mot dans deux sujets à la fois', () => {
    const owners = new Map<string, string>();
    for (const topic of topics) {
      for (const word of spellings(topic)) {
        const key = word.toLowerCase().replace(/[\s./'’-]/g, '');
        expect(owners.get(key) ?? topic.id, word).toBe(topic.id);
        owners.set(key, topic.id);
      }
    }
  });

  it('reconnaît chaque mot annoncé', () => {
    for (const topic of topics) {
      for (const word of spellings(topic)) {
        expect([...analyseOffer(`(${word})`).cited], word).toEqual([topic.id]);
      }
    }
  });

  it('range chaque outil dans un des quatre niveaux, tous utilisés', () => {
    expect(new Set(SKILLS.map(({ level }) => level))).toEqual(new Set(LEVELS));
  });

  it('explique chaque niveau par une phrase', () => {
    for (const { id, text } of topics) expect(text, id).toMatch(/^[A-ZÀ-Ý0-9].+[.»]$/);
  });

  it('ne renvoie que vers des pages qui existent', () => {
    for (const { id, page } of SKILLS) {
      if (page) expect(existsSync(`src/site/pages${page}.astro`), `${id} → ${page}`).toBe(true);
    }
  });

  it('prouve par une page tout ce qui est pratiqué en projet', () => {
    const unproven = SKILLS.filter(({ level, page }) => level === 'project' && !page);

    expect(unproven.map(({ id }) => id)).toEqual(['shell']);
  });

  it('range chaque outil au niveau de l’étape où il a le plus servi', () => {
    for (const { id, level, path } of SKILLS) {
      if (path) expect(level, id).toBe(LEVELS.find((candidate) => Object.values(path).includes(candidate)));
    }
  });

  it('dit où chaque outil a été appris, sauf seul de son côté ou quand Kilian ne le sait plus', () => {
    const unknown = SKILLS.filter(({ level, path }) => level !== 'absent' && !path);

    expect(unknown.map(({ id }) => id)).toEqual(['shell', 'spring-boot', 'ionic', 'tailwind']);
  });

  it('ne donne aucune étape à ce qui n’a jamais servi', () => {
    for (const { id, path } of SKILLS.filter(({ level }) => level === 'absent')) {
      expect(path, id).toBeUndefined();
    }
  });

  it('ne pratique au travail que dans un emploi', () => {
    const jobs = PLACES.filter(({ job }) => job).map(({ id }) => id);

    expect(jobs).toEqual(['entreprise', 'lycee']);
    for (const { id, path = {} } of SKILLS) {
      for (const [place, level] of Object.entries(path)) {
        if (level === 'work') expect(jobs, id).toContain(place);
        if (level === 'project') expect(jobs, id).not.toContain(place);
      }
    }
  });

  it('ne prétend jamais avoir pratiqué ce que Kilian n’a pas pratiqué', () => {
    const levelOf = (id: string) => SKILLS.find((skill) => skill.id === id)?.level;

    for (const id of ['angular', 'kubernetes', 'cloud', 'graphql', 'gitlab-ci', 'kafka']) {
      expect(levelOf(id), id).toBe('absent');
    }
    for (const id of [
      ...['spring-boot', 'ionic', 'tailwind', 'symfony', 'php', 'csharp', 'python', 'android'],
      ...['mysql', 'oracle', 'neo4j', 'redis', 'express', 'ansible', 'maven'],
    ]) {
      expect(levelOf(id), id).toBe('tried');
    }
  });

  it('ne confond pas Spring, pratiqué au travail, et Spring Boot, essayé seul', () => {
    const textOf = (id: string) => SKILLS.find((skill) => skill.id === id)?.text;

    expect(textOf('spring')).toContain('sans Spring Boot');
    expect(textOf('spring-boot')).toMatch(/commencée en 2023.+Au travail.+sans Boot/);
  });

  it('ne cache pas non plus ce que Kilian a pratiqué', () => {
    const levelOf = (id: string) => SKILLS.find((skill) => skill.id === id)?.level;

    expect(levelOf('bootstrap')).toBe('work');
    for (const id of ['react', 'nuxt', 'koa', 'swagger', 'sass']) expect(levelOf(id), id).toBe('project');
  });

  it('ne nomme pas le matériel de sécurité du lycée', () => {
    expect(JSON.stringify(topics)).not.toMatch(/Stormshield|Huawei|Aruba|Dell|Checkmk/i);
  });

  it('retrouve le nom d’un outil, et refuse une faute de frappe', () => {
    expect(skillNames('java', 'vue')).toEqual(['Java', 'Vue.js']);
    expect(() => skillNames('jva')).toThrow('Compétence inconnue : jva');
  });
});

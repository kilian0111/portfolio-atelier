import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { analyseOffer, type Piece } from '../../../src/offer/analysis.ts';

const cited = (text: string) => [...analyseOffer(text).cited];
const joined = (pieces: readonly Piece[]) => pieces.map(({ text }) => text).join('');
const marked = (text: string) =>
  analyseOffer(text).pieces.flatMap((piece) => (piece.topic ? [`${piece.text} → ${piece.topic}`] : []));

describe('analyseOffer', () => {
  it('repère les outils et garde le reste du texte tel quel', () => {
    const { pieces } = analyseOffer('Vous maîtrisez Java, puis Docker.');

    expect(pieces).toEqual([
      { text: 'Vous maîtrisez ' },
      { text: 'Java', topic: 'java' },
      { text: ', puis ' },
      { text: 'Docker', topic: 'docker' },
      { text: '.' },
    ]);
  });

  it('ne rend aucun morceau vide, même quand deux outils se touchent', () => {
    expect(analyseOffer('.NET C#').pieces).toEqual([
      { text: '.NET', topic: 'csharp' },
      { text: ' ' },
      { text: 'C#', topic: 'csharp' },
    ]);
    expect(analyseOffer('C#.NET').pieces.map(({ text }) => text)).toEqual(['C#', '.NET']);
  });

  it('ne perd et n’ajoute jamais un caractère', async () => {
    const words = fc.constantFrom(
      'Java',
      'Spring Boot',
      'vue',
      'Vue.js',
      ' ',
      '\n',
      '/',
      'C#',
      'é',
      '😀',
      '<b>',
    );
    await fc.assert(
      fc.property(
        fc.oneof(
          fc.string(),
          fc.array(words).map((parts) => parts.join('')),
        ),
        (text) => {
          expect(joined(analyseOffer(text).pieces)).toBe(text);
        },
      ),
      { numRuns: 2000 },
    );
  });

  it('ne cite un sujet qu’une fois, même répété', () => {
    expect(cited('Java, JAVA et encore java')).toEqual(['java']);
    expect(marked('Java, JAVA et encore java')).toHaveLength(3);
  });

  it.each([
    ['Node.js', 'NodeJS', 'node js', 'NODE.JS', 'Node-js'],
    ['CI/CD', 'ci / cd', 'CI/CD'],
    ['bac+5', 'Bac +5', 'BAC + 5'],
    ['télétravail', 'Télétravail', 'TELETRAVAIL', 'teletravail'],
    ['tests d’intégration', "tests d'intégration", 'Tests d’integration'],
  ])('reconnaît toutes les façons d’écrire « %s »', (reference, ...spellings) => {
    const [expected] = cited(reference);

    expect(expected).toBeDefined();
    for (const spelling of spellings) expect(cited(spelling), spelling).toEqual([expected]);
  });

  it('préfère le nom le plus long : Spring Boot n’est pas Spring', () => {
    expect(marked('Spring Boot et Spring')).toEqual(['Spring Boot → spring-boot', 'Spring → spring']);
    expect(marked('GitLab CI, GitLab')).toEqual(['GitLab CI → gitlab-ci', 'GitLab → gitlab']);
    expect(marked('React Native, React')).toEqual(['React Native → mobile', 'React → react']);
    expect(marked('Android Studio, Android')).toEqual(['Android Studio → android', 'Android → android']);
  });

  it.each(['Javanais', 'numérique', 'digital', 'gitane', 'éJava', 'bac+50', 'dockerisé', 'intercdi'])(
    'ne voit pas un outil au milieu d’un autre mot : %s',
    (word) => {
      expect(cited(word)).toEqual([]);
    },
  );

  it.each([
    'en vue de renforcer l’équipe',
    'Vue d’ensemble du poste',
    "Vue d'ensemble",
    'Vue de l’offre',
    'Vue des missions',
    'Vue du poste',
    'Vue sur la ville',
    'Vue globale',
    'Vue générale',
    'J a v a, lettre par lettre',
    'le réseau .n et le reste',
    'Vous réagissez vite : react quickly',
    'le reste, the rest of the team',
    'transport express',
    'chaque spring',
    'une belle expérience utilisateur',
  ])('ne confond pas un mot courant avec un outil : %s', (text) => {
    expect(cited(text)).toEqual([]);
  });

  it.each([
    ['Vue', 'vue'],
    ['React', 'react'],
    ['REST', 'rest'],
    ['Express', 'express'],
    ['Spring', 'spring'],
    ['Koa', 'koa'],
  ])('reconnaît « %s » écrit avec sa majuscule', (word, topic) => {
    expect(cited(`${word}, entre autres`)).toEqual([topic]);
  });

  it.each([
    ['Java 21, HTML5, CSS3', ['java', 'html-css']],
    ['Vue3 ou Angular17+', ['vue', 'angular']],
    ['PHP8.2', ['php']],
  ])('accepte un numéro de version, même collé au nom : %s', (text, topics) => {
    expect(cited(text)).toEqual(topics);
  });

  it('reconnaît les noms qui commencent ou finissent par un signe', () => {
    expect(marked('C#/.NET, C++ et ASP.NET')).toEqual([
      'C# → csharp',
      '.NET → csharp',
      'C++ → other-languages',
      'ASP.NET → csharp',
    ]);
    expect(cited('salaire net, exemple.net')).toEqual([]);
  });

  it.each([
    'https://exemple.fr/offres/developpeur-java-docker-lyon-cdi',
    'HTTP://EXEMPLE.FR/?outil=Java',
    'www.exemple.fr/java',
    'equipe@java.example.org',
  ])('ne cherche pas de compétence dans une adresse : %s', (address) => {
    expect(cited(address)).toEqual([]);
    expect(cited(`Java, voir ${address} ou Docker`)).toEqual(['java', 'docker']);
  });

  it('retrouve la place des mots après n’importe quel caractère', () => {
    const everyCharacter = Array.from({ length: 0x1_00_00 }, (_, code) => String.fromCharCode(code));
    const names = analyseOffer(everyCharacter.join(' Java ')).pieces.filter(({ topic }) => topic === 'java');

    expect(names).toHaveLength(everyCharacter.length - 1);
    expect(new Set(names.map(({ text }) => text))).toEqual(new Set(['Java']));
  });

  it('accepte un texte vide', () => {
    expect(analyseOffer('')).toEqual({ pieces: [], cited: new Set() });
  });

  it.each([
    ['un nom répété', 'Spring Boot '],
    ['des espaces sans fin', 'bac     '],
    ['des barres', 'CI / '],
    ['des lettres', 'aaaa'],
    ['des accents', 'é'],
    ['des adresses', 'https://www.@'],
  ])('reste rapide sur un texte piégé : %s', (_, trap) => {
    const text = trap.repeat(Math.ceil(12_000 / trap.length));
    const start = performance.now();
    analyseOffer(text);

    expect(performance.now() - start).toBeLessThan(250);
  });
});

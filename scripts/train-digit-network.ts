/**
 * Entraîne le réseau de neurones de la page « Un réseau de neurones ».
 * À relancer seulement si les exemples ou la taille du réseau changent : npm run build:network
 */
import { writeFileSync } from 'node:fs';
import { GRID } from '../src/experiences/neurons/drawing.ts';
import { think } from '../src/experiences/neurons/network.ts';
import { seededRandom } from '../src/shared/seeded-random.ts';
import { randomSample } from './lib/digit-samples.ts';
import { trainNetwork } from './lib/train-network.ts';

const TARGET = 'src/experiences/neurons/network.json';
const BATCHES = 8000;
const BATCH_SIZE = 64;

const random = seededRandom(1977);
const network = trainNetwork({
  inputs: GRID * GRID,
  neurons: 24,
  answers: 10,
  batches: BATCHES,
  batchSize: BATCH_SIZE,
  learningRate: 0.006,
  nextSample: () => randomSample(random),
  random,
});

const exam = Array.from({ length: 5000 }, () => randomSample(random));
const right = exam.filter(({ digit, drawing }) => {
  const { chances } = think(network, drawing);
  return chances.indexOf(Math.max(...chances)) === digit;
});

const examples = BATCHES * BATCH_SIZE;
writeFileSync(TARGET, `${JSON.stringify({ examples, ...network })}\n`);
console.log(
  `${TARGET} : ${examples} exemples, ${((right.length / exam.length) * 100).toFixed(1)} % de réussite`,
);

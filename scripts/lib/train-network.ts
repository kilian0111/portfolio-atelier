/* eslint-disable @typescript-eslint/no-non-null-assertion -- boucles de calcul : l'indice existe toujours. */
/** Entraîne un réseau à une couche cachée, par descente de gradient (« Adam »). */
import type { Network, Neuron } from '../../src/experiences/neurons/network.ts';
import type { Sample } from './digit-samples.ts';

export interface TrainingPlan {
  readonly inputs: number;
  readonly neurons: number;
  readonly answers: number;
  readonly batches: number;
  readonly batchSize: number;
  readonly learningRate: number;
  readonly nextSample: () => Sample;
  readonly random: () => number;
}

/** Une couche en cours d'apprentissage : ses réglages, leur gradient et la mémoire d'Adam. */
class TrainableLayer {
  readonly values: Float64Array;
  readonly gradient: Float64Array;
  private readonly momentum: Float64Array;
  private readonly spread: Float64Array;
  readonly inputs: number;
  readonly size: number;

  constructor(inputs: number, size: number, random: () => number) {
    this.inputs = inputs;
    this.size = size;
    // Chaque neurone range ses poids, puis son seuil.
    this.values = new Float64Array(size * (inputs + 1));
    this.gradient = new Float64Array(this.values.length);
    this.momentum = new Float64Array(this.values.length);
    this.spread = new Float64Array(this.values.length);
    const scale = Math.sqrt(6 / (inputs + size));
    for (let i = 0; i < this.values.length; i++) {
      this.values[i] = (i + 1) % (inputs + 1) === 0 ? 0 : (2 * random() - 1) * scale;
    }
  }

  forward(input: Float64Array): Float64Array {
    const sums = new Float64Array(this.size);
    for (let unit = 0; unit < this.size; unit++) {
      const start = unit * (this.inputs + 1);
      let sum = this.values[start + this.inputs]!;
      for (let i = 0; i < this.inputs; i++) sum += this.values[start + i]! * input[i]!;
      sums[unit] = sum;
    }
    return sums;
  }

  /** Ajoute la part d'un exemple au gradient, et rend l'erreur à faire remonter. */
  backward(input: Float64Array, error: Float64Array): Float64Array {
    const inputError = new Float64Array(this.inputs);
    for (let unit = 0; unit < this.size; unit++) {
      const start = unit * (this.inputs + 1);
      const unitError = error[unit]!;
      for (let i = 0; i < this.inputs; i++) {
        this.gradient[start + i]! += unitError * input[i]!;
        inputError[i]! += unitError * this.values[start + i]!;
      }
      this.gradient[start + this.inputs]! += unitError;
    }
    return inputError;
  }

  learn(step: number, rate: number, batchSize: number): void {
    const [memory, spreadMemory] = [0.9, 0.999];
    for (let i = 0; i < this.values.length; i++) {
      const slope = this.gradient[i]! / batchSize;
      const momentum = (this.momentum[i] = memory * this.momentum[i]! + (1 - memory) * slope);
      const spread = (this.spread[i] = spreadMemory * this.spread[i]! + (1 - spreadMemory) * slope * slope);
      const correctedMomentum = momentum / (1 - memory ** step);
      const correctedSpread = spread / (1 - spreadMemory ** step);
      this.values[i]! -= (rate * correctedMomentum) / (Math.sqrt(correctedSpread) + 1e-8);
    }
    this.gradient.fill(0);
  }

  /** Arrondi au centième : bien assez précis, et trois fois plus court à stocker. */
  export(): Neuron[] {
    return Array.from({ length: this.size }, (_, unit) => {
      const start = unit * (this.inputs + 1);
      const settings = Array.from(this.values.subarray(start, start + this.inputs + 1), (value) =>
        Number(value.toFixed(2)),
      );
      return { weights: settings.slice(0, -1), bias: settings.at(-1)! };
    });
  }
}

export function trainNetwork(plan: TrainingPlan): Network {
  const hidden = new TrainableLayer(plan.inputs, plan.neurons, plan.random);
  const output = new TrainableLayer(plan.neurons, plan.answers, plan.random);

  for (let batch = 1; batch <= plan.batches; batch++) {
    for (let i = 0; i < plan.batchSize; i++) study(hidden, output, plan.nextSample());
    // Le pas diminue peu à peu, pour finir en douceur.
    const rate = plan.learningRate * (1 - (batch - 1) / plan.batches);
    hidden.learn(batch, rate, plan.batchSize);
    output.learn(batch, rate, plan.batchSize);
  }
  return { hidden: hidden.export(), output: output.export() };
}

/** Compare la réponse du réseau à la bonne, et note dans quel sens corriger chaque réglage. */
function study(hidden: TrainableLayer, output: TrainableLayer, { digit, drawing }: Sample): void {
  const input = new Float64Array(hidden.inputs);
  for (const cell of drawing) input[cell] = 1;

  const sums = hidden.forward(input);
  const neurons = sums.map((sum) => Math.max(0, sum));
  const scores = output.forward(neurons);
  const best = Math.max(...scores);
  const powers = scores.map((score) => Math.exp(score - best));
  const total = powers.reduce((sum, power) => sum + power, 0);

  const error = powers.map((power, answer) => power / total - (answer === digit ? 1 : 0));
  const neuronError = output.backward(neurons, error);
  hidden.backward(
    input,
    neuronError.map((value, neuron) => (sums[neuron]! > 0 ? value : 0)),
  );
}

/** Hasard fourni par le système, imprévisible, contrairement à Math.random. */
export function secureRandom(): number {
  const [draw] = crypto.getRandomValues(new Uint32Array(1));
  return Number(draw) / 2 ** 32;
}

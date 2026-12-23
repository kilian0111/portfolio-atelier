import { sketch } from './drawing.ts';

/** Dessins proposés à qui ne veut pas remplir la grille. Le dernier n'est pas un chiffre : le réseau s'y trompe. */
export const EXAMPLES = [
  { name: 'un 3', drawing: sketch('.###. #...# ....# ..##. ....# #...# .###.', { left: 1 }) },
  { name: 'un 5', drawing: sketch('##### #.... ####. ....# ....# #...# .###.', { left: 1 }) },
  { name: 'un 8', drawing: sketch('.###. #...# #...# .###. #...# #...# .###.', { left: 1 }) },
  { name: 'un cœur', drawing: sketch('.#.#. ##### ##### .###. ..#..', { left: 1, top: 1 }) },
] as const;

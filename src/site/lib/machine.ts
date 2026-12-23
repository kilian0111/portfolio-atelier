/** La machine du site : une application en cinq pièces, dessinée comme une vue éclatée. */
import { line, outline, type Point } from './isometric.ts';
import { block, range, stack, trace, type Frame, type Stroke } from './strokes.ts';

/** De la pièce que l'on voit à celle qui porte tout. */
export const PARTS = ['interface', 'api', 'donnees', 'livraison', 'reseau'] as const;
export type Part = (typeof PARTS)[number];

export const PART_NAMES: Readonly<Record<Part, string>> = {
  interface: 'Interface',
  api: 'API',
  donnees: 'Données',
  livraison: 'Livraison',
  reseau: 'Réseau',
};

/** Côté et épaisseur du plateau qui porte chaque pièce. */
export const PLATE = { side: 200, thickness: 9 } as const;

/** Cadre commun aux cinq dessins. */
export const FRAME: Frame = { x: -176, y: -8, width: 352, height: 220 };

/** Celui de la télé, qui se dresse au-dessus de son plateau. */
export const TELEVISION_FRAME: Frame = { x: -176, y: -78, width: 352, height: 290 };

/** Une fenêtre : sa barre, son menu, un grand titre, trois cartes et un bouton. */
const INTERFACE: readonly Stroke[] = [
  trace(
    [
      [0, 24],
      [200, 24],
    ],
    [
      [46, 24],
      [46, 200],
    ],
    ...range(3).map((dot): Point[] => [
      [9 + 10 * dot, 12],
      [13 + 10 * dot, 12],
    ]),
    [
      [60, 12],
      [150, 12],
    ],
    ...range(6).map((row): Point[] => [
      [12, 46 + 22 * row],
      [34, 46 + 22 * row],
    ]),
  ),
  ...block({ x: 60, y: 38, width: 126, depth: 50, height: 7 }),
  trace(
    [
      [72, 54, 7],
      [160, 54, 7],
    ],
    [
      [72, 70, 7],
      [134, 70, 7],
    ],
  ),
  ...range(3).flatMap((card) => block({ x: 60 + 44 * card, y: 102, width: 38, depth: 40, height: 5 })),
  ...block({ x: 60, y: 158, width: 60, depth: 24, height: 9 }, true),
  trace(
    [
      [134, 164],
      [186, 164],
    ],
    [
      [134, 176],
      [170, 176],
    ],
  ),
];

/** Un circuit : tout passe par la puce du milieu. */
const API: readonly Stroke[] = [
  trace(
    ...range(4).flatMap((pin): Point[][] => {
      const at = 84 + 14 * pin;
      return [
        [
          [at, 0],
          [at, 74],
        ],
        [
          [0, at],
          [74, at],
        ],
        [
          [136, at],
          [168 - 8 * pin, at],
          [168 - 8 * pin, 200],
        ],
        [
          [at, 136],
          [at, 200],
        ],
      ];
    }),
  ),
  ...block({ x: 22, y: 24, width: 34, depth: 34, height: 8 }),
  ...block({ x: 150, y: 22, width: 32, depth: 42, height: 12 }),
  ...block({ x: 70, y: 70, width: 70, depth: 70, height: 13 }),
  ...block({ x: 86, y: 86, z: 13, width: 38, depth: 38, height: 5 }, true),
  ...block({ x: 24, y: 152, width: 40, depth: 24, height: 9 }),
];

/** Des tables, et ce qui s'y empile. */
const DATA: readonly Stroke[] = [
  trace(
    ...range(6).map((row): Point[] => [
      [112, 104 + 16 * row],
      [188, 104 + 16 * row],
    ]),
    ...[112, 138, 188].map((column): Point[] => [
      [column, 104],
      [column, 184],
    ]),
  ),
  ...stack({ x: 60, y: 62, radius: 34, height: 12 }),
  ...stack({ x: 146, y: 50, radius: 28, height: 20 }),
  ...block({ x: 112, y: 136, width: 76, depth: 16, height: 6 }, true),
  ...stack({ x: 56, y: 146, radius: 30, height: 9 }),
];

/** Un convoyeur : ce qui est prêt part, colis après colis. */
const DELIVERY: readonly Stroke[] = [
  trace(
    [
      [0, 74],
      [200, 74],
    ],
    [
      [0, 134],
      [200, 134],
    ],
    ...range(13).map((roller): Point[] => [
      [8 + 15.5 * roller, 74],
      [8 + 15.5 * roller, 134],
    ]),
    [
      [120, 166],
      [176, 166],
      [166, 156],
    ],
    [
      [176, 166],
      [166, 176],
    ],
  ),
  ...block({ x: 14, y: 84, width: 40, depth: 40, height: 26 }),
  ...block({ x: 80, y: 84, width: 40, depth: 40, height: 26 }),
  ...block({ x: 146, y: 84, width: 40, depth: 40, height: 26 }, true),
];

/** Des machines, toutes reliées à celle du milieu. */
const NETWORK: readonly Stroke[] = (() => {
  const nodes = [
    [34, 34],
    [100, 22],
    [166, 34],
    [22, 100],
    [178, 100],
    [34, 166],
    [100, 178],
    [166, 166],
  ] as const;
  const node = ([x, y]: readonly [number, number]) =>
    block({ x: x - 11, y: y - 11, width: 22, depth: 22, height: 10 });
  return [
    trace(
      ...nodes.map(([x, y]): Point[] => [
        [100, 100],
        [x, y],
      ]),
    ),
    ...nodes.slice(0, 4).flatMap(node),
    ...block({ x: 80, y: 80, width: 40, depth: 40, height: 18 }, true),
    ...nodes.slice(4).flatMap(node),
  ];
})();

const CONTENTS: Readonly<Record<Part, readonly Stroke[]>> = {
  interface: INTERFACE,
  api: API,
  donnees: DATA,
  livraison: DELIVERY,
  reseau: NETWORK,
};

const { side, thickness } = PLATE;
const plate = block({ x: 0, y: 0, z: -thickness, width: side, depth: side, height: thickness });
/** Le voyant court sur la tranche, le long des deux bords visibles. */
const light: Stroke = {
  kind: 'light',
  d: line([0, side, -thickness / 2], [side, side, -thickness / 2], [side, 0, -thickness / 2]),
};

export function drawPart(part: Part): readonly Stroke[] {
  return [...plate, light, ...CONTENTS[part]];
}

/** L'étude de cas de la télé a son propre dessin : l'écran, le Raspberry Pi, et l'infrarouge entre les deux. */
export const TELEVISION: readonly Stroke[] = [
  ...plate,
  light,
  ...block({ x: 92, y: 40, width: 30, depth: 30, height: 4 }),
  ...block({ x: 18, y: 50, z: 14, width: 164, depth: 9, height: 92 }),
  {
    kind: 'top',
    d: outline([26, 59, 22], [174, 59, 22], [174, 59, 98], [26, 59, 98]),
    main: true,
  },
  trace(
    [
      [104, 146, 14],
      [104, 116, 18],
    ],
    [
      [104, 106, 20],
      [104, 90, 22],
    ],
    [
      [104, 82, 23],
      [104, 70, 25],
    ],
  ),
  ...block({ x: 78, y: 142, width: 54, depth: 36, height: 5 }),
  ...block({ x: 86, y: 152, z: 5, width: 16, depth: 16, height: 4 }),
  ...block({ x: 116, y: 148, z: 5, width: 10, depth: 22, height: 9 }, true),
];

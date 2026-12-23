/** De petites maquettes, où l'on choisit un voyage : un paquet part, et l'on voit où il arrive. */
import { outline, type Point } from './isometric.ts';
import { block, dashed, range, stack, trace, type Frame, type Stroke } from './strokes.ts';

export interface Label {
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly anchor: 'start' | 'middle' | 'end';
}

/** Une étape d'un voyage. Celles du même rang partent ensemble, celles du suivant les attendent. */
export interface Leg {
  readonly rank: 1 | 2 | 3;
  readonly stops: readonly Point[];
}

/** Ce qui apparaît à la fin d'une étape : une coche, ou une croix. */
export interface Sign {
  readonly at: Point;
  readonly after: Leg['rank'];
  readonly good: boolean;
}

export interface Scenario {
  readonly name: string;
  readonly result: string;
  readonly legs: readonly Leg[];
  readonly signs: readonly Sign[];
  /** Ce qui n'est là que pour ce voyage. */
  readonly ground?: readonly Stroke[];
  readonly objects?: readonly Stroke[];
}

export interface Scene {
  readonly frame: Frame;
  /** Ce que le visiteur est invité à faire. */
  readonly invitation: string;
  /** Ce qui est à plat, sous les paquets. */
  readonly ground: readonly Stroke[];
  /** Ce qui est debout, et qui les cache quand ils entrent. */
  readonly objects: readonly Stroke[];
  readonly labels: readonly Label[];
  readonly places: Readonly<Record<string, Point>>;
  readonly scenarios: readonly Scenario[];
}

const THICKNESS = 7;

const plate = (x: number, y: number, width: number, depth: number) =>
  block({ x, y, z: -THICKNESS, width, depth, height: THICKNESS });

/** Un volume posé au milieu de sa place. */
const on = ([x, y]: Point, width: number, depth: number, height: number, main?: boolean) =>
  block({ x: x - width / 2, y: y - depth / 2, width, depth, height }, main);

const internet = ([x, y]: Point) => stack({ x, y, radius: 24, height: 7 });

const label = (text: string, x: number, y: number, anchor: Label['anchor'] = 'middle'): Label => ({
  text,
  x,
  y,
  anchor,
});

const leg = (rank: Leg['rank'], ...stops: readonly Point[]): Leg => ({ rank, stops });

/** Au-dessus d'un lieu, à cette hauteur, une fois l'étape finie. */
const yes = (after: Leg['rank'], [x, y]: Point, height: number): Sign => ({
  at: [x, y, height],
  after,
  good: true,
});
const no = (after: Leg['rank'], [x, y]: Point, height = 0): Sign => ({
  at: [x, y, height],
  after,
  good: false,
});

/** Un étudiant, ses machines, son pare-feu ; celui du lycée ; et un autre étudiant, juste à côté. */
const school = (() => {
  const places = {
    machine: [28, 194],
    otherMachine: [84, 194],
    ownFirewall: [84, 138],
    schoolFirewall: [84, 40],
    internet: [4, 40],
  } as const satisfies Record<string, Point>;
  const neighbour = {
    firewall: [166, 40],
    machines: [
      [222, 40],
      [222, 96],
      [166, 96],
    ],
  } as const;
  return {
    frame: { x: -200, y: -18, width: 430, height: 252 },
    invitation: 'Envoyez un paquet',
    places,
    ground: [
      ...plate(0, 110, 110, 110),
      ...plate(140, 12, 110, 110),
      trace(
        [
          [12, 166],
          [98, 166],
        ],
        [
          [28, 138],
          [28, 194],
        ],
        [
          [84, 194],
          [84, 40],
          [4, 40],
        ],
        [
          [84, 40],
          [222, 40],
        ],
        [
          [194, 24],
          [194, 110],
        ],
        [
          [166, 96],
          [222, 96],
        ],
      ),
    ],
    objects: [
      ...internet(places.internet),
      ...on(places.schoolFirewall, 34, 34, 26),
      ...on(neighbour.firewall, 14, 30, 22),
      ...neighbour.machines.flatMap((machine) => on(machine, 24, 24, 11)),
      ...on([28, 138], 24, 24, 11),
      ...on(places.ownFirewall, 30, 14, 22, true),
      ...on(places.machine, 24, 24, 11),
      ...on(places.otherMachine, 24, 24, 11),
    ],
    labels: [
      label('Internet', -72, 14, 'end'),
      label('Pare-feu du lycée', 66, 26, 'start'),
      label('Un étudiant', -95, 200),
      label('Un autre étudiant', 121, 212),
    ],
    scenarios: [
      {
        name: 'Vers une autre de ses machines',
        result: 'Le paquet ne sort pas de ses propres réseaux.',
        legs: [leg(1, places.machine, [28, 166], [84, 166], places.otherMachine)],
        signs: [yes(1, places.otherMachine, 26)],
      },
      {
        name: 'Vers Internet',
        result: 'Il passe par son pare-feu, en couleur, puis par celui du lycée.',
        legs: [
          leg(1, places.machine, [28, 166], [84, 166], places.ownFirewall),
          leg(2, places.ownFirewall, places.schoolFirewall, places.internet),
        ],
        signs: [yes(2, places.internet, 22)],
      },
      {
        name: 'Vers un autre étudiant',
        result: 'Aucun chemin n’y mène : le paquet s’arrête au bord.',
        legs: [leg(1, places.machine, [28, 166], [106, 166])],
        signs: [no(1, [118, 166])],
      },
    ],
  } as const satisfies Scene;
})();

/** Une seule porte vers Internet, puis un serveur qui abrite plusieurs machines virtuelles. */
const scrolly = (() => {
  const places = {
    internet: [-34, 80],
    rentedServer: [58, 80],
    traefik: [158, 80],
    website: [214, 28],
    api: [214, 80],
    database: [268, 80],
  } as const satisfies Record<string, Point>;
  return {
    frame: { x: -140, y: -24, width: 420, height: 278 },
    invitation: 'Envoyez une requête',
    places,
    ground: [
      ...plate(28, 50, 60, 60),
      ...plate(128, 0, 170, 160),
      trace([places.internet, places.database], [[158, 80], [158, 28], places.website]),
    ],
    objects: [
      ...internet(places.internet),
      ...on(places.rentedServer, 28, 28, 12),
      ...on(places.website, 28, 28, 14),
      ...on(places.traefik, 26, 26, 24, true),
      ...on(places.api, 28, 28, 14),
      ...stack({ x: 268, y: 80, radius: 18, height: 18 }),
    ],
    labels: [
      label('Internet', -99, -7),
      label('Serveur loué', -80, 106),
      label('Traefik', 42, 156),
      label('Interface', 192, 92, 'start'),
      label('API', 98, 184),
      label('Base', 194, 204, 'start'),
      label('Mon serveur', 40, 232),
    ],
    scenarios: [
      {
        name: 'Afficher une page',
        result: 'Le serveur loué transmet, Traefik oriente vers l’interface.',
        legs: [leg(1, places.internet, places.traefik), leg(2, places.traefik, [158, 28], places.website)],
        signs: [yes(2, places.website, 32)],
      },
      {
        name: 'Lire les offres',
        result: 'Même entrée, puis l’API, seule à parler à la base.',
        legs: [
          leg(1, places.internet, places.traefik),
          leg(2, places.traefik, places.api),
          leg(3, places.api, places.database),
        ],
        signs: [yes(3, places.database, 36)],
      },
      {
        name: 'Viser la base directement',
        result: 'Impossible : elle n’a aucune adresse sur Internet.',
        legs: [leg(1, places.internet, [-34, 20], [108, 20])],
        signs: [no(1, [122, 20])],
      },
    ],
  } as const satisfies Scene;
})();

/**
 * Quatre façons de prévenir un conseiller, une par couloir : interroger le serveur chaque minute,
 * Server-Sent Events, WebSocket, Push API. La dernière passe par un relais, et réveille le navigateur.
 */
const reminders = (() => {
  const lanes = [34, 80, 126, 172] as const;
  const [polling, events, socket, push] = lanes;
  const [server, relay, worker, tab] = [44, 148, 208, 262];
  const places = { relay: [relay, push], worker: [worker, push] } as const satisfies Record<string, Point>;
  const openTab = (y: number) => [
    ...block({ x: tab, y: y - 17, width: 6, depth: 34, height: 42 }),
    trace([
      [tab + 6, y - 17, 33],
      [tab + 6, y + 17, 33],
    ]),
  ];
  const closedTab = (y: number) =>
    dashed([
      [tab + 6, y - 17],
      [tab + 6, y + 17],
      [tab + 6, y + 17, 42],
      [tab + 6, y - 17, 42],
      [tab + 6, y - 17],
    ]);
  const pushed = [leg(1, [server, push], places.relay), leg(2, places.relay, places.worker)];
  const at = (y: number): Point => [tab + 3, y];
  return {
    frame: { x: -192, y: -22, width: 462, height: 292 },
    invitation: 'Fermez l’onglet du conseiller',
    places,
    lanes,
    ground: [
      ...plate(0, 0, 300, 208),
      trace([
        [server, push],
        [worker, push],
      ]),
    ],
    objects: [
      ...block({ x: 14, y: 14, width: 30, depth: 180, height: 24 }),
      ...stack({ x: relay, y: push, radius: 15, height: 10 }),
      ...on(places.worker, 24, 24, 9, true),
    ],
    labels: [
      label('Serveur', -96, 14, 'end'),
      label('Onglets', 212, 62),
      label('Relais', -80, 204),
      label('Service worker', 6, 252, 'end'),
      ...lanes.map((_, index) => label(String(index + 1), 246 - 39.8 * index, 182 + 23 * index)),
    ],
    scenarios: [
      {
        name: 'Onglet ouvert',
        result: 'Les quatre techniques le préviennent.',
        ground: [
          dashed([
            [server, polling],
            [tab, polling],
          ]),
          trace(
            [
              [server, events],
              [tab, events],
            ],
            ...[-3, 3].map((side): Point[] => [
              [server, socket + side],
              [tab, socket + side],
            ]),
            [
              [worker, push],
              [tab, push],
            ],
          ),
        ],
        objects: lanes.flatMap(openTab),
        legs: [
          leg(1, [tab, polling], [server, polling]),
          leg(2, [server, polling], [tab, polling]),
          leg(1, [server, events], [tab, events]),
          leg(1, [server, socket], [tab, socket]),
          ...pushed,
          leg(3, places.worker, [tab, push]),
        ],
        signs: [
          yes(2, at(polling), 60),
          yes(1, at(events), 60),
          yes(1, at(socket), 60),
          yes(3, at(push), 60),
        ],
      },
      {
        name: 'Onglet fermé',
        result: 'Seule la quatrième sonne encore : c’est le navigateur qui la reçoit, plus la page.',
        ground: lanes.map(closedTab),
        legs: [leg(1, [server, events], [140, events]), leg(1, [server, socket], [140, socket]), ...pushed],
        signs: [no(1, [62, polling]), no(1, [154, events]), no(1, [154, socket]), yes(2, places.worker, 28)],
      },
    ],
  } as const satisfies Scene & { lanes: readonly number[] };
})();

/** Trois onglets du même logiciel, et l'espace de stockage qu'ils partagent dans le navigateur. */
const tabs = (() => {
  const places = {
    answering: [50, 34],
    second: [120, 34],
    third: [190, 34],
    storage: [120, 116],
  } as const satisfies Record<string, Point>;
  const all = [places.answering, places.second, places.third];
  const telling = [
    leg(1, [50, 48], [50, 116], places.storage),
    leg(2, places.storage, [120, 48]),
    leg(2, places.storage, [190, 116], [190, 48]),
  ];
  const others = [yes(2, places.second, 62), yes(2, places.third, 62)];
  return {
    frame: { x: -160, y: -48, width: 388, height: 256 },
    invitation: 'Répondez dans un onglet',
    places,
    ground: [
      ...plate(0, 0, 240, 150),
      trace(
        [
          [50, 34],
          [50, 116],
          [190, 116],
          [190, 34],
        ],
        [
          [120, 34],
          [120, 116],
        ],
      ),
    ],
    objects: [
      ...all.flatMap(([x, y], index) => [
        ...block({ x: x - 27, y: y - 4, width: 54, depth: 6, height: 42 }, index === 0),
        trace([
          [x - 27, y + 2, 33],
          [x + 27, y + 2, 33],
        ]),
      ]),
      ...stack({ x: 120, y: 116, radius: 20, height: 12 }),
    ],
    labels: [label('Stockage partagé', -80, 174)],
    scenarios: [
      {
        name: 'Ce que fait le navigateur',
        result: 'Il prévient les deux autres onglets. Celui qui a répondu, en couleur, reste bloqué.',
        legs: telling,
        signs: [no(2, places.answering, 62), ...others],
      },
      {
        name: 'Avec mon second événement',
        result: 'L’onglet se prévient lui-même : les trois sont libérés.',
        legs: [...telling, leg(3, [36, 48], [20, 48], [20, 100], [50, 100], [50, 48])],
        signs: [yes(3, places.answering, 62), ...others],
      },
    ],
  } as const satisfies Scene;
})();

/** Des téléphones, un petit serveur, l'écran de la classe. Internet est là, mais personne n'en a besoin. */
const classroom = (() => {
  const places = {
    server: [100, 96],
    screen: [14, 96],
    internet: [100, -64],
    computer: [168, 60],
  } as const satisfies Record<string, Point>;
  const phoneAt = (n: number) => [34 + 44 * (n % 4), n < 4 ? 142 : 180] as const satisfies Point;
  const answers = [phoneAt(0), phoneAt(3), phoneAt(5)].map(([x, y]) =>
    leg(1, [x, y], [x, 161], [100, 161], places.server),
  );
  const onScreen = (y: number, height: number, main: boolean): Stroke => ({
    kind: 'top',
    d: outline([14, y, 9], [14, y + 20, 9], [14, y + 20, 9 + height], [14, y, 9 + height]),
    main,
  });
  const legs = [...answers, leg(2, places.server, places.screen)];
  const signs = [yes(2, places.screen, 78)];
  return {
    frame: { x: -190, y: -56, width: 380, height: 284 },
    invitation: 'Faites répondre la classe',
    places,
    ground: [
      ...plate(0, 0, 200, 200),
      trace(
        [
          [34, 161],
          [166, 161],
        ],
        ...range(8)
          .map(phoneAt)
          .map((phone): Point[] => [phone, [phone[0], 161]]),
        [
          [100, 161],
          [100, 96],
          [14, 96],
        ],
        [
          [168, 60],
          [168, 96],
          [100, 96],
        ],
      ),
    ],
    objects: [
      ...internet(places.internet),
      ...block({ x: 8, y: 44, width: 6, depth: 104, height: 62 }),
      trace([
        [14, 58, 51],
        [14, 112, 51],
      ]),
      ...[14, 32, 21].map((height, bar) => onScreen(58 + 28 * bar, height, bar === 1)),
      ...on(places.computer, 30, 24, 5),
      ...on(places.server, 32, 32, 14, true),
      ...range(8)
        .map(phoneAt)
        .flatMap((phone) => on(phone, 13, 20, 3)),
    ],
    labels: [
      label('Internet', 142, -14),
      label('Écran', -128, 34, 'end'),
      label('Serveur', 4, 66),
      label('Téléphones', -126, 178),
    ],
    scenarios: [
      {
        name: 'Internet branché',
        result: 'Les réponses vont au serveur de la classe, puis à l’écran. Internet ne sert à rien.',
        ground: [dashed([places.internet, places.server])],
        legs,
        signs,
      },
      {
        name: 'Internet coupé',
        result: 'Rien ne change : la classe continue.',
        ground: [
          dashed([places.internet, [100, -26]], [[100, -2], places.server]),
          trace(
            [
              [92, -14],
              [108, -14],
            ],
            [
              [100, -22],
              [100, -6],
            ],
          ),
        ],
        legs,
        signs,
      },
    ],
  } as const satisfies Scene;
})();

export const SCENES = { reminders, tabs, scrolly, school, classroom };
export type SceneName = keyof typeof SCENES;

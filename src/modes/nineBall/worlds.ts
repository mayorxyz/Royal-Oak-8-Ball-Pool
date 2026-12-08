import { NINE_BALL_WORLD_TABLES } from '../../data/worldTables';
import { WorldDef } from '../types';

const WORLD_META: Array<{
  world: number;
  name: string;
  subtitle: string;
  accentColor: string;
  tableId: string;
}> = [
  {
    world: 1,
    name: 'Lakeside Club',
    subtitle: 'Master lowest-ball rotation and crisp combos on honey maple rails.',
    accentColor: '#2e6b4f',
    tableId: 'nine_world_table_1',
  },
  {
    world: 2,
    name: 'Steel City',
    subtitle: 'Push-outs and fast worsted speed on industrial steel-blue slate.',
    accentColor: '#3d4a57',
    tableId: 'nine_world_table_2',
  },
  {
    world: 3,
    name: 'Jungle Den',
    subtitle: 'Tight clusters and three-foul discipline on canopy brushed cloth.',
    accentColor: '#2f5d2a',
    tableId: 'nine_world_table_3',
  },
  {
    world: 4,
    name: 'Sunset Pier',
    subtitle: 'Coastal net pockets, drift banks, and aggressive 9-ball combos.',
    accentColor: '#b55a3a',
    tableId: 'nine_world_table_4',
  },
  {
    world: 5,
    name: 'Velvet Lounge',
    subtitle: 'Plum velvet baize where calling the 9 decides every rack.',
    accentColor: '#7e3f98',
    tableId: 'nine_world_table_5',
  },
  {
    world: 6,
    name: 'Cobalt Arcade',
    subtitle: 'Clean lines, fast cobalt cloth, and precision positional run-outs.',
    accentColor: '#1f3f6b',
    tableId: 'nine_world_table_6',
  },
  {
    world: 7,
    name: 'Alpine Hall',
    subtitle: 'Call every shot on crisp highland blue cloth and birch rails.',
    accentColor: '#4c6f86',
    tableId: 'nine_world_table_7',
  },
  {
    world: 8,
    name: 'Imperial Court',
    subtitle: 'Royal crimson tournament tables with strict snooker defense.',
    accentColor: '#8c1d32',
    tableId: 'nine_world_table_8',
  },
  {
    world: 9,
    name: 'Volcano Room',
    subtitle: 'High-stakes alternating breaks and race-to-5 pressure.',
    accentColor: '#d9541e',
    tableId: 'nine_world_table_9',
  },
  {
    world: 10,
    name: 'Nine Ball Masters',
    subtitle: 'Sapphire Masters arena culminating in a race-to-7 championship.',
    accentColor: '#0e4f7a',
    tableId: 'nine_world_table_10',
  },
];

export const NINE_BALL_WORLDS: WorldDef[] = WORLD_META.map((m) => {
  const table =
    NINE_BALL_WORLD_TABLES.find((t) => t.id === m.tableId) ?? NINE_BALL_WORLD_TABLES[m.world - 1];
  return {
    world: m.world,
    tourId: 'nineBall',
    name: m.name,
    subtitle: m.subtitle,
    accentColor: m.accentColor,
    worldTableId: table.id,
    worldTable: table,
    requiredPrevStars: 0,
  };
});

export function getNineBallWorld(worldNum: number): WorldDef {
  return NINE_BALL_WORLDS.find((w) => w.world === worldNum) ?? NINE_BALL_WORLDS[0];
}

import { WORLD_TABLE_SKINS } from '../../data/worldTables';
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
    name: 'Neighborhood Hall',
    subtitle: 'Master straight pots and cut angles on Rookie Hall oak.',
    accentColor: '#1f6b45',
    tableId: 'world_table_1',
  },
  {
    world: 2,
    name: 'Metropolitan Club',
    subtitle: 'Refine safety control and bank angles on Corner Club slate.',
    accentColor: '#2b4f7a',
    tableId: 'world_table_2',
  },
  {
    world: 3,
    name: 'Championship Tour',
    subtitle: 'Navigate fast cloth and tight frames at Harbor Lounge.',
    accentColor: '#2f6f73',
    tableId: 'world_table_3',
  },
  {
    world: 4,
    name: 'Copper Parlor',
    subtitle: 'Ball-in-hand anywhere and brushed-felt speed under copper lamps.',
    accentColor: '#c87533',
    tableId: 'world_table_4',
  },
  {
    world: 5,
    name: 'Midnight Bar',
    subtitle: 'Call every shot under low-vignette slate lamps.',
    accentColor: '#475569',
    tableId: 'world_table_5',
  },
  {
    world: 6,
    name: 'Desert Cantina',
    subtitle: 'Bank shots and break-and-runs on mesquite net-pocket tables.',
    accentColor: '#b08a55',
    tableId: 'world_table_6',
  },
  {
    world: 7,
    name: 'Royal Ballroom',
    subtitle: 'Formal worsted speed, strict rail rules, and rosewood precision.',
    accentColor: '#8c2d57',
    tableId: 'world_table_7',
  },
  {
    world: 8,
    name: 'Glacier Lodge',
    subtitle: 'Frost-blue baize where safety play and snookers dominate.',
    accentColor: '#568ea8',
    tableId: 'world_table_8',
  },
  {
    world: 9,
    name: 'Ember Arena',
    subtitle: 'Tournament L6 rules and race-to-3 spotlight frames.',
    accentColor: '#e06a2c',
    tableId: 'world_table_9',
  },
  {
    world: 10,
    name: 'Grand Championship',
    subtitle: 'Ten final trials culminating in the Grand Championship.',
    accentColor: '#0f6a6a',
    tableId: 'world_table_10',
  },
];

export const EIGHT_BALL_WORLDS: WorldDef[] = WORLD_META.map((m) => {
  const table =
    WORLD_TABLE_SKINS.find((t) => t.id === m.tableId) ?? WORLD_TABLE_SKINS[m.world - 1];
  return {
    world: m.world,
    tourId: 'eightBall',
    name: m.name,
    subtitle: m.subtitle,
    accentColor: m.accentColor,
    worldTableId: table.id,
    worldTable: table,
    requiredPrevStars: 0,
  };
});

export function getEightBallWorld(worldNum: number): WorldDef {
  return EIGHT_BALL_WORLDS.find((w) => w.world === worldNum) ?? EIGHT_BALL_WORLDS[0];
}

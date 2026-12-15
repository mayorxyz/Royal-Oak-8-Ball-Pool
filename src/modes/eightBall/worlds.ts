import { getTableSkin } from '../../data/skins';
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
    subtitle: 'Master straight pots and cut angles on Tournament Emerald oak.',
    accentColor: '#145a3a',
    tableId: 'table_emerald',
  },
  {
    world: 2,
    name: 'Metropolitan Club',
    subtitle: 'Refine safety control and bank angles on Championship Navy cloth.',
    accentColor: '#193a5e',
    tableId: 'table_navy',
  },
  {
    world: 3,
    name: 'Championship Tour',
    subtitle: 'Navigate fast cloth and tight frames on Highland Tartan baize.',
    accentColor: '#1b4332',
    tableId: 'table_highland',
  },
  {
    world: 4,
    name: 'Copper Parlor',
    subtitle: 'Ball-in-hand anywhere and burnished bronze herringbone under copper lamps.',
    accentColor: '#c87533',
    tableId: 'table_bronze_open',
  },
  {
    world: 5,
    name: 'Midnight Bar',
    subtitle: 'Call every shot on Shadow Slate Damascus under low-vignette lamps.',
    accentColor: '#475569',
    tableId: 'table_shadow_slate',
  },
  {
    world: 6,
    name: 'Desert Cantina',
    subtitle: 'Bank shots and break-and-runs on warm Camel Cashmere baize.',
    accentColor: '#b08a55',
    tableId: 'table_camel',
  },
  {
    world: 7,
    name: 'Royal Ballroom',
    subtitle: 'Formal worsted speed, strict rail rules, and Crimson Crown precision.',
    accentColor: '#781423',
    tableId: 'table_crimson_crown',
  },
  {
    world: 8,
    name: 'Glacier Lodge',
    subtitle: 'Arctic Trophy ice baize where safety play and snookers dominate.',
    accentColor: '#3b7496',
    tableId: 'table_arctic_trophy',
  },
  {
    world: 9,
    name: 'Ember Arena',
    subtitle: 'Tournament L6 rules and race-to-3 spotlight frames on volcanic Magma Floor.',
    accentColor: '#e06a2c',
    tableId: 'table_magma',
  },
  {
    world: 10,
    name: 'Grand Championship',
    subtitle: 'Ten final trials culminating on the deep-teal Grand Final arena table.',
    accentColor: '#0e6666',
    tableId: 'table_grand_final',
  },
];

export const EIGHT_BALL_WORLDS: WorldDef[] = WORLD_META.map((m) => {
  const table = getTableSkin(m.tableId);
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

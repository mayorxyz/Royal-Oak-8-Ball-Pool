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
    name: 'Lakeside Club',
    subtitle: 'Master lowest-ball rotation and crisp combos on Marble Hall stone.',
    accentColor: '#2d6a4f',
    tableId: 'table_marble_hall',
  },
  {
    world: 2,
    name: 'Steel City',
    subtitle: 'Push-outs and fast worsted speed on brushed Steel Ball slate.',
    accentColor: '#2d3b48',
    tableId: 'table_steel_ball',
  },
  {
    world: 3,
    name: 'Jungle Den',
    subtitle: 'Tight clusters and three-foul discipline on Dragon Hide scales.',
    accentColor: '#0f4a36',
    tableId: 'table_dragon_hide',
  },
  {
    world: 4,
    name: 'Sunset Pier',
    subtitle: 'Claret net pockets, drift banks, and aggressive 9-ball combos.',
    accentColor: '#691c27',
    tableId: 'table_burgundy',
  },
  {
    world: 5,
    name: 'Velvet Lounge',
    subtitle: 'Deep Velvet Plum damask where calling the 9 decides every rack.',
    accentColor: '#492256',
    tableId: 'table_plum',
  },
  {
    world: 6,
    name: 'Cobalt Arcade',
    subtitle: 'Clean lines, Silver Classic cloth, and precision positional run-outs.',
    accentColor: '#223c58',
    tableId: 'table_silver_classic',
  },
  {
    world: 7,
    name: 'Alpine Hall',
    subtitle: 'Call every shot on crisp Arctic Frost cloth and pale ash rails.',
    accentColor: '#6aa4c4',
    tableId: 'table_arctic',
  },
  {
    world: 8,
    name: 'Imperial Court',
    subtitle: 'Woven Persian Court medallion felt with strict snooker defense.',
    accentColor: '#7a1f2b',
    tableId: 'table_persian',
  },
  {
    world: 9,
    name: 'Volcano Room',
    subtitle: 'High-stakes alternating breaks on Obsidian Invitational baize.',
    accentColor: '#f59e0b',
    tableId: 'table_obsidian_invitational',
  },
  {
    world: 10,
    name: 'Nine Ball Masters',
    subtitle: 'Gold Masters midnight-navy arena culminating in a race-to-7 finale.',
    accentColor: '#142d4c',
    tableId: 'table_gold_masters',
  },
];

export const NINE_BALL_WORLDS: WorldDef[] = WORLD_META.map((m) => {
  const table = getTableSkin(m.tableId);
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

import { ShotTelemetry } from './types';

export interface PrimitiveFoulFlags {
  scratch: boolean;
  noContact: boolean;
  noCushionAfterContact: boolean;
  ballOffTable: boolean;
}

export function inspectPrimitiveFouls(telemetry: ShotTelemetry): PrimitiveFoulFlags {
  const scratch = telemetry.cueScratched;
  const noContact = telemetry.firstContactBallId === null;
  const noCushionAfterContact =
    !noContact &&
    !telemetry.railHitAfterContact &&
    telemetry.pocketedBallIds.length === 0;
  const ballOffTable = telemetry.ballOffTable;

  return {
    scratch,
    noContact,
    noCushionAfterContact,
    ballOffTable,
  };
}

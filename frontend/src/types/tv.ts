export type TvServiceMode = "LIVE" | "COMING_SOON";

export interface TvServiceFlag {
  mode: TvServiceMode;
  label?: string;
  note?: string;
}

export interface TvDisplayConfig {
  boardTitle?: string;
  turfNote?: string;
  poolNote?: string;
  bookingQrUrl: string;
  bookingQrLabel: string;
  bookingQrSubtext: string;
  services: {
    turf: TvServiceFlag;
    pool: TvServiceFlag;
    coworking: TvServiceFlag;
    banquet: TvServiceFlag;
    cafe: TvServiceFlag;
  };
}

export type TvSlotStatus = "AVAILABLE" | "ONGOING" | "HELD" | "BOOKED" | "CLOSED";

export interface TvTurfSlot {
  startTime: string;
  endTime: string;
  label: string;
  status: TvSlotStatus;
  isOngoing: boolean;
  remainingMins: number | null;
  reason: string | null;
}

export interface TvPoolSession {
  startTime: string;
  endTime: string;
  label: string;
  openSpots: number;
  totalCapacity: number;
  status: TvSlotStatus;
  isOngoing: boolean;
  remainingMins: number | null;
}

export interface TvCoworkingSpace {
  name: string;
  totalCapacity: number;
  openCount: number;
  status: TvSlotStatus;
}

export interface TvBanquetStatus {
  todayReserved: boolean;
  sessionCount: number;
  headline: string;
}

export interface TvCafeStatus {
  statusLabel: string;
  hoursLabel: string;
  specialNote: string;
}

export interface TvStatusPayload {
  date: string;
  generatedAt: string;
  config: TvDisplayConfig;
  turf: {
    closed: boolean;
    closureReason: string | null;
    arenaName: string;
    availableCount: number;
    totalCount: number;
    currentSlot: TvTurfSlot | null;
    slots: TvTurfSlot[];
  };
  pool: {
    totalCapacity: number;
    openSpotsNow: number;
    currentSession: TvPoolSession | null;
    currentSessionLabel: string;
    sessions: TvPoolSession[];
  };
  coworking: {
    spaces: TvCoworkingSpace[];
  } | null;
  banquet: TvBanquetStatus | null;
  cafe: TvCafeStatus | null;
}

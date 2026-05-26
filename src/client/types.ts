export type WorkType = {
  id: number;
  name: string;
};

export type WorkEntry = {
  id: number;
  performedAt: string;
  workTypeId: number;
  workTypeName: string;
  volume: number;
  unit: string;
  performer: string;
};

export type EntryPayload = {
  performedAt: string;
  workTypeId: number;
  volume: number;
  unit: string;
  performer: string;
};
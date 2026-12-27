export type PlacedItem = { id: string; kind: string; x: number; z: number; rot: number; color?: string; floor: number; wall?: boolean };
export type RoomState = { type: "room" | "palace" | "library" | "cafe"; floors: number; size: number; floorMat: string; wallMat: string; windowKind: string; doorKind: string; items: PlacedItem[] };

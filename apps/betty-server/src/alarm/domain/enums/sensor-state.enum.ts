export const SensorState = {
  OPENED: "OPENED",
  CLOSED: "CLOSED",
} as const;

export type SensorState = typeof SensorState[keyof typeof SensorState];
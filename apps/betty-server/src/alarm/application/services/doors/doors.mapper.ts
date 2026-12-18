import { SensorType } from "../../../domain/entities/sensor.entity";

export enum DoorPin {
    CLARABOYAS = 27,
    PUERTA_TRASERA = 12,
    PUERTA_LATERAL = 16,
    PUERTA_COPILOTO = 5,
    PUERTA_PILOTO = 6,
}
  
export const DOOR_NAMES: Record<DoorPin, string> = {
    [DoorPin.CLARABOYAS]: 'Claraboyas',
    [DoorPin.PUERTA_TRASERA]: 'Puerta trasera',
    [DoorPin.PUERTA_LATERAL]: 'Puerta lateral',
    [DoorPin.PUERTA_PILOTO]: 'Puerta piloto',
    [DoorPin.PUERTA_COPILOTO]: 'Puerta copiloto',
};
  
export const PIN_TO_SENSOR: Record<DoorPin, SensorType> = {
    [DoorPin.CLARABOYAS]: 'door_claraboyas',
    [DoorPin.PUERTA_TRASERA]: 'door_trasera',
    [DoorPin.PUERTA_LATERAL]: 'door_lateral',
    [DoorPin.PUERTA_PILOTO]: 'door_piloto',
    [DoorPin.PUERTA_COPILOTO]: 'door_copiloto',
};
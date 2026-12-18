export interface AlarmTriggerDataInput {
    eventType: AlarmTriggerEventType;
    metadata?: {
        doorName?: string,
        distanceMeters?: number
    };
}

export enum AlarmTriggerEventType {
    DOOR_OPENED = 'door_opened',
    MOTION_DETECTED = 'motion_detected',
    LOCATION_MOVED = 'location_moved',
    CAMERA_DETECTION = 'camera_detection'
}
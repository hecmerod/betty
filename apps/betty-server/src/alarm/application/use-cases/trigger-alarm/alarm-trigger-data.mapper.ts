import { AlarmTriggerDataInput, AlarmTriggerEventType } from "./alarm-trigger-data.input";

export class AlarmTriggerDataMapper {  

    static toString(input: AlarmTriggerDataInput ): string {
      switch (input.eventType) {
        case AlarmTriggerEventType.DOOR_OPENED:            
            return `${input.metadata?.doorName} opened`;
        case AlarmTriggerEventType.LOCATION_MOVED:
            return 'Location moved';
        case AlarmTriggerEventType.CAMERA_DETECTION:
            return 'Camera detected a person';
        case AlarmTriggerEventType.MOTION_DETECTED:
            return 'Motion detection';
      }
    }
  }
  
import { AlarmTriggerEventType } from "../../../alarm/application/use-cases/trigger-alarm/alarm-trigger-data.input";

export interface IGpioPort {
  setPin(pin: number, state: boolean): Promise<void>;
  getPin(pin: number): Promise<boolean>;
  watchPin(
    pin: number,
    onEvent: (eventType: AlarmTriggerEventType, state: boolean) => void,
    onError?: (error: string) => void,
    onExit?: (code: number | null) => void
  ): void;
  unwatchPin(pin: number): void;
}

import {
  Inject,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { GPIO_ADAPTER } from '../../../../gpio/infrastructure/ioc/gpio.symbols';
import { IGpioPort } from '../../../../gpio/domain/ports/gpio.port';
import { TriggerAlarmUseCase } from '../../use-cases/trigger-alarm/trigger-alarm.use-case';
import { SENSOR_REPOSITORY } from '../../../infrastructure/ioc/symbols';
import { SensorRepository } from '../../../domain/repositories/sensor.repository';
import { SensorType } from '../../../domain/entities/sensor.entity';
import { DOOR_NAMES, DoorPin, PIN_TO_SENSOR } from './doors.mapper';
import { AlarmTriggerEventType } from '../../use-cases/trigger-alarm/alarm-trigger-data.input';

export const DOOR_OPEN_CONFIRMATION_MS = 2000;

@Injectable()
export class DoorsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DoorsService.name);
  private readonly DOOR_PINS = [
    DoorPin.CLARABOYAS,
    DoorPin.PUERTA_TRASERA,
    DoorPin.PUERTA_LATERAL,
    DoorPin.PUERTA_COPILOTO,
    DoorPin.PUERTA_PILOTO,
  ];
  private readonly pendingConfirmations = new Map<DoorPin, NodeJS.Timeout>();
  private readonly doorOpenState = new Map<DoorPin, boolean>();

  constructor(
    @Inject(GPIO_ADAPTER) private readonly gpioAdapter: IGpioPort,
    @Inject() private readonly triggerAlarmUseCase: TriggerAlarmUseCase,
    @Inject(SENSOR_REPOSITORY)
    private readonly sensorRepository: SensorRepository,
  ) { }

  async onModuleInit() {
    for (const pin of this.DOOR_PINS) {
      const sensorId = PIN_TO_SENSOR[pin];
      const isListening = await this.sensorRepository.isListening(sensorId);

      if (isListening) this.startDoorMonitoring(pin);
    }
  }

  onModuleDestroy() {
    for (const pin of this.DOOR_PINS) {
      this.cancelDoorOpenConfirmation(pin);
    }
  }

  async enableMonitoring(sensorId: SensorType): Promise<void> {
    const pin = this.getSensorPin(sensorId);
    const isListening = await this.sensorRepository.isListening(sensorId);

    if (isListening) return;

    await this.sensorRepository.enableListening(sensorId);
    this.startDoorMonitoring(pin);
  }

  async disableMonitoring(sensorId: SensorType): Promise<void> {
    const pin = this.getSensorPin(sensorId);
    const isListening = await this.sensorRepository.isListening(sensorId);

    if (!isListening) return;

    await this.sensorRepository.disableListening(sensorId);
    this.stopDoorMonitoring(pin);
  }

  private startDoorMonitoring(pin: DoorPin): void {
    this.gpioAdapter.watchPin(
      pin,
      (eventType, state) => this.onDoorEvent(pin, eventType, state),
      (error) =>
        this.logger.error(`Door monitoring error on pin ${pin}: ${error}`)
    );
    this.logger.log(`Started monitoring for ${DOOR_NAMES[pin]}`);
  }

  private stopDoorMonitoring(pin: DoorPin): void {
    this.cancelDoorOpenConfirmation(pin);
    this.doorOpenState.delete(pin);
    this.gpioAdapter.unwatchPin(pin);
    this.logger.log(`Stopped monitoring for ${DOOR_NAMES[pin]}`);
  }

  private async onDoorEvent(
    pin: DoorPin,
    _eventType: string,
    state: boolean
  ): Promise<void> {
    this.doorOpenState.set(pin, state);

    if (!state) {
      if (this.pendingConfirmations.has(pin)) {
        this.logger.log(
          `Ignored false positive on ${DOOR_NAMES[pin]}: closed before confirmation`
        );
      }
      this.cancelDoorOpenConfirmation(pin);
      return;
    }

    this.scheduleDoorOpenConfirmation(pin);
  }

  private scheduleDoorOpenConfirmation(pin: DoorPin): void {
    this.cancelDoorOpenConfirmation(pin);

    const timeout = setTimeout(() => {
      void this.confirmDoorOpen(pin);
    }, DOOR_OPEN_CONFIRMATION_MS);

    this.pendingConfirmations.set(pin, timeout);
  }

  private cancelDoorOpenConfirmation(pin: DoorPin): void {
    const timeout = this.pendingConfirmations.get(pin);
    if (!timeout) return;

    clearTimeout(timeout);
    this.pendingConfirmations.delete(pin);
  }

  private async confirmDoorOpen(pin: DoorPin): Promise<void> {
    this.pendingConfirmations.delete(pin);

    if (!this.doorOpenState.get(pin)) return;

    const sensorId = PIN_TO_SENSOR[pin];
    const isListening = await this.sensorRepository.isListening(sensorId);

    if (!isListening || !this.doorOpenState.get(pin)) return;

    const doorName = DOOR_NAMES[pin];

    await this.triggerAlarmUseCase.execute({
      eventType: AlarmTriggerEventType.DOOR_OPENED,
      metadata: { doorName },
    });
  }

  private getSensorPin(sensorId: SensorType): DoorPin {
    const entry = Object.entries(PIN_TO_SENSOR).find(
      ([, sensor]) => sensor === sensorId
    );

    if (!entry) throw new Error(`Invalid sensor ID: ${sensorId}`);

    return parseInt(entry[0]) as DoorPin;
  }
}

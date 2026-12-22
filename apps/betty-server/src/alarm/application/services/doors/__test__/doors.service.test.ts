import { IGpioPort } from '../../../../../gpio/domain/ports/gpio.port';
import { SensorRepository } from '../../../../domain/repositories/sensor.repository';
import { TriggerAlarmUseCase } from '../../../use-cases/trigger-alarm/trigger-alarm.use-case';
import { AlarmTriggerEventType } from '../../../use-cases/trigger-alarm/alarm-trigger-data.input';
import {
  DOOR_OPEN_CONFIRMATION_MS,
  DoorsService,
} from '../doors.service';
import { DoorPin } from '../doors.mapper';

describe('DoorsService', () => {
  let service: DoorsService;
  let mockGpioAdapter: jest.Mocked<IGpioPort>;
  let mockTriggerAlarmUseCase: jest.Mocked<Pick<TriggerAlarmUseCase, 'execute'>>;
  let mockSensorRepository: jest.Mocked<
    Pick<
      SensorRepository,
      'isListening' | 'enableListening' | 'disableListening'
    >
  >;
  let pinHandlers: Map<number, (eventType: string, state: boolean) => void>;

  beforeEach(async () => {
    jest.useFakeTimers();
    pinHandlers = new Map();

    mockGpioAdapter = {
      setPin: jest.fn(),
      getPin: jest.fn(),
      watchPin: jest.fn((pin, onEvent) => {
        pinHandlers.set(pin, onEvent);
      }),
      unwatchPin: jest.fn(),
    };

    mockTriggerAlarmUseCase = {
      execute: jest.fn().mockResolvedValue(true),
    };

    mockSensorRepository = {
      isListening: jest.fn().mockResolvedValue(true),
      enableListening: jest.fn().mockResolvedValue(undefined),
      disableListening: jest.fn().mockResolvedValue(undefined),
    };

    service = new DoorsService(
      mockGpioAdapter,
      mockTriggerAlarmUseCase as unknown as TriggerAlarmUseCase,
      mockSensorRepository as unknown as SensorRepository
    );

    await service.onModuleInit();
  });

  afterEach(() => {
    service.onModuleDestroy();
    jest.useRealTimers();
  });

  function emitDoorEvent(pin: DoorPin, state: boolean): void {
    const handler = pinHandlers.get(pin);
    if (!handler) throw new Error(`No handler for pin ${pin}`);
    handler(state ? 'RISING' : 'FALLING', state);
  }

  it('should start monitoring listening door pins', () => {
    expect(mockGpioAdapter.watchPin).toHaveBeenCalledTimes(5);
    expect(pinHandlers.has(DoorPin.PUERTA_TRASERA)).toBe(true);
  });

  it('should trigger the alarm when a door stays open through the confirmation window', async () => {
    emitDoorEvent(DoorPin.PUERTA_TRASERA, true);

    expect(mockTriggerAlarmUseCase.execute).not.toHaveBeenCalled();

    await jest.advanceTimersByTimeAsync(DOOR_OPEN_CONFIRMATION_MS);

    expect(mockTriggerAlarmUseCase.execute).toHaveBeenCalledWith({
      eventType: AlarmTriggerEventType.DOOR_OPENED,
      metadata: { doorName: 'Puerta trasera' },
    });
  });

  it('should ignore a brief open that closes before confirmation', async () => {
    emitDoorEvent(DoorPin.PUERTA_LATERAL, true);
    emitDoorEvent(DoorPin.PUERTA_LATERAL, false);

    await jest.advanceTimersByTimeAsync(DOOR_OPEN_CONFIRMATION_MS);

    expect(mockTriggerAlarmUseCase.execute).not.toHaveBeenCalled();
  });

  it('should confirm each door independently', async () => {
    emitDoorEvent(DoorPin.PUERTA_PILOTO, true);
    emitDoorEvent(DoorPin.PUERTA_COPILOTO, true);
    emitDoorEvent(DoorPin.PUERTA_COPILOTO, false);

    await jest.advanceTimersByTimeAsync(DOOR_OPEN_CONFIRMATION_MS);

    expect(mockTriggerAlarmUseCase.execute).toHaveBeenCalledTimes(1);
    expect(mockTriggerAlarmUseCase.execute).toHaveBeenCalledWith({
      eventType: AlarmTriggerEventType.DOOR_OPENED,
      metadata: { doorName: 'Puerta piloto' },
    });
  });

  it('should not trigger if the sensor is disabled during confirmation', async () => {
    emitDoorEvent(DoorPin.CLARABOYAS, true);
    mockSensorRepository.isListening.mockResolvedValue(false);

    await jest.advanceTimersByTimeAsync(DOOR_OPEN_CONFIRMATION_MS);

    expect(mockTriggerAlarmUseCase.execute).not.toHaveBeenCalled();
  });

  it('should cancel a pending confirmation when monitoring is stopped', async () => {
    emitDoorEvent(DoorPin.PUERTA_TRASERA, true);

    mockSensorRepository.isListening.mockResolvedValue(true);
    await service.disableMonitoring('door_trasera');

    await jest.advanceTimersByTimeAsync(DOOR_OPEN_CONFIRMATION_MS);

    expect(mockGpioAdapter.unwatchPin).toHaveBeenCalledWith(
      DoorPin.PUERTA_TRASERA
    );
    expect(mockTriggerAlarmUseCase.execute).not.toHaveBeenCalled();
  });
});

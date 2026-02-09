import { Injectable, BadRequestException } from '@nestjs/common';
import { DataSource } from 'typeorm';

@Injectable()
export class IngestionService {
  constructor(private readonly dataSource: DataSource) {}

  async ingest(payload: any) {
    if (!payload) {
      throw new BadRequestException('Payload is missing');
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      /**
       * ============================
       * VEHICLE TELEMETRY (DC SIDE)
       * ============================
       * Document payload:
       * { vehicleId, soc, kwhDeliveredDc, batteryTemp, timestamp }
       */
      if (payload.vehicleId) {
        if (
          payload.soc === undefined ||
          payload.kwhDeliveredDc === undefined ||
          payload.batteryTemp === undefined ||
          !payload.timestamp
        ) {
          throw new BadRequestException('Invalid vehicle telemetry payload');
        }

        // History table (INSERT ONLY)
        await queryRunner.query(
          `
          INSERT INTO vehicle_telemetry_history
          (vehicle_id, soc, kwh_delivered_dc, battery_temp, timestamp)
          VALUES ($1, $2, $3, $4, $5)
          `,
          [
            payload.vehicleId,
            payload.soc,
            payload.kwhDeliveredDc,
            payload.batteryTemp,
            payload.timestamp,
          ],
        );

        // Live table (UPSERT)
        await queryRunner.query(
          `
          INSERT INTO vehicle_live_status
          (vehicle_id, soc, last_kwh_delivered_dc, avg_battery_temp, updated_at)
          VALUES ($1, $2, $3, $4, NOW())
          ON CONFLICT (vehicle_id)
          DO UPDATE SET
            soc = EXCLUDED.soc,
            last_kwh_delivered_dc = EXCLUDED.last_kwh_delivered_dc,
            avg_battery_temp = EXCLUDED.avg_battery_temp,
            updated_at = NOW()
          `,
          [
            payload.vehicleId,
            payload.soc,
            payload.kwhDeliveredDc,
            payload.batteryTemp,
          ],
        );
      } else if (payload.meterId) {
        /**
         * =========================
         * METER TELEMETRY (AC SIDE)
         * =========================
         * Document payload:
         * { meterId, kwhConsumedAc, voltage, timestamp }
         */
        if (
          payload.kwhConsumedAc === undefined ||
          payload.voltage === undefined ||
          !payload.timestamp
        ) {
          throw new BadRequestException('Invalid meter telemetry payload');
        }

        // History table (INSERT ONLY)
        await queryRunner.query(
          `
          INSERT INTO meter_telemetry_history
          (meter_id, kwh_consumed_ac, voltage, timestamp)
          VALUES ($1, $2, $3, $4)
          `,
          [
            payload.meterId,
            payload.kwhConsumedAc,
            payload.voltage,
            payload.timestamp,
          ],
        );

        // Live table (UPSERT)
        await queryRunner.query(
          `
          INSERT INTO meter_live_status
          (meter_id, last_kwh_consumed_ac, voltage, updated_at)
          VALUES ($1, $2, $3, NOW())
          ON CONFLICT (meter_id)
          DO UPDATE SET
            last_kwh_consumed_ac = EXCLUDED.last_kwh_consumed_ac,
            voltage = EXCLUDED.voltage,
            updated_at = NOW()
          `,
          [payload.meterId, payload.kwhConsumedAc, payload.voltage],
        );
      } else {
        /**
         * =========================
         * UNKNOWN PAYLOAD
         * =========================
         */
        throw new BadRequestException('Unknown telemetry type');
      }

      await queryRunner.commitTransaction();
      return { status: 'ok' };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}

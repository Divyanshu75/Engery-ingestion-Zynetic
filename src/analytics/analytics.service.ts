import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

@Injectable()
export class AnalyticsService {
  constructor(private readonly dataSource: DataSource) {}

  async getVehiclePerformance(vehicleId: string) {
    const result = await this.dataSource.query(
      `
      SELECT
        -- Total AC energy consumed (all meters)
        (
          SELECT COALESCE(SUM(kwh_consumed_ac), 0)
          FROM meter_telemetry_history
          WHERE timestamp >= NOW() - INTERVAL '24 hours'
        ) AS total_ac,

        -- Total DC energy delivered (specific vehicle)
        (
          SELECT COALESCE(SUM(kwh_delivered_dc), 0)
          FROM vehicle_telemetry_history
          WHERE vehicle_id = $1
            AND timestamp >= NOW() - INTERVAL '24 hours'
        ) AS total_dc,

        -- Average battery temperature (specific vehicle)
        (
          SELECT COALESCE(AVG(battery_temp), 0)
          FROM vehicle_telemetry_history
          WHERE vehicle_id = $1
            AND timestamp >= NOW() - INTERVAL '24 hours'
        ) AS avg_battery_temp
      `,
      [vehicleId],
    );

    const row = result[0];

    const totalAc = Number(row.total_ac);
    const totalDc = Number(row.total_dc);

    return {
      vehicleId,
      totalEnergyConsumedAc: totalAc,
      totalEnergyDeliveredDc: totalDc,
      efficiencyRatio: totalAc > 0 ? totalDc / totalAc : 0,
      averageBatteryTemperature: Number(row.avg_battery_temp),
    };
  }
}

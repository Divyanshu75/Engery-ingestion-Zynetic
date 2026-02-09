-- HISTORY TABLES (cold data)

CREATE TABLE IF NOT EXISTS meter_telemetry_history (
  id BIGSERIAL PRIMARY KEY,
  meter_id TEXT NOT NULL,
  kwh_consumed_ac NUMERIC NOT NULL,
  voltage NUMERIC NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_meter_history_time
ON meter_telemetry_history (meter_id, timestamp);

CREATE TABLE IF NOT EXISTS vehicle_telemetry_history (
  id BIGSERIAL PRIMARY KEY,
  vehicle_id TEXT NOT NULL,
  soc INTEGER NOT NULL,
  kwh_delivered_dc NUMERIC NOT NULL,
  battery_temp NUMERIC NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_vehicle_history_time
ON vehicle_telemetry_history (vehicle_id, timestamp);

-- LIVE TABLES (hot data)

CREATE TABLE IF NOT EXISTS meter_live_status (
  meter_id TEXT PRIMARY KEY,
  last_kwh_consumed_ac NUMERIC,
  voltage NUMERIC,
  updated_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS vehicle_live_status (
  vehicle_id TEXT PRIMARY KEY,
  soc INTEGER,
  last_kwh_delivered_dc NUMERIC,
  avg_battery_temp NUMERIC,
  updated_at TIMESTAMPTZ NOT NULL
);

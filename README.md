Data Correlation Strategy

The system ingests two independent telemetry streams:

Smart Meter telemetry (AC, grid side)

Vehicle telemetry (DC, battery side)

These streams are not directly relational at ingestion time. Instead of enforcing a rigid schema-level relationship (e.g., foreign keys or joins), correlation is performed analytically over a bounded time window.

For analytics:

AC energy is aggregated from meter telemetry over the last 24 hours

DC energy is aggregated from vehicle telemetry for a given vehicle over the same window

Efficiency is derived as DC / AC

This approach reflects real-world fleet systems where:

Devices are loosely coupled

Timestamps may drift

Forcing strict joins would be brittle and expensive

By correlating via time windows, the system remains flexible, resilient to data irregularities, and scalable.

High-Volume Data Handling (14.4M Records / Day)

The platform is designed to handle approximately:

10,000 devices × 2 telemetry streams × 60 updates/hour × 24 hours
≈ 14.4 million records per day

To support this volume efficiently, the system applies the following strategies:

1️⃣ Hot vs Cold Data Separation

Cold (Historical) Tables

Append-only inserts for every telemetry reading

Optimized for write throughput and long-term analytics

No updates or deletes

Hot (Live) Tables

Maintain only the latest known state per device

Updated via UPSERT operations

Enable dashboards to read current status without scanning historical data

This separation ensures write-heavy ingestion does not impact read performance.

2️⃣ Insert-Only Ingestion Path

All historical telemetry uses an append-only INSERT strategy, which:

Minimizes lock contention

Avoids write amplification

Scales linearly with incoming data volume

This is critical when ingesting millions of rows per day.

3️⃣ Time-Bounded Analytics Queries

Analytical queries are explicitly constrained to a 24-hour window using indexed timestamp columns.

Benefits:

Prevents full table scans

Keeps query execution time predictable

Enables analytics to scale as historical tables grow

4️⃣ Index-Driven Access Patterns

Indexes are applied on:

timestamp

Device identifiers (vehicle_id, meter_id)

This ensures both ingestion and analytics operate on narrow index ranges, even as tables grow to billions of rows.

---

---

How to Run the Project
Prerequisites

Make sure the following are installed on your machine:

Docker

Docker Compose

Verify installation:

docker --version
docker compose version

Clone the Repository
git clone

Start the Application
docker compose up --build

This will:

Start PostgreSQL

Start the NestJS API

Initialize the database schema

Expose the API on port 3000

3Ingest Telemetry Data

Meter Telemetry
POST http://localhost:3000/v1/ingest
Content-Type: application/json

{
"meterId": "MTR-1",
"kwhConsumedAc": 12.5,
"voltage": 230,
"timestamp": "2026-02-09T06:00:00Z"
}

Vehicle Telemetry
POST http://localhost:3000/v1/ingest
Content-Type: application/json

{
"vehicleId": "EV-1",
"soc": 80,
"kwhDeliveredDc": 10.2,
"batteryTemp": 38,
"timestamp": "2026-02-09T06:00:00Z"
}

Query Analytics
GET http://localhost:3000/v1/analytics/performance/EV-1

Example response:

{
"vehicleId": "EV-1",
"totalEnergyConsumedAc": 25,
"totalEnergyDeliveredDc": 10.2,
"efficiencyRatio": 0.408,
"averageBatteryTemperature": 38
}

ummary

This architecture enables:

Robust polymorphic ingestion

Efficient handling of 14.4M+ records/day

Fast analytics without full table scans

Clean separation of operational and analytical workloads

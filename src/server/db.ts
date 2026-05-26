import "dotenv/config";
import pg from "pg";

const { Pool } = pg;

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL ?? "postgres://journal:journal@localhost:5432/construction_journal"
});

const seedWorkTypes = [
  "Кладка перегородок",
  "Монтаж опалубки",
  "Армирование",
  "Бетонирование",
  "Штукатурные работы",
  "Монтаж инженерных сетей",
  "Укладка плитки",
  "Гидроизоляция"
];

const seedEntries = [
  {
    performedAt: "2026-05-20",
    workType: "Кладка перегородок",
    volume: 24,
    unit: "м3",
    performer: "Иванов Сергей Петрович"
  },
  {
    performedAt: "2026-05-21",
    workType: "Монтаж опалубки",
    volume: 42,
    unit: "м2",
    performer: "Бригада N 2"
  },
  {
    performedAt: "2026-05-22",
    workType: "Армирование",
    volume: 1.8,
    unit: "т",
    performer: "Петров Андрей Викторович"
  },
  {
    performedAt: "2026-05-23",
    workType: "Бетонирование",
    volume: 18.5,
    unit: "м3",
    performer: "Бригада монолитчиков"
  },
  {
    performedAt: "2026-05-24",
    workType: "Монтаж инженерных сетей",
    volume: 36,
    unit: "м",
    performer: "Сидоров Максим Олегович"
  }
];

export async function initDatabase() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS work_types (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL UNIQUE
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS work_entries (
      id SERIAL PRIMARY KEY,
      performed_at DATE NOT NULL,
      work_type_id INTEGER NOT NULL REFERENCES work_types(id),
      volume NUMERIC(12, 2) NOT NULL CHECK (volume > 0),
      unit TEXT NOT NULL,
      performer TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  for (const name of seedWorkTypes) {
    await pool.query("INSERT INTO work_types (name) VALUES ($1) ON CONFLICT (name) DO NOTHING", [name]);
  }

  const entriesCount = await pool.query("SELECT COUNT(*)::int AS count FROM work_entries");

  if (entriesCount.rows[0].count === 0) {
    for (const entry of seedEntries) {
      await pool.query(
        `
          INSERT INTO work_entries (performed_at, work_type_id, volume, unit, performer)
          SELECT $1, wt.id, $3, $4, $5
          FROM work_types wt
          WHERE wt.name = $2
        `,
        [entry.performedAt, entry.workType, entry.volume, entry.unit, entry.performer]
      );
    }
  }
}
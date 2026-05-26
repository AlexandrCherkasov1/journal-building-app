import cors from "cors";
import express from "express";
import { ZodError } from "zod";
import { pool, initDatabase } from "./db";
import { entrySchema, querySchema } from "./validation";

const app = express();
const port = Number(process.env.PORT ?? 3001);

app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("/api/work-types", async (_req, res, next) => {
  try {
    const result = await pool.query("SELECT id, name FROM work_types ORDER BY name ASC");
    res.json(result.rows);
  } catch (error) {
    next(error);
  }
});

app.get("/api/entries", async (req, res, next) => {
  try {
    const query = querySchema.parse(req.query);
    const params: unknown[] = [];
    const where: string[] = [];

    if (query.date) {
      params.push(query.date);
      where.push(`e.performed_at = $${params.length}`);
    }

    if (query.dateFrom) {
      params.push(query.dateFrom);
      where.push(`e.performed_at >= $${params.length}`);
    }

    if (query.dateTo) {
      params.push(query.dateTo);
      where.push(`e.performed_at <= $${params.length}`);
    }

    const result = await pool.query(
      `
        SELECT
          e.id,
          TO_CHAR(e.performed_at, 'YYYY-MM-DD') AS "performedAt",
          e.work_type_id AS "workTypeId",
          wt.name AS "workTypeName",
          e.volume::float AS volume,
          e.unit,
          e.performer
        FROM work_entries e
        JOIN work_types wt ON wt.id = e.work_type_id
        ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
        ORDER BY e.performed_at ${query.sort === "asc" ? "ASC" : "DESC"}, e.id DESC
      `,
      params
    );

    res.json(result.rows);
  } catch (error) {
    next(error);
  }
});

app.post("/api/entries", async (req, res, next) => {
  try {
    const entry = entrySchema.parse(req.body);
    const result = await pool.query(
      `
        INSERT INTO work_entries (performed_at, work_type_id, volume, unit, performer)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id
      `,
      [entry.performedAt, entry.workTypeId, entry.volume, entry.unit, entry.performer]
    );

    res.status(201).json({ id: result.rows[0].id });
  } catch (error) {
    next(error);
  }
});

app.put("/api/entries/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ message: "Некорректный идентификатор записи" });
      return;
    }

    const entry = entrySchema.parse(req.body);
    const result = await pool.query(
      `
        UPDATE work_entries
        SET performed_at = $1,
            work_type_id = $2,
            volume = $3,
            unit = $4,
            performer = $5,
            updated_at = NOW()
        WHERE id = $6
      `,
      [entry.performedAt, entry.workTypeId, entry.volume, entry.unit, entry.performer, id]
    );

    if (result.rowCount === 0) {
      res.status(404).json({ message: "Запись не найдена" });
      return;
    }

    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

app.delete("/api/entries/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ message: "Некорректный идентификатор записи" });
      return;
    }

    const result = await pool.query("DELETE FROM work_entries WHERE id = $1", [id]);

    if (result.rowCount === 0) {
      res.status(404).json({ message: "Запись не найдена" });
      return;
    }

    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (error instanceof ZodError) {
    res.status(400).json({ message: "Проверьте заполнение формы", errors: error.flatten().fieldErrors });
    return;
  }

  console.error(error);
  res.status(500).json({ message: "Внутренняя ошибка сервера" });
});

initDatabase()
  .then(() => {
    app.listen(port, () => {
      console.log(`API started on http://localhost:${port}`);
    });
  })
  .catch((error) => {
    console.error("Database initialization failed", error);
    process.exit(1);
  });
import { z } from "zod";

export const entrySchema = z.object({
  performedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Укажите дату выполнения"),
  workTypeId: z.coerce.number().int().positive("Выберите вид работ"),
  volume: z.coerce.number().positive("Объем должен быть больше нуля"),
  unit: z.enum(["м3", "м2", "м", "пог. м", "т", "шт"], {
    required_error: "Укажите единицу измерения",
    invalid_type_error: "Укажите единицу измерения"
  }),
  performer: z.string().trim().min(1, "Укажите исполнителя").max(120)
});

export const querySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  dateFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  dateTo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  sort: z.enum(["asc", "desc"]).optional().default("desc")
});
import { Edit2, Plus, Save, Trash2, X } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { createEntry, deleteEntry, getEntries, getWorkTypes, updateEntry } from "./api";
import type { EntryPayload, WorkEntry, WorkType } from "./types";
import "./styles.css";

const units = ["м3", "м2", "м", "пог. м", "т", "шт"];

const blankForm: EntryPayload = {
  performedAt: new Date().toISOString().slice(0, 10),
  workTypeId: 0,
  volume: 0,
  unit: "м3",
  performer: ""
};

type FieldErrors = Partial<Record<keyof EntryPayload, string>>;

export function App() {
  const [entries, setEntries] = useState<WorkEntry[]>([]);
  const [workTypes, setWorkTypes] = useState<WorkType[]>([]);
  const [form, setForm] = useState<EntryPayload>(blankForm);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [editingId, setEditingId] = useState<number | null>(null);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sort, setSort] = useState<"asc" | "desc">("desc");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [entryToDelete, setEntryToDelete] = useState<WorkEntry | null>(null);

  const isEditing = editingId !== null;

  async function loadData() {
    setLoading(true);
    setMessage("");

    try {
      const [types, journalEntries] = await Promise.all([
        getWorkTypes(),
        getEntries({ dateFrom: dateFrom || undefined, dateTo: dateTo || undefined, sort })
      ]);

      setWorkTypes(types);
      setEntries(journalEntries);

      if (!form.workTypeId && types.length > 0) {
        setForm((current) => ({ ...current, workTypeId: types[0].id }));
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Не удалось загрузить данные");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, [dateFrom, dateTo, sort]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    const errors = validateForm(form);
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

    try {
      if (editingId) {
        await updateEntry(editingId, form);
        setMessage("Запись обновлена");
      } else {
        await createEntry(form);
        setMessage("Запись добавлена");
      }

      resetForm();
      await loadData();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Не удалось сохранить запись");
    }
  }

  function updateForm<K extends keyof EntryPayload>(field: K, value: EntryPayload[K]) {
    setForm((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
  }

  function startEdit(entry: WorkEntry) {
    setEditingId(entry.id);
    setForm({
      performedAt: entry.performedAt,
      workTypeId: entry.workTypeId,
      volume: entry.volume,
      unit: entry.unit,
      performer: entry.performer
    });
    setFieldErrors({});
    setMessage("");
  }

  function resetForm() {
    setEditingId(null);
    setFieldErrors({});
    setForm({
      ...blankForm,
      workTypeId: workTypes[0]?.id ?? 0
    });
  }

  async function confirmDelete() {
    if (!entryToDelete) {
      return;
    }

    try {
      await deleteEntry(entryToDelete.id);
      setEntryToDelete(null);
      setMessage("Запись удалена");
      await loadData();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Не удалось удалить запись");
    }
  }

  function clearFilters() {
    setDateFrom("");
    setDateTo("");
    setSort("desc");
  }

  return (
    <main className="page">
      <header className="page-header">
        <div>
          <h1>Журнал выполненных работ</h1>
        </div>
      </header>

      <section className="workspace" aria-label="Рабочая область">
        <form className="entry-form" onSubmit={handleSubmit} noValidate>
          <div className="section-title">
            <div>
              <h2>{isEditing ? "Редактирование записи" : "Новая запись"}</h2>
            </div>
            {isEditing ? (
              <button className="icon-button" type="button" onClick={resetForm} title="Отменить редактирование">
                <X size={18} />
              </button>
            ) : null}
          </div>

          <label>
            Дата выполнения
            <input
              className={fieldErrors.performedAt ? "invalid" : ""}
              type="date"
              value={form.performedAt}
              onChange={(event) => updateForm("performedAt", event.target.value)}
              required
            />
            {fieldErrors.performedAt ? <span className="field-error">{fieldErrors.performedAt}</span> : null}
          </label>

          <label>
            Вид работ
            <select
              className={fieldErrors.workTypeId ? "invalid" : ""}
              value={form.workTypeId}
              onChange={(event) => updateForm("workTypeId", Number(event.target.value))}
              required
            >
              {workTypes.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name}
                </option>
              ))}
            </select>
            {fieldErrors.workTypeId ? <span className="field-error">{fieldErrors.workTypeId}</span> : null}
          </label>

          <div className="form-row">
            <label>
              Объем
              <input
                className={fieldErrors.volume ? "invalid" : ""}
                type="number"
                min="0.01"
                step="0.01"
                value={form.volume || ""}
                onChange={(event) => updateForm("volume", Number(event.target.value))}
                required
              />
              {fieldErrors.volume ? <span className="field-error">{fieldErrors.volume}</span> : null}
            </label>

            <label>
              Ед. изм.
              <select value={form.unit} onChange={(event) => updateForm("unit", event.target.value)}>
                {units.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label>
            Исполнитель
            <input
              className={fieldErrors.performer ? "invalid" : ""}
              type="text"
              value={form.performer}
              onChange={(event) => updateForm("performer", event.target.value)}
              placeholder="ФИО бригадира или работника"
              required
            />
            {fieldErrors.performer ? <span className="field-error">{fieldErrors.performer}</span> : null}
          </label>

          <button className="primary-button" type="submit">
            {isEditing ? <Save size={18} /> : <Plus size={18} />}
            {isEditing ? "Сохранить изменения" : "Добавить запись"}
          </button>

          {message ? <p className="message">{message}</p> : null}
        </form>

        <section className="journal" aria-label="Список записей журнала">
          <div className="journal-head">
            <div>
              <h2>Записи журнала</h2>
            </div>
          </div>

          <div className="toolbar">
            <label>
              Дата с
              <input type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} />
            </label>

            <label>
              Дата по
              <input type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} />
            </label>

            <label>
              Сортировка
              <select value={sort} onChange={(event) => setSort(event.target.value as "asc" | "desc")}>
                <option value="desc">Сначала новые</option>
                <option value="asc">Сначала старые</option>
              </select>
            </label>

            <button className="secondary-button" type="button" onClick={clearFilters}>
              Сбросить
            </button>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Дата</th>
                  <th>Вид работ</th>
                  <th className="numeric">Объем</th>
                  <th>Исполнитель</th>
                  <th aria-label="Действия"></th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={entry.id}>
                    <td className="date-cell">{formatDate(entry.performedAt)}</td>
                    <td>{entry.workTypeName}</td>
                    <td className="numeric">
                      {formatVolume(entry.volume)} {entry.unit}
                    </td>
                    <td>{entry.performer}</td>
                    <td className="actions">
                      <button className="icon-button" type="button" onClick={() => startEdit(entry)} title="Редактировать">
                        <Edit2 size={17} />
                      </button>
                      <button className="icon-button danger" type="button" onClick={() => setEntryToDelete(entry)} title="Удалить">
                        <Trash2 size={17} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {!loading && entries.length === 0 ? (
              <div className="empty">
                <strong>Записей нет</strong>
                <span>Измените фильтр или добавьте новую запись.</span>
              </div>
            ) : null}
            {loading ? <div className="empty">Загрузка...</div> : null}
          </div>
        </section>
      </section>

      {entryToDelete ? (
        <div className="confirm-backdrop" role="presentation">
          <div className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="delete-title">
            <h2 id="delete-title">Удалить запись?</h2>
            <p>
              {formatDate(entryToDelete.performedAt)}, {entryToDelete.workTypeName}, {formatVolume(entryToDelete.volume)}{" "}
              {entryToDelete.unit}
            </p>
            <div className="confirm-actions">
              <button className="secondary-button" type="button" onClick={() => setEntryToDelete(null)}>
                Отмена
              </button>
              <button className="primary-button danger-button" type="button" onClick={confirmDelete}>
                Удалить
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}

function validateForm(payload: EntryPayload) {
  const errors: FieldErrors = {};

  if (!payload.performedAt) {
    errors.performedAt = "Укажите дату выполнения";
  }

  if (!payload.workTypeId) {
    errors.workTypeId = "Выберите вид работ";
  }

  if (!payload.volume || payload.volume <= 0) {
    errors.volume = "Укажите объем больше нуля";
  }

  if (!payload.unit.trim()) {
    errors.unit = "Выберите единицу измерения";
  }

  if (!payload.performer.trim()) {
    errors.performer = "Укажите исполнителя";
  }

  return errors;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("ru-RU").format(new Date(`${value}T00:00:00`));
}

function formatVolume(value: number) {
  return new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 }).format(value);
}
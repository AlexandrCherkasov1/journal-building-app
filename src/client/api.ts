import type { EntryPayload, WorkEntry, WorkType } from "./types";

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...options?.headers
    },
    ...options
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: "Ошибка запроса" }));
    throw new Error(error.message ?? "Ошибка запроса");
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}

export function getWorkTypes() {
  return request<WorkType[]>("/api/work-types");
}

export function getEntries(params: { dateFrom?: string; dateTo?: string; sort: "asc" | "desc" }) {
  const search = new URLSearchParams({ sort: params.sort });

  if (params.dateFrom) {
    search.set("dateFrom", params.dateFrom);
  }

  if (params.dateTo) {
    search.set("dateTo", params.dateTo);
  }

  return request<WorkEntry[]>(`/api/entries?${search.toString()}`);
}

export function createEntry(payload: EntryPayload) {
  return request<{ id: number }>("/api/entries", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function updateEntry(id: number, payload: EntryPayload) {
  return request<void>(`/api/entries/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload)
  });
}

export function deleteEntry(id: number) {
  return request<void>(`/api/entries/${id}`, {
    method: "DELETE"
  });
}
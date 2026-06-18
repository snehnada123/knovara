import type {
  ChatResponse,
  Note,
  NoteSearchResult,
  Token,
  User,
} from "../types";

const API_BASE = "/api/v1";

class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

let onUnauthorized: (() => void) | null = null;

export function setUnauthorizedHandler(handler: () => void) {
  onUnauthorized = handler;
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    onUnauthorized?.();
    throw new ApiError("Session expired. Please sign in again.", 401);
  }

  if (!response.ok) {
    let detail = "Request failed";
    try {
      const body = await response.json();
      detail = body.detail ?? detail;
      if (Array.isArray(detail)) {
        detail = detail.map((d: { msg: string }) => d.msg).join(", ");
      }
    } catch {
      detail = response.statusText || detail;
    }
    throw new ApiError(String(detail), response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}

export const api = {
  register: (email: string, password: string, fullName?: string) =>
    request<User>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password, full_name: fullName }),
    }),

  login: (email: string, password: string) =>
    request<Token>("/auth/login/json", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  getMe: (token: string) => request<User>("/users/me", {}, token),

  getNotes: (token: string) => request<Note[]>("/notes/", {}, token),

  createNote: (data: { title: string; content: string }, token: string) =>
    request<Note>("/notes/", {
      method: "POST",
      body: JSON.stringify(data),
    }, token),

  updateNote: (
    id: string,
    data: { title?: string; content?: string },
    token: string,
  ) =>
    request<Note>(`/notes/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }, token),

  deleteNote: (id: string, token: string) =>
    request<void>(`/notes/${id}`, { method: "DELETE" }, token),

  searchNotes: (query: string, token: string, limit = 8) =>
    request<NoteSearchResult[]>(
      `/notes/search?q=${encodeURIComponent(query)}&limit=${limit}`,
      {},
      token,
    ),

  chat: (question: string, token: string) =>
    request<ChatResponse>("/chat/", {
      method: "POST",
      body: JSON.stringify({ question }),
    }, token),
};

export { ApiError };
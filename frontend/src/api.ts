import { getToken, logout } from "./auth";
export const deleteBaptism = (id: string) => request<void>(`/baptisms/${id}/`, { method: "DELETE" });
export const fetchAdminOverview = () => request<any>("/auth/admin-overview/");
const BASE =
  (import.meta.env.VITE_API_URL || "").replace(/\/$/, "") + "/api";

const authHeader = (): Record<string, string> => {
  const t = getToken();
  return t ? { Authorization: `Token ${t}` } : {};
};

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...authHeader(),
      ...(options?.headers ?? {}),
    },
  });

  if (res.status === 401) {
    logout();
  }

  if (!res.ok) {
    let detail = "";
    try {
      detail = JSON.stringify(await res.json());
    } catch {}
    throw new Error(`Request to ${path} failed (${res.status}) ${detail}`);
  }

  // DELETE and some PATCH responses have no body
  if (res.status === 204) return undefined as T;
  return res.json();
}

const list = async (path: string): Promise<any[]> => {
  const data: any = await request(path);
  return Array.isArray(data) ? data : data?.results ?? [];
};

const post = (path: string, body: unknown) =>
  request<any>(path, {
    method: "POST",
    body: JSON.stringify(body),
  });

export const fetchParishes = () => list("/parishes/");
export const fetchBaptisms = () => list("/baptisms/");
export const fetchCommunions = () => list("/communions/");
export const fetchConfirmations = () => list("/confirmations/");
export const fetchMatrimonies = () => list("/matrimonies/");
export const fetchDocuments = () => list("/documents/");

export const postBaptism = (b: unknown) => post("/baptisms/", b);
export const postCommunion = (b: unknown) => post("/communions/", b);
export const postConfirmation = (b: unknown) => post("/confirmations/", b);
export const postMatrimony = (b: unknown) => post("/matrimonies/", b);

export const patchBaptism = (id: string, body: unknown) =>
  request<any>(`/baptisms/${id}/`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });

export async function uploadDocument(
  file: File,
  category: string,
  baptismId?: number,
  parishId?: string
) {
  const form = new FormData();
  form.append("file", file);
  form.append("category", category);
  if (baptismId) form.append("baptism", String(baptismId));
  if (parishId) form.append("parish", parishId);

  // No Content-Type here: the browser sets it for file uploads
  const res = await fetch(`${BASE}/documents/`, {
    method: "POST",
    body: form,
    headers: authHeader(),
  });
  if (res.status === 401) logout();
  if (!res.ok) throw new Error(`Upload failed (${res.status}) ${await res.text()}`);
  return res.json();
}

export async function deleteDocument(id: string) {
  const res = await fetch(`${BASE}/documents/${id}/`, {
    method: "DELETE",
    headers: authHeader(),
  });
  if (res.status === 401) logout();
  if (!res.ok) throw new Error(`Delete failed (${res.status})`);
}
export const createParish = (name: string, location: string) =>
  post("/auth/admin-parishes/", { name, location });

export const resetParishCode = (id: number) =>
  post(`/auth/admin-parishes/${id}/reset-code/`, {});

export const renameParish = (id: number, name: string) =>
  request<any>(`/auth/admin-parishes/${id}/`, { method: "PATCH", body: JSON.stringify({ name }) });

export const deleteParish = (id: number) =>
  request<void>(`/auth/admin-parishes/${id}/`, { method: "DELETE" });


export const fetchFinanceYear = (year: number, parish?: string) =>
  list(`/finance/?year=${year}${parish ? `&parish=${parish}` : ''}`);

export const fetchFinanceQuarter = (parish: string, year: number, quarter: number) =>
  request<any>(`/finance/${parish}/${year}/${quarter}/`);

export const saveFinanceQuarter = (parish: string, year: number, quarter: number, data: unknown, action: 'save' | 'submit' | 'reopen') =>
  request<any>(`/finance/${parish}/${year}/${quarter}/`, { method: "PUT", body: JSON.stringify({ data, action }) });

export const fetchInstitutions = () => list("/institutions/");

export const saveInstitution = (id: number | null, body: unknown) =>
  request<any>(id ? `/institutions/${id}/` : "/institutions/", {
    method: id ? "PATCH" : "POST",
    body: JSON.stringify(body),
  });

export const deleteInstitution = (id: number) =>
  request<void>(`/institutions/${id}/`, { method: "DELETE" });

export const fetchSession = () => request<any>("/auth/session/");
export const submitPayment = (year: number, reference: string) => post("/auth/subscription/", { year, reference });
export const fetchAdminSubscriptions = () => request<any>("/auth/admin-subscriptions/");
export const actOnSubscription = (id: number, action: 'approve' | 'reject') =>
  post(`/auth/admin-subscriptions/${id}/${action}/`, {});
export const startPayment = (year: number) => post("/auth/payments/start/", { year });
export const verifyPayment = (body: { tx_ref?: string; transaction_id?: string; year?: number }) =>
  post("/auth/payments/verify/", body);
export const fetchAdminControl = () => request<any>("/auth/admin/control/");
export const adminStaffAction = (id: number, action: 'activate' | 'deactivate') => post(`/auth/admin/staff/${id}/${action}/`, {});
export const adminParishAction = (id: number, action: 'activate' | 'deactivate' | 'grant') => post(`/auth/admin/parishes/${id}/${action}/`, {});
export const adminDeletePending = (id: number) => request<void>(`/auth/admin/pending/${id}/`, { method: "DELETE" });
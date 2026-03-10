import { apiGet, apiPost, apiPut, apiPatch, apiDelete } from "./client";
import { Plan } from "../types";

export const getPlans = () => apiGet<Plan[]>("/plans");

export const getPlan = (id: string) => apiGet<Plan>(`/plans/${id}`);

export const createPlan = (data: Partial<Plan>) =>
  apiPost<Plan>("/plans", data);

export const updatePlan = (id: string, data: Partial<Plan>) =>
  apiPut<Plan>(`/plans/${id}`, data);

export const disablePlan = (id: string) =>
  apiPatch<Plan>(`/plans/${id}/disable`);

export const enablePlan = (id: string) =>
  apiPatch<Plan>(`/plans/${id}/enable`);

export const deletePlan = (id: string) =>
  apiDelete<{ message: string }>(`/plans/${id}`);

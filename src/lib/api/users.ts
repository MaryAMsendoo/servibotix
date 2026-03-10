import { apiGet, apiPut, apiPost, apiDelete } from "./client";
import { User } from "../types";

export const getMe = () => apiGet<User>("/users/me");

export const updateMe = (data: Partial<{
  display_name: string;
  phone: string;
  business_name: string;
  business_bio: string;
  business_location: string;
  business_category: string;
  business_hours: { always_open: boolean; open_time?: string; close_time?: string };
}>) => apiPut<User>("/users/me", data);

export const deleteMe = () => apiDelete<{ message: string }>("/users/me");

export const changePassword = (current_password: string, new_password: string) =>
  apiPost<{ message: string }>("/users/me/change-password", { current_password, new_password });

export const requestEmailChange = (new_email: string) =>
  apiPost<{ message: string }>("/users/me/change-email/request", { new_email });

export const verifyEmailChange = (new_email: string, code: string) =>
  apiPost<{ message: string }>("/users/me/change-email/verify", { new_email, code });

export const getMyPlan = () => apiGet<unknown>("/users/me/plan");

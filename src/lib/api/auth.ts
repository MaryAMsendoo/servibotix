import { apiPost } from "./client";
import { AuthTokens, LoginResponse } from "../types";

export const signupUser = (email: string, password: string) =>
  apiPost<{ message: string }>("/auth/signup", { email, password }, { skipAuth: true });

export const verifyEmail = (email: string, code: string) =>
  apiPost<{ message: string }>("/auth/verify", { email, code }, { skipAuth: true });

export const resendOtp = (email: string) =>
  apiPost<{ message: string }>("/auth/request-otp", { email }, { skipAuth: true });

export const loginUser = (email: string, password: string) =>
  apiPost<LoginResponse>("/auth/login", { email, password }, { skipAuth: true });

export const refreshToken = (refresh_token: string) =>
  apiPost<AuthTokens>("/auth/refresh", { refresh_token }, { skipAuth: true });

export const logoutUser = () =>
  apiPost<{ message: string }>("/auth/logout");

export const forgotPassword = (email: string) =>
  apiPost<{ message: string }>("/auth/forgot-password", { email }, { skipAuth: true });

export const resetPassword = (email: string, code: string, new_password: string) =>
  apiPost<{ message: string }>("/auth/reset-password", { email, code, new_password }, { skipAuth: true });

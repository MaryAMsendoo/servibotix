import { apiGet, apiPost, apiPatch, apiDelete } from "./client";
import { Product, CreateProductInput, UpdateProductInput } from "../types";

interface ProductsQueryParams {
  category?: string;
  available?: boolean;
  limit?: number;
  offset?: number;
}

interface ProductsResponse {
  products?: Product[];
  data?: Product[];
  total?: number;
}

export const getProducts = (params?: ProductsQueryParams) => {
  const q = new URLSearchParams();
  if (params?.category) q.set("category", params.category);
  if (params?.available !== undefined) q.set("available", String(params.available));
  if (params?.limit) q.set("limit", String(params.limit));
  if (params?.offset) q.set("offset", String(params.offset));
  const qs = q.toString();
  return apiGet<Product[] | ProductsResponse>(`/products${qs ? `?${qs}` : ""}`);
};

export const createProduct = (data: CreateProductInput) =>
  apiPost<Product>("/products", data);

export const getProduct = (id: string) =>
  apiGet<Product>(`/products/${id}`);

export const updateProduct = (id: string, data: UpdateProductInput) =>
  apiPatch<Product>(`/products/${id}`, data);

export const deleteProduct = (id: string) =>
  apiDelete<{ message: string }>(`/products/${id}`);

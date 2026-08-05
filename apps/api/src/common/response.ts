// 统一响应包络（规格 §7：所有响应 { data, error }）

export interface ApiResponse<T> {
  data: T | null;
  error: string | null;
}

export function ok<T>(data: T): ApiResponse<T> {
  return { data, error: null };
}

// Matches BE `common/ApiResponse` (not the `success/data/timestamp` shape in api-contract.md).
// Null fields are omitted by the BE (@JsonInclude NON_NULL), so `result` is absent for void endpoints.
export interface ApiResponse<T> {
  code: number
  message: string
  result: T
}

// Error body: from GlobalExceptionHandler and Spring Security entry points. No `result`.
export interface ApiError {
  code: number
  message: string
}

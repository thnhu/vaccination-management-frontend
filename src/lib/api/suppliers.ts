import { get, post, patch } from './client'

export interface SupplierResponse {
  id: number
  name: string
  active: boolean
}

export const getAllSuppliers = () =>
  get<SupplierResponse[]>('/suppliers')

export const getSupplier = (id: number) =>
  get<SupplierResponse>(`/suppliers/${id}`)

export const createSupplier = (data: { name: string }) =>
  post<SupplierResponse>('/suppliers', data)

export const updateSupplier = (id: number, data: { name?: string; active?: boolean }) =>
  patch<SupplierResponse>(`/suppliers/${id}`, data)

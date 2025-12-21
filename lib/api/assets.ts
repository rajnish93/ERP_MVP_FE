import apiClient from "./client";

export interface Asset {
  id: string;
  company_id: string;
  name: string;
  asset_type: "laptop" | "monitor" | "mouse" | "keyboard" | "phone" | "tablet" | "other";
  serial_number: string;
  status: "available" | "assigned" | "maintenance" | "retired";
  condition: "excellent" | "good" | "fair" | "poor";
  assigned_to?: string;
  issue_date?: string;
  employee_name?: string;
  employee_code?: string;
  created_at: string;
  updated_at: string;
}

export interface AssetCreate {
  name: string;
  asset_type: "laptop" | "monitor" | "mouse" | "keyboard" | "phone" | "tablet" | "other";
  serial_number: string;
  condition?: "excellent" | "good" | "fair" | "poor";
  status?: "available" | "assigned" | "maintenance" | "retired";
}

export interface AssetUpdate {
  name?: string;
  asset_type?: "laptop" | "monitor" | "mouse" | "keyboard" | "phone" | "tablet" | "other";
  serial_number?: string;
  status?: "available" | "assigned" | "maintenance" | "retired";
  condition?: "excellent" | "good" | "fair" | "poor";
}

export interface AssetDetailResponse extends Asset {
  employee?: {
    id: string;
    name: string;
    department: string;
    role: string;
    employee_id?: string;
  };
}

export interface AssetListResponse {
  assets: Asset[];
  total: number;
}

export const assetsApi = {
  async getAll(params?: {
    status?: "available" | "assigned" | "maintenance" | "retired";
    asset_type?: string;
    assigned?: boolean;
    search?: string;
  }, signal?: AbortSignal): Promise<AssetListResponse> {
    const response = await apiClient.get<AssetListResponse>("/assets", { params, signal });
    return response.data;
  },

  async getById(id: string): Promise<AssetDetailResponse> {
    const response = await apiClient.get<AssetDetailResponse>(`/assets/${id}`);
    return response.data;
  },

  async create(data: AssetCreate): Promise<Asset> {
    const response = await apiClient.post<Asset>("/assets", data);
    return response.data;
  },

  async update(id: string, data: AssetUpdate): Promise<Asset> {
    const response = await apiClient.patch<Asset>(`/assets/${id}`, data);
    return response.data;
  },

  async assign(id: string, employee_id: string): Promise<Asset> {
    const response = await apiClient.post<Asset>(`/assets/${id}/assign`, { employee_id });
    return response.data;
  },

  async unassign(id: string): Promise<Asset> {
    const response = await apiClient.post<Asset>(`/assets/${id}/unassign`);
    return response.data;
  },

  async delete(id: string): Promise<void> {
    await apiClient.delete(`/assets/${id}`);
  },
};


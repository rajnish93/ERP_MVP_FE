import apiClient from "./client";

export interface Employee {
  id: string;
  company_id: string;
  user_id?: string;
  name: string;
  department: string;
  role: string;
  joining_date: string;
  employee_id?: string;
  phone?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface EmployeeCreate {
  user_id?: string;
  name: string;
  department: string;
  role: string;
  joining_date: string;
  employee_id?: string;
  phone?: string;
}

export interface EmployeeUpdate {
  name?: string;
  department?: string;
  role?: string;
  joining_date?: string;
  employee_id?: string;
  phone?: string;
  user_id?: string;
  is_active?: boolean;
}

export interface EmployeeListResponse {
  employees: Employee[];
  total: number;
}

export const employeesApi = {
  async getAll(params?: {
    department?: string;
    role?: string;
    is_active?: boolean;
    search?: string;
  }, signal?: AbortSignal): Promise<EmployeeListResponse> {
    const response = await apiClient.get<EmployeeListResponse>("/employees", { params, signal });
    return response.data;
  },

  async getById(id: string): Promise<Employee> {
    const response = await apiClient.get<Employee>(`/employees/${id}`);
    return response.data;
  },

  async create(data: EmployeeCreate): Promise<Employee> {
    const response = await apiClient.post<Employee>("/employees", data);
    return response.data;
  },

  async update(id: string, data: EmployeeUpdate): Promise<Employee> {
    const response = await apiClient.put<Employee>(`/employees/${id}`, data);
    return response.data;
  },

  async delete(id: string): Promise<{ message: string; employee_id: string }> {
    const response = await apiClient.delete(`/employees/${id}`);
    return response.data;
  },
};


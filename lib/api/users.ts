import apiClient from "./client";
import { User } from "./auth";

export interface UserCreate {
  email: string;
  password: string;
  full_name: string;
  role: "hr" | "employee";
  employee_id?: string;
  department?: string;
  job_role?: string;
  joining_date?: string;
}

export interface UserResponse extends User { }

export interface UserListResponse {
  users: User[];
}

export const usersApi = {
  async getAll(signal?: AbortSignal): Promise<User[]> {
    const response = await apiClient.get<User[]>("/users", { signal });
    return response.data;
  },

  async getCurrentUser(): Promise<User> {
    const response = await apiClient.get<User>("/users/me");
    return response.data;
  },

  async create(data: UserCreate): Promise<UserResponse> {
    const response = await apiClient.post<UserResponse>("/users/create", data);
    return response.data;
  },

  async deactivate(id: string): Promise<UserResponse> {
    const response = await apiClient.put<UserResponse>(`/users/${id}/deactivate`);
    return response.data;
  },
};


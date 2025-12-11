import apiClient from "./client";

export interface Company {
  id: string;
  name: string;
  slug: string;
  email: string;
  plan_type: "free" | "pro" | "enterprise";
  is_active: boolean;
  created_at: string;
}

export interface CompanyCreate {
  name: string;
  email: string;
  plan_type?: "free" | "pro" | "enterprise";
  admin_name: string;
  admin_email: string;
  admin_password: string;
}

export interface CompanySignupResponse {
  company: Company;
  admin_user: {
    id: string;
    company_id: string;
    email: string;
    full_name: string;
    role: string;
    is_active: boolean;
    created_at: string;
  };
  message: string;
}

export const companiesApi = {
  async signup(data: CompanyCreate): Promise<CompanySignupResponse> {
    const response = await apiClient.post<CompanySignupResponse>("/companies/signup", data);
    return response.data;
  },
};


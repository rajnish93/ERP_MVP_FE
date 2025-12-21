import apiClient from "./client";

export interface UploadResponse {
    url: string;
    filename: string;
    content_type: string;
    original_filename: string;
    size: number;
}

export const uploadsApi = {
    async uploadFile(file: File): Promise<UploadResponse> {
        const formData = new FormData();
        formData.append("file", file);

        const response = await apiClient.post<UploadResponse>("/uploads/", formData, {
            headers: {
                "Content-Type": "multipart/form-data",
            },
        });
        return response.data;
    },
};

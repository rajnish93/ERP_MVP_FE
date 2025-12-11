/**
 * Utility functions
 */

export function formatCurrency(amount: string | number): string {
  const numAmount = typeof amount === "string" ? parseFloat(amount) : amount;
  return "Rs " + new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numAmount);
}

export function formatDate(date: string | Date): string {
  const dateObj = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(dateObj);
}

export function formatDateTime(date: string | Date): string {
  const dateObj = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(dateObj);
}

/**
 * Format API error response to a user-friendly string
 * Handles FastAPI validation errors and other error formats
 */
export function formatApiError(error: any): string {
  const errorDetail = error?.response?.data?.detail;
  
  if (!errorDetail) {
    return error?.message || "An unexpected error occurred";
  }

  // FastAPI validation errors are arrays
  if (Array.isArray(errorDetail)) {
    return errorDetail
      .map((err: any) => {
        if (typeof err === "string") return err;
        if (err.message) return err.message;
        if (err.msg) return err.msg;
        // Format field-specific errors
        if (err.field && err.message) {
          return `${err.field}: ${err.message}`;
        }
        return JSON.stringify(err);
      })
      .join(". ");
  }

  // Single error message (string)
  if (typeof errorDetail === "string") {
    return errorDetail;
  }

  // Error object with message
  if (errorDetail.message) {
    return errorDetail.message;
  }

  // Fallback: stringify the error
  return JSON.stringify(errorDetail);
}


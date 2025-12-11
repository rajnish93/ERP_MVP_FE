/**
 * Shared TypeScript types
 */

export type UserRole = "admin" | "hr" | "employee";

export type ExpenseStatus = "pending" | "approved" | "rejected" | "reimbursed";

export type AssetStatus = "available" | "assigned" | "maintenance" | "retired";

export type AssetCondition = "excellent" | "good" | "fair" | "poor";

export type AssetType =
  | "laptop"
  | "monitor"
  | "mouse"
  | "keyboard"
  | "phone"
  | "tablet"
  | "other";

export type PlanType = "free" | "pro" | "enterprise";


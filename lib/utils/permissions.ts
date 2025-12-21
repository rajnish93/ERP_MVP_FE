/**
 * Permission utilities for role-based access control
 */

import { UserRole } from "@/lib/types";

export interface User {
  role: UserRole;
  id: string;
  company_id: string;
}

/**
 * Check if user has admin role
 */
export function isAdmin(user: User | null | undefined): boolean {
  return user?.role === "admin";
}

/**
 * Check if user has HR role
 */
export function isHR(user: User | null | undefined): boolean {
  return user?.role === "hr";
}

/**
 * Check if user has employee role
 */
export function isEmployee(user: User | null | undefined): boolean {
  return user?.role === "employee";
}

/**
 * Check if user is Admin or HR
 */
export function isAdminOrHR(user: User | null | undefined): boolean {
  return isAdmin(user) || isHR(user);
}

/**
 * Check if user can create users
 */
export function canCreateUsers(user: User | null | undefined): boolean {
  return isAdmin(user);
}

/**
 * Check if user can deactivate users
 */
export function canDeactivateUsers(user: User | null | undefined): boolean {
  return isAdmin(user);
}

/**
 * Check if user can create employees
 */
export function canCreateEmployees(user: User | null | undefined): boolean {
  return isAdminOrHR(user);
}

/**
 * Check if user can update employees
 */
export function canUpdateEmployees(user: User | null | undefined): boolean {
  return isAdminOrHR(user);
}

/**
 * Check if user can delete employees
 */
export function canDeleteEmployees(user: User | null | undefined): boolean {
  return isAdmin(user);
}

/**
 * Check if user can approve expenses
 */
export function canApproveExpenses(user: User | null | undefined): boolean {
  return isAdminOrHR(user);
}

/**
 * Check if user can submit expenses for others
 */
export function canSubmitExpensesForOthers(user: User | null | undefined): boolean {
  return isAdminOrHR(user);
}

/**
 * Check if user can create assets
 */
export function canCreateAssets(user: User | null | undefined): boolean {
  return isAdminOrHR(user);
}

/**
 * Check if user can update assets
 */
export function canUpdateAssets(user: User | null | undefined): boolean {
  return isAdminOrHR(user);
}

/**
 * Check if user can delete assets
 */
export function canDeleteAssets(user: User | null | undefined): boolean {
  return isAdmin(user);
}

/**
 * Check if user can assign assets
 */
export function canAssignAssets(user: User | null | undefined): boolean {
  return isAdminOrHR(user);
}

/**
 * Check if user can view all expenses (not just own)
 */
export function canViewAllExpenses(user: User | null | undefined): boolean {
  return isAdminOrHR(user);
}

/**
 * Check if user can view all assets (not just assigned)
 */
export function canViewAllAssets(user: User | null | undefined): boolean {
  return isAdminOrHR(user);
}


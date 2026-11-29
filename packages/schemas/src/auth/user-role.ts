import { z } from "zod";

export const adminRole = "admin";
export const userRole = "user";
export const userRoles = [adminRole, userRole] as const;

export const UserRole = z.enum(userRoles);
export type UserRole = z.infer<typeof UserRole>;

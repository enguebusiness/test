"use client";

import { useInactivityTimeout } from "@/hooks/useInactivityTimeout";
import type { UserRole } from "@/types/database";

interface InactivityGuardProps {
  role: UserRole;
  children: React.ReactNode;
}

export function InactivityGuard({ role, children }: InactivityGuardProps) {
  useInactivityTimeout(role);
  return <>{children}</>;
}

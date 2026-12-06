import type { AuthStatus } from ".";

export interface LogSecurity {
  auth_status?: AuthStatus;
  suspicious?: boolean;
  tags?: string[];
}

import type { UserRole } from './user.schema.js';

export interface UserView {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

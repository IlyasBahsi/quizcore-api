import type { InvitationStatus } from './invitation.schema.js';

export interface InvitationView {
  id: string;
  classId: string;
  learnerId: string;
  status: InvitationStatus;
}

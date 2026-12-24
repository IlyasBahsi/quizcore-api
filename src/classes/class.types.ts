export interface CreateClassInput {
  title: string;
  description?: string;
}

export interface UpdateClassInput {
  title?: string;
  description?: string;
}

export interface ClassView {
  id: string;
  title: string;
  description: string;
  trainerId: string;
  learnerIds: string[];
}

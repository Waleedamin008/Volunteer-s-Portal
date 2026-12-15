export type UserRole = 'admin' | 'team_leader' | 'internee';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  phone?: string;
  created_at: string;
}

export type TeamStatus = 'active' | 'inactive';

export interface Team {
  id: string;
  name: string;
  description: string;
  slug: string;
  status: TeamStatus;
  logo_url?: string;
  created_at: string;
  updated_at: string;
  leader_id?: string;
  leader_name?: string;
  leader_email?: string;
}

export interface TeamMembership {
  id: string;
  team_id: string;
  user_id: string;
  created_at: string;
}

export type FormFieldType =
  | 'short_text'
  | 'long_text'
  | 'email'
  | 'phone'
  | 'number'
  | 'dropdown'
  | 'radio'
  | 'checkbox'
  | 'multiple_choice'
  | 'date'
  | 'file_upload';

export interface FormField {
  id: string;
  label: string;
  section?: string;
  description?: string;
  placeholder?: string;
  type: FormFieldType;
  required: boolean;
  order: number;
  defaultValue?: string | string[] | boolean;
  options?: string[];
  validation?: {
    min?: number;
    max?: number;
    pattern?: string;
    allowedTypes?: string[];
    maxFileSizeMb?: number;
  };
}

export type FormStatus = 'draft' | 'published' | 'unpublished';

export interface FormConfig {
  id: string;
  team_id: string;
  title: string;
  description: string;
  welcome_message?: string;
  submit_button_text?: string;
  success_message?: string;
  slug: string;
  status: FormStatus;
  published_version: number;
  fields: FormField[];
  created_at: string;
  updated_at: string;
}

export interface FormVersion {
  id: string;
  form_config_id: string;
  version_number: number;
  schema_json: FormField[];
  published_at: string;
  created_by?: string;
}

export type ApplicationStatus =
  | 'new'
  | 'under_review'
  | 'contacted'
  | 'approved'
  | 'rejected'
  | 'on_hold';

export interface Application {
  id: string;
  reference_number: string;
  team_id: string | null;
  team_name?: string;
  form_version_id?: string;
  full_name: string;
  phone: string;
  email: string;
  status: ApplicationStatus;
  submitted_at: string;
  created_at: string;
  answers?: Record<string, any>;
  notes_count?: number;
}

export interface ApplicationAnswer {
  id: string;
  application_id: string;
  field_key: string;
  field_label: string;
  field_type: FormFieldType;
  answer_json: any;
  created_at: string;
}

export interface ApplicationNote {
  id: string;
  application_id: string;
  user_id: string;
  author_name: string;
  note: string;
  created_at: string;
}

export interface ApplicationStatusHistory {
  id: string;
  application_id: string;
  old_status: ApplicationStatus;
  new_status: ApplicationStatus;
  changed_by_name: string;
  changed_at: string;
}

export interface ActivityLog {
  id: string;
  team_id?: string | null;
  team_name?: string;
  user_id?: string;
  user_name?: string;
  action: string;
  entity_type: string;
  entity_id?: string;
  metadata?: Record<string, any>;
  created_at: string;
}

// ====================================================================
// Volunteer Internship Program Types
// ====================================================================

export type InternshipBatchStatus = 'upcoming' | 'active' | 'completed' | 'archived';
export type LeaderboardVisibility = 'full_names' | 'initials' | 'top_10';

export interface InternshipBatch {
  id: string;
  name: string;
  slug: string;
  short_code?: string;
  short_url?: string;
  description: string;
  start_date: string;
  end_date: string;
  application_deadline?: string;
  status: InternshipBatchStatus;
  max_seats?: number;
  mentor_id?: string;
  mentor_name?: string;
  leaderboard_visibility: LeaderboardVisibility;
  min_certificate_progress: number;
  toppers_locked: boolean;
  form_title?: string;
  form_description?: string;
  form_fields?: FormField[];
  form_customized?: boolean;
  created_at: string;
  updated_at: string;
}

export type InternshipApplicationStatus =
  | 'new'
  | 'shortlisted'
  | 'interview_scheduled'
  | 'approved'
  | 'rejected'
  | 'waitlisted';

export interface InternshipApplication {
  id: string;
  reference_number: string;
  batch_id: string;
  batch_name?: string;
  full_name: string;
  email: string;
  phone: string;
  university?: string;
  city?: string;
  preferred_track: string;
  status: InternshipApplicationStatus;
  answers: Record<string, any>;
  reviewer_notes?: string;
  approved_internee_id?: string;
  submitted_at: string;
  created_at: string;
}

export type InterneeStatus = 'active' | 'completed' | 'dropped';

export interface InterneeProfile {
  id: string;
  user_id: string;
  batch_id: string;
  application_id?: string;
  full_name: string;
  email: string;
  phone?: string;
  track: string;
  university?: string;
  city?: string;
  status: InterneeStatus;
  certificate_unlocked?: boolean;
  certificate_code?: string;
  joined_at: string;
  created_at: string;
}

export type TaskCategory =
  | 'fieldwork'
  | 'fundraising'
  | 'media'
  | 'research'
  | 'attendance'
  | 'general';

export type TaskPriority = 'normal' | 'high' | 'urgent';

export interface InternshipTask {
  id: string;
  batch_id: string;
  title: string;
  description: string;
  category: TaskCategory;
  max_points: number;
  due_date: string;
  priority: TaskPriority;
  requires_submission: boolean;
  is_bonus: boolean;
  target_type: 'all' | 'track' | 'selected';
  target_track?: string;
  assigned_internee_ids?: string[];
  resource_url?: string;
  created_by_name: string;
  created_at: string;
}

export type TaskSubmissionStatus =
  | 'pending'
  | 'submitted'
  | 'revision_requested'
  | 'graded';

export interface TaskSubmission {
  id: string;
  task_id: string;
  batch_id: string;
  internee_id: string;
  status: TaskSubmissionStatus;
  submission_notes?: string;
  proof_url?: string;
  submitted_at?: string;
  points_awarded: number;
  feedback?: string;
  graded_by_name?: string;
  graded_at?: string;
  updated_at: string;
}

export interface BatchAnnouncement {
  id: string;
  batch_id: string;
  title: string;
  message: string;
  resource_link?: string;
  pinned: boolean;
  author_name: string;
  created_at: string;
}

export interface CategoryScoreSummary {
  earned: number;
  possible: number;
  completed: number;
  total: number;
}

export interface InterneeProgressSummary {
  internee: InterneeProfile;
  rank: number;
  corePointsEarned: number;
  corePointsPossible: number;
  bonusPointsEarned: number;
  totalScore: number;
  progressPercent: number;
  tasksAssigned: number;
  tasksCompleted: number;
  tasksSubmittedPending: number;
  revisionRequestedCount: number;
  onTimeCount: number;
  onTimeRate: number;
  qualityAverage: number;
  categoryScores: Record<TaskCategory, CategoryScoreSummary>;
  badges: string[];
  latestCompletionAt?: string;
}

export interface CategoryTopperAward {
  category: TaskCategory | 'punctuality';
  awardTitle: string;
  winner: InterneeProgressSummary;
  scoreLabel: string;
}



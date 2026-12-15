import { FormField, ApplicationStatus, InternshipApplicationStatus, TaskCategory } from '../types';

export const GENERAL_VOLUNTEER_FORM_PATH = '/join';
export const INTERNSHIP_JOIN_BASE_PATH = '/internship/join';
export const UNASSIGNED_TEAM_LABEL = 'Unassigned';

export const INTERNSHIP_TRACKS = [
  'Field Operations',
  'Fundraising & Donor Relations',
  'Media & Graphic Design',
  'Content Writing & PR',
  'Research & Administration',
];

export const TASK_CATEGORY_META: Record<
  TaskCategory,
  {
    label: string;
    awardTitle: string;
    bg: string;
    text: string;
    border: string;
  }
> = {
  fieldwork: {
    label: 'Fieldwork & Operations',
    awardTitle: 'Fieldwork Champion',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
  },
  fundraising: {
    label: 'Fundraising & Outreach',
    awardTitle: 'Fundraising Star',
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-200',
  },
  media: {
    label: 'Media & Content',
    awardTitle: 'Creative & Media Star',
    bg: 'bg-purple-50',
    text: 'text-purple-700',
    border: 'border-purple-200',
  },
  research: {
    label: 'Research & Reporting',
    awardTitle: 'Research & Strategy Topper',
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    border: 'border-blue-200',
  },
  attendance: {
    label: 'Workshops & Attendance',
    awardTitle: 'Workshop & Learning Star',
    bg: 'bg-indigo-50',
    text: 'text-indigo-700',
    border: 'border-indigo-200',
  },
  general: {
    label: 'Core Program Tasks',
    awardTitle: 'All-Rounder Excellence',
    bg: 'bg-slate-50',
    text: 'text-slate-700',
    border: 'border-slate-200',
  },
};

export const INTERNSHIP_APP_STATUS_META: Record<
  InternshipApplicationStatus,
  { label: string; bg: string; text: string; border: string }
> = {
  new: {
    label: 'New Applicant',
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    border: 'border-blue-200',
  },
  shortlisted: {
    label: 'Shortlisted',
    bg: 'bg-indigo-50',
    text: 'text-indigo-700',
    border: 'border-indigo-200',
  },
  interview_scheduled: {
    label: 'Interview Scheduled',
    bg: 'bg-purple-50',
    text: 'text-purple-700',
    border: 'border-purple-200',
  },
  approved: {
    label: 'Inducted (Approved)',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
  },
  waitlisted: {
    label: 'Waitlisted',
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    border: 'border-amber-200',
  },
  rejected: {
    label: 'Declined',
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    border: 'border-rose-200',
  },
};

export const DEFAULT_INTERNSHIP_FORM_FIELDS: FormField[] = [
  {
    id: 'f_full_name',
    label: 'Full Name',
    description: 'Enter your official name as it should appear on your Internship Certificate',
    placeholder: 'e.g. Ayesha Siddiqui',
    type: 'short_text',
    required: true,
    order: 1,
  },
  {
    id: 'f_email',
    label: 'Email Address',
    description: 'Used to generate your Internee Dashboard login credentials upon selection',
    placeholder: 'you@example.com',
    type: 'email',
    required: true,
    order: 2,
  },
  {
    id: 'f_phone',
    label: 'Phone / WhatsApp Number',
    description: 'Primary WhatsApp contact for batch updates and interview calls',
    placeholder: '+92 300 1234567',
    type: 'phone',
    required: true,
    order: 3,
  },
  {
    id: 'f_city',
    label: 'City of Residence',
    placeholder: 'e.g. Lahore, Islamabad, Karachi, Rahim Yar Khan',
    type: 'short_text',
    required: true,
    order: 4,
  },
  {
    id: 'f_university',
    label: 'University / Institution & Degree',
    placeholder: 'e.g. NUST — BS Computer Science (6th Semester)',
    type: 'short_text',
    required: true,
    order: 5,
  },
  {
    id: 'f_track',
    label: 'Preferred Internship Track',
    type: 'dropdown',
    required: true,
    order: 6,
    options: INTERNSHIP_TRACKS,
  },
  {
    id: 'f_weekly_hours',
    label: 'Weekly Hours Commitment',
    type: 'dropdown',
    required: true,
    order: 7,
    options: [
      '6 to 10 hours / week',
      '10 to 15 hours / week',
      '15 to 20 hours / week',
      '20+ hours / week (Full Commitment)',
    ],
  },
  {
    id: 'f_skills',
    label: 'Key Skills & Tools',
    placeholder: 'e.g. Canva, Excel, Public Speaking, Fundraising, Report Writing, Video Editing',
    type: 'long_text',
    required: true,
    order: 8,
  },
  {
    id: 'f_portfolio',
    label: 'LinkedIn / Portfolio / Work Samples Link (Optional)',
    placeholder: 'https://linkedin.com/in/... or Google Drive link',
    type: 'short_text',
    required: false,
    order: 9,
  },
  {
    id: 'f_motivation',
    label: 'Why do you want to join this Volunteer Internship Batch?',
    description: 'Share what you hope to learn and contribute at MAQAM-E-JOUD Foundation',
    placeholder: 'Write a short statement of purpose...',
    type: 'long_text',
    required: true,
    order: 10,
  },
];

export const INTERNSHIP_MIGRATION_SQL = `CREATE TABLE IF NOT EXISTS public.internship_batches (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT,
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'active',
    max_seats INTEGER,
    mentor_id TEXT,
    mentor_name TEXT,
    leaderboard_visibility TEXT NOT NULL DEFAULT 'full_names',
    min_certificate_progress INTEGER NOT NULL DEFAULT 70,
    toppers_locked BOOLEAN NOT NULL DEFAULT false,
    form_title TEXT,
    form_description TEXT,
    form_fields JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);
CREATE TABLE IF NOT EXISTS public.internship_applications (
    id TEXT PRIMARY KEY,
    reference_number TEXT NOT NULL UNIQUE,
    batch_id TEXT NOT NULL,
    batch_name TEXT,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    university TEXT,
    city TEXT,
    preferred_track TEXT NOT NULL DEFAULT 'General Operations',
    status TEXT NOT NULL DEFAULT 'new',
    answers JSONB NOT NULL DEFAULT '{}'::jsonb,
    reviewer_notes TEXT,
    approved_internee_id TEXT,
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);
CREATE TABLE IF NOT EXISTS public.internees (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    batch_id TEXT NOT NULL,
    application_id TEXT,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    track TEXT NOT NULL DEFAULT 'General Operations',
    university TEXT,
    city TEXT,
    status TEXT NOT NULL DEFAULT 'active',
    certificate_unlocked BOOLEAN NOT NULL DEFAULT false,
    certificate_code TEXT,
    joined_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);
CREATE TABLE IF NOT EXISTS public.internship_tasks (
    id TEXT PRIMARY KEY,
    batch_id TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    category TEXT NOT NULL DEFAULT 'general',
    max_points INTEGER NOT NULL DEFAULT 100,
    due_date TEXT NOT NULL,
    priority TEXT NOT NULL DEFAULT 'normal',
    requires_submission BOOLEAN NOT NULL DEFAULT true,
    is_bonus BOOLEAN NOT NULL DEFAULT false,
    target_type TEXT NOT NULL DEFAULT 'all',
    target_track TEXT,
    assigned_internee_ids JSONB DEFAULT '[]'::jsonb,
    resource_url TEXT,
    created_by_name TEXT NOT NULL DEFAULT 'Foundation Administrator',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);
CREATE TABLE IF NOT EXISTS public.task_submissions (
    id TEXT PRIMARY KEY,
    task_id TEXT NOT NULL,
    batch_id TEXT NOT NULL,
    internee_id TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    submission_notes TEXT,
    proof_url TEXT,
    submitted_at TIMESTAMPTZ,
    points_awarded INTEGER NOT NULL DEFAULT 0,
    feedback TEXT,
    graded_by_name TEXT,
    graded_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);
CREATE TABLE IF NOT EXISTS public.batch_announcements (
    id TEXT PRIMARY KEY,
    batch_id TEXT NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    resource_link TEXT,
    pinned BOOLEAN NOT NULL DEFAULT false,
    author_name TEXT NOT NULL DEFAULT 'Foundation Administrator',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);
ALTER TABLE public.internship_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.internship_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.internees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.internship_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.batch_announcements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all for internship_batches" ON public.internship_batches FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for internship_applications" ON public.internship_applications FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for internees" ON public.internees FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for internship_tasks" ON public.internship_tasks FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for task_submissions" ON public.task_submissions FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for batch_announcements" ON public.batch_announcements FOR ALL USING (true) WITH CHECK (true);`;

export const DEFAULT_FORM_FIELDS: FormField[] = [
  {
    id: 'f_full_name',
    label: 'Full Name',
    description: 'Enter your legal or official name',
    placeholder: 'e.g. Muhammad Ali Khan',
    type: 'short_text',
    required: true,
    order: 1,
  },
  {
    id: 'f_father_name',
    label: "Father's Name",
    placeholder: 'Enter father or guardian name',
    type: 'short_text',
    required: true,
    order: 2,
  },
  {
    id: 'f_gender',
    label: 'Gender',
    type: 'radio',
    required: true,
    order: 3,
    options: ['Male', 'Female', 'Prefer not to say'],
    defaultValue: 'Male',
  },
  {
    id: 'f_phone',
    label: 'Phone Number',
    description: 'Primary contact number for calls & SMS',
    placeholder: '+92 300 1234567',
    type: 'phone',
    required: true,
    order: 4,
  },
  {
    id: 'f_whatsapp',
    label: 'WhatsApp Number',
    description: 'For volunteer team communication & updates',
    placeholder: '+92 300 1234567',
    type: 'phone',
    required: true,
    order: 5,
  },
  {
    id: 'f_email',
    label: 'Email Address',
    description: 'We will send confirmation and official communications here',
    placeholder: 'your.name@example.com',
    type: 'email',
    required: true,
    order: 6,
  },
  {
    id: 'f_city',
    label: 'City of Residence',
    placeholder: 'e.g. Lahore, Karachi, Islamabad, Rawalpindi',
    type: 'short_text',
    required: true,
    order: 7,
  },
  {
    id: 'f_education',
    label: 'Educational Qualification',
    type: 'dropdown',
    required: true,
    order: 8,
    options: [
      'Matriculation / O-Levels',
      'Intermediate / A-Levels / DAE',
      'Undergraduate / Bachelor’s Degree',
      'Graduate / Master’s Degree',
      'Postgraduate / MPhil / PhD',
      'Dars-e-Nizami / Islamic Studies Degree',
      'Other',
    ],
  },
  {
    id: 'f_institution',
    label: 'Institution / Current Occupation',
    placeholder: 'e.g. University of the Punjab / Software Engineer / Business',
    type: 'short_text',
    required: true,
    order: 9,
  },
  {
    id: 'f_skills',
    label: 'Skills and Expertise',
    description: 'Select or mention skills you bring to the foundation',
    placeholder: 'e.g. Graphic Design, Public Speaking, Content Writing, Event Coordination, First Aid',
    type: 'long_text',
    required: true,
    order: 10,
  },
  {
    id: 'f_interests',
    label: 'Areas of Interest',
    type: 'multiple_choice',
    required: true,
    order: 11,
    options: [
      'Field Work & Ration Distribution',
      'Donation Drives & Fundraising',
      'Graphic Design & Video Editing',
      'Social Media Management & PR',
      'Logistics & Event Management',
      'Teaching & Mentorship',
      'Medical & Healthcare Camps',
      'Administration & Data Entry',
    ],
  },
  {
    id: 'f_volunteer_experience',
    label: 'Previous Volunteer Experience',
    placeholder: 'Briefly mention any NGOs, foundations, or community initiatives you served with (or state None)',
    type: 'long_text',
    required: false,
    order: 12,
  },
  {
    id: 'f_available_days',
    label: 'Available Days',
    type: 'multiple_choice',
    required: true,
    order: 13,
    options: ['Weekdays (Mon-Thu)', 'Fridays', 'Weekends (Sat-Sun)', 'Any Day as Needed', 'Flexible / Project-Based'],
  },
  {
    id: 'f_available_time',
    label: 'Available Time per Week',
    type: 'dropdown',
    required: true,
    order: 14,
    options: [
      '2 to 4 hours per week',
      '5 to 8 hours per week',
      '9 to 15 hours per week',
      '15+ hours per week (Dedicated)',
      'Event-based on-call availability',
    ],
  },
  {
    id: 'f_motivation',
    label: 'Why do you want to join MAQAM-E-JOUD Foundation?',
    description: 'Share your personal vision, motivation, or connection to our mission',
    placeholder: 'Write a few sentences reflecting your intention and willingness to serve humanity...',
    type: 'long_text',
    required: true,
    order: 15,
  },
  {
    id: 'f_additional_info',
    label: 'Additional Information / Questions',
    placeholder: 'Any special accommodations, additional remarks, or queries for our team',
    type: 'long_text',
    required: false,
    order: 16,
  },
];

export const GENERAL_VOLUNTEER_FORM = {
  title: 'General Volunteer Application',
  description: 'Apply to volunteer with MAQAM-E-JOUD Foundation. Tell us about your skills, interests, and availability.',
  fields: DEFAULT_FORM_FIELDS,
};

export const STATUS_META: Record<
  ApplicationStatus,
  { label: string; bg: string; text: string; border: string; desc: string }
> = {
  new: {
    label: 'New',
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    border: 'border-blue-200',
    desc: 'Application recently received, awaiting initial review',
  },
  under_review: {
    label: 'Under Review',
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    border: 'border-amber-200',
    desc: 'Profile currently being evaluated by team leader',
  },
  contacted: {
    label: 'Contacted',
    bg: 'bg-purple-50',
    text: 'text-purple-700',
    border: 'border-purple-200',
    desc: 'Applicant has been reached via Call/WhatsApp/Email',
  },
  approved: {
    label: 'Approved',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    desc: 'Volunteer selected and inducted into team',
  },
  rejected: {
    label: 'Rejected',
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    border: 'border-rose-200',
    desc: 'Application declined after review',
  },
  on_hold: {
    label: 'On Hold',
    bg: 'bg-slate-50',
    text: 'text-slate-700',
    border: 'border-slate-200',
    desc: 'Pending applicant response or future campaign allocation',
  },
};


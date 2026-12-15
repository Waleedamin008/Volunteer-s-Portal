import {
  InternshipBatch,
  InternshipApplication,
  InternshipApplicationStatus,
  InterneeProfile,
  InternshipTask,
  TaskSubmission,
  TaskSubmissionStatus,
  BatchAnnouncement,
  TaskCategory,
  InterneeProgressSummary,
  CategoryScoreSummary,
  CategoryTopperAward,
  UserProfile,
} from '../types';
import {
  DEFAULT_INTERNSHIP_FORM_FIELDS,
  TASK_CATEGORY_META,
} from './constants';
import { StorageService } from './storage';
import { CloudSyncService } from './cloudSync';
import { generateUUID } from './uuid';

export const INTERNSHIP_STORAGE_KEYS = {
  BATCHES: 'mj_internship_batches_v1',
  APPLICATIONS: 'mj_internship_apps_v1',
  INTERNEES: 'mj_internees_v1',
  TASKS: 'mj_internship_tasks_v1',
  SUBMISSIONS: 'mj_task_submissions_v1',
  ANNOUNCEMENTS: 'mj_batch_announcements_v1',
};

const ALL_CATEGORIES: TaskCategory[] = [
  'fieldwork',
  'fundraising',
  'media',
  'research',
  'attendance',
  'general',
];

function getStored<T>(key: string, fallback: T): T {
  try {
    const val = localStorage.getItem(key);
    if (!val) {
      return fallback;
    }
    return JSON.parse(val) as T;
  } catch (e) {
    console.error('Internship storage read error', key, e);
    return fallback;
  }
}

function setStored<T>(key: string, data: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.error('Internship storage write error', key, e);
  }
}

function emitSyncUpdate() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('mj_data_synced', { detail: { source: 'local' } }));
  }
}

export const InternshipService = {
  // ====================================================================
  // Batches
  // ====================================================================
  getBatches(): InternshipBatch[] {
    const list = getStored<InternshipBatch[]>(INTERNSHIP_STORAGE_KEYS.BATCHES, []);
    return [...list].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  },

  getBatchById(id: string): InternshipBatch | undefined {
    return this.getBatches().find((b) => b.id === id);
  },

  getBatchBySlug(slug: string): InternshipBatch | undefined {
    if (!slug) return undefined;
    const norm = slug.toLowerCase().trim();
    return this.getBatches().find(
      (b) =>
        b.slug.toLowerCase() === norm ||
        (b.short_code && b.short_code.toLowerCase() === norm)
    );
  },

  isBatchOpenForApplications(batch: InternshipBatch): boolean {
    if (batch.status === 'completed' || batch.status === 'archived') {
      return false;
    }
    if (batch.application_deadline) {
      const deadlineMs = new Date(batch.application_deadline).getTime();
      if (!Number.isNaN(deadlineMs) && Date.now() >= deadlineMs) {
        return false;
      }
    }
    return true;
  },

  async shortenBatchUrl(batchId: string): Promise<string> {
    const batch = this.getBatchById(batchId);
    if (!batch) throw new Error('Batch not found.');

    const fullUrl = `${window.location.origin}/internship/join/${batch.slug}`;
    const shortCode =
      batch.short_code ||
      `${batch.slug.replace(/[^a-z0-9]/gi, '').slice(0, 3).toLowerCase() || 'mj'}${Math.random()
        .toString(36)
        .slice(2, 5)}`;

    // Try public TinyURL shortener first; seamlessly fall back to built-in /i/:shortCode
    let resolvedShortUrl = `${window.location.origin}/i/${shortCode}`;
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4000);
      const res = await fetch(
        `https://tinyurl.com/api-create.php?url=${encodeURIComponent(fullUrl)}`,
        { signal: controller.signal }
      );
      clearTimeout(timeout);
      if (res.ok) {
        const text = (await res.text()).trim();
        if (text.startsWith('http://') || text.startsWith('https://')) {
          resolvedShortUrl = text;
        }
      }
    } catch {
      // Fallback to built-in short route /i/:shortCode
    }

    await this.updateBatch(batch.id, {
      short_code: shortCode,
      short_url: resolvedShortUrl,
    });

    return resolvedShortUrl;
  },

  async createBatch(data: {
    name: string;
    slug: string;
    description: string;
    start_date: string;
    end_date: string;
    application_deadline?: string;
    status?: InternshipBatch['status'];
    max_seats?: number;
    mentor_id?: string;
    leaderboard_visibility?: InternshipBatch['leaderboard_visibility'];
    min_certificate_progress?: number;
    adminName?: string;
  }): Promise<InternshipBatch> {
    const batches = this.getBatches();
    const cleanSlug = data.slug
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-|-$/g, '');

    if (batches.some((b) => b.slug.toLowerCase() === cleanSlug)) {
      throw new Error('This batch joining URL slug is already in use.');
    }

    const mentor = data.mentor_id ? StorageService.getUserById(data.mentor_id) : undefined;
    const now = new Date().toISOString();
    const shortCode = `${cleanSlug.replace(/[^a-z0-9]/g, '').slice(0, 3) || 'mj'}${Math.random()
      .toString(36)
      .slice(2, 5)}`;

    const newBatch: InternshipBatch = {
      id: generateUUID(),
      name: data.name.trim(),
      slug: cleanSlug,
      short_code: shortCode,
      description: data.description.trim(),
      start_date: data.start_date,
      end_date: data.end_date,
      application_deadline: data.application_deadline || undefined,
      status: data.status || 'active',
      max_seats: data.max_seats || undefined,
      mentor_id: mentor?.id,
      mentor_name: mentor?.full_name,
      leaderboard_visibility: data.leaderboard_visibility || 'full_names',
      min_certificate_progress: data.min_certificate_progress ?? 70,
      toppers_locked: false,
      form_title: `${data.name.trim()} — 3-Month Digital Volunteer Internship`,
      form_description:
        'Apply to join the MAQAM-E-JOUD Foundation 3-Month Volunteer Internship Program. Selected candidates receive dedicated dashboard credentials, mentorship, and verified certificates.',
      form_fields: DEFAULT_INTERNSHIP_FORM_FIELDS.map((f) => ({ ...f })),
      form_customized: false,
      created_at: now,
      updated_at: now,
    };

    batches.unshift(newBatch);
    setStored(INTERNSHIP_STORAGE_KEYS.BATCHES, batches);

    StorageService.logActivity({
      user_name: data.adminName || 'Foundation Administrator',
      action: `Created Internship Batch "${newBatch.name}"`,
      entity_type: 'internship_batch',
      entity_id: newBatch.id,
      metadata: { slug: newBatch.slug },
    });

    await CloudSyncService.pushInternshipBatch(newBatch);
    emitSyncUpdate();
    return newBatch;
  },

  async updateBatch(
    id: string,
    updates: Partial<InternshipBatch>,
    adminName = 'Foundation Administrator'
  ): Promise<InternshipBatch | undefined> {
    const batches = this.getBatches();
    const idx = batches.findIndex((b) => b.id === id);
    if (idx === -1) return undefined;

    if (updates.mentor_id !== undefined) {
      const mentor = updates.mentor_id ? StorageService.getUserById(updates.mentor_id) : undefined;
      updates.mentor_name = mentor?.full_name;
    }

    const updated: InternshipBatch = {
      ...batches[idx],
      ...updates,
      updated_at: new Date().toISOString(),
    };
    batches[idx] = updated;
    setStored(INTERNSHIP_STORAGE_KEYS.BATCHES, batches);

    StorageService.logActivity({
      user_name: adminName,
      action: `Updated Internship Batch "${updated.name}"`,
      entity_type: 'internship_batch',
      entity_id: updated.id,
    });

    await CloudSyncService.pushInternshipBatch(updated);
    emitSyncUpdate();
    return updated;
  },

  async deleteBatch(id: string, adminName = 'Foundation Administrator'): Promise<boolean> {
    const batch = this.getBatchById(id);
    if (!batch) return false;

    setStored(
      INTERNSHIP_STORAGE_KEYS.BATCHES,
      this.getBatches().filter((b) => b.id !== id)
    );
    setStored(
      INTERNSHIP_STORAGE_KEYS.APPLICATIONS,
      this.getApplications().filter((a) => a.batch_id !== id)
    );
    setStored(
      INTERNSHIP_STORAGE_KEYS.INTERNEES,
      this.getInternees().filter((i) => i.batch_id !== id)
    );
    setStored(
      INTERNSHIP_STORAGE_KEYS.TASKS,
      this.getTasks().filter((t) => t.batch_id !== id)
    );
    setStored(
      INTERNSHIP_STORAGE_KEYS.SUBMISSIONS,
      this.getSubmissions().filter((s) => s.batch_id !== id)
    );
    setStored(
      INTERNSHIP_STORAGE_KEYS.ANNOUNCEMENTS,
      this.getAnnouncements().filter((a) => a.batch_id !== id)
    );

    StorageService.logActivity({
      user_name: adminName,
      action: `Deleted Internship Batch "${batch.name}"`,
      entity_type: 'internship_batch',
      entity_id: id,
    });

    await CloudSyncService.deleteInternshipBatch(id);
    emitSyncUpdate();
    return true;
  },

  async cloneTasksFromBatch(
    sourceBatchId: string,
    targetBatchId: string,
    adminName = 'Foundation Administrator'
  ): Promise<number> {
    const sourceTasks = this.getTasks(sourceBatchId);
    const targetBatch = this.getBatchById(targetBatchId);
    if (!targetBatch || sourceTasks.length === 0) return 0;

    let count = 0;
    for (const src of sourceTasks) {
      await this.createTask({
        batch_id: targetBatchId,
        title: src.title,
        description: src.description,
        category: src.category,
        max_points: src.max_points,
        due_date: targetBatch.end_date,
        priority: src.priority,
        requires_submission: src.requires_submission,
        is_bonus: src.is_bonus,
        target_type: src.target_type === 'selected' ? 'all' : src.target_type,
        target_track: src.target_track,
        resource_url: src.resource_url,
        created_by_name: adminName,
      });
      count += 1;
    }
    return count;
  },

  // ====================================================================
  // Internship Applications
  // ====================================================================
  getApplications(filter?: {
    batchId?: string;
    status?: InternshipApplicationStatus | 'all';
    search?: string;
  }): InternshipApplication[] {
    let list = getStored<InternshipApplication[]>(INTERNSHIP_STORAGE_KEYS.APPLICATIONS, []);

    if (filter?.batchId && filter.batchId !== 'all') {
      list = list.filter((a) => a.batch_id === filter.batchId);
    }
    if (filter?.status && filter.status !== 'all') {
      list = list.filter((a) => a.status === filter.status);
    }
    if (filter?.search?.trim()) {
      const q = filter.search.toLowerCase().trim();
      list = list.filter(
        (a) =>
          a.full_name.toLowerCase().includes(q) ||
          a.email.toLowerCase().includes(q) ||
          a.phone.toLowerCase().includes(q) ||
          a.reference_number.toLowerCase().includes(q) ||
          (a.university && a.university.toLowerCase().includes(q)) ||
          a.preferred_track.toLowerCase().includes(q)
      );
    }

    return [...list].sort(
      (a, b) => new Date(b.submitted_at).getTime() - new Date(a.submitted_at).getTime()
    );
  },

  async submitApplication(data: {
    batch_slug: string;
    answers: Record<string, any>;
  }): Promise<{ application: InternshipApplication; batch: InternshipBatch }> {
    const batch = this.getBatchBySlug(data.batch_slug);
    if (!batch) {
      throw new Error('Internship batch link is invalid or no longer exists.');
    }
    if (!this.isBatchOpenForApplications(batch)) {
      throw new Error(`Applications for ${batch.name} are closed.`);
    }

    const fullName = String(data.answers['f_full_name'] || 'Applicant').trim();
    const email = String(data.answers['f_email'] || '').trim().toLowerCase();
    const phone = String(data.answers['f_phone'] || '').trim();
    const cityRaw = String(data.answers['f_city'] || '').trim();
    const countryRaw = String(data.answers['f_country'] || '').trim();
    const city = countryRaw ? `${cityRaw}, ${countryRaw}` : cityRaw;
    const university = String(
      data.answers['f_university'] || data.answers['f_current_status'] || ''
    ).trim();

    const areas = Array.isArray(data.answers['f_contribution_areas'])
      ? (data.answers['f_contribution_areas'] as string[])
      : [];
    const primaryArea = areas.find((a) => a !== 'Other') || areas[0];
    const preferredTrack = String(
      data.answers['f_track'] || primaryArea || 'Social Media Management'
    ).trim();

    const randomCode = Math.floor(1000 + Math.random() * 9000);
    const referenceNumber = `MJ-INT-${new Date().getFullYear()}-${randomCode}`;
    const now = new Date().toISOString();

    const app: InternshipApplication = {
      id: generateUUID(),
      reference_number: referenceNumber,
      batch_id: batch.id,
      batch_name: batch.name,
      full_name: fullName,
      email,
      phone,
      university,
      city,
      preferred_track: preferredTrack,
      status: 'new',
      answers: data.answers,
      submitted_at: now,
      created_at: now,
    };

    const res = await CloudSyncService.pushInternshipApplication(app);
    if (!res.success && res.error) {
      console.warn('Internship application cloud push warning:', res.error);
    }

    const list = this.getApplications();
    setStored(INTERNSHIP_STORAGE_KEYS.APPLICATIONS, [app, ...list]);

    StorageService.logActivity({
      user_name: fullName,
      action: `Submitted Internship Application for ${batch.name}`,
      entity_type: 'internship_application',
      entity_id: app.id,
      metadata: { reference: referenceNumber, batchId: batch.id },
    });

    emitSyncUpdate();
    return { application: app, batch };
  },

  async updateApplicationStatus(
    id: string,
    status: InternshipApplicationStatus,
    reviewer_notes?: string,
    adminName = 'Foundation Administrator'
  ): Promise<InternshipApplication | undefined> {
    const list = this.getApplications();
    const idx = list.findIndex((a) => a.id === id);
    if (idx === -1) return undefined;

    const updated: InternshipApplication = {
      ...list[idx],
      status,
      ...(reviewer_notes !== undefined ? { reviewer_notes } : {}),
    };
    list[idx] = updated;
    setStored(INTERNSHIP_STORAGE_KEYS.APPLICATIONS, list);

    StorageService.logActivity({
      user_name: adminName,
      action: `Updated internship application (${updated.reference_number}) to ${status.toUpperCase()}`,
      entity_type: 'internship_application',
      entity_id: id,
    });

    await CloudSyncService.pushInternshipApplication(updated);
    emitSyncUpdate();
    return updated;
  },

  async deleteApplication(id: string, adminName = 'Foundation Administrator'): Promise<boolean> {
    const list = this.getApplications();
    const app = list.find((a) => a.id === id);
    if (!app) return false;

    setStored(
      INTERNSHIP_STORAGE_KEYS.APPLICATIONS,
      list.filter((a) => a.id !== id)
    );
    StorageService.logActivity({
      user_name: adminName,
      action: `Deleted internship application ${app.reference_number} (${app.full_name})`,
      entity_type: 'internship_application',
      entity_id: id,
    });
    await CloudSyncService.deleteInternshipApplication(id);
    emitSyncUpdate();
    return true;
  },

  // ====================================================================
  // Approval & Internee Account Provisioning
  // ====================================================================
  generateTempPassword(name: string): string {
    const prefix =
      name
        .replace(/[^a-zA-Z]/g, '')
        .slice(0, 4)
        .replace(/^(.)/, (m) => m.toUpperCase()) || 'Joud';
    const num = Math.floor(1000 + Math.random() * 9000);
    return `${prefix}#${num}`;
  },

  async approveAndInductApplication(params: {
    applicationId: string;
    password?: string;
    track?: string;
    adminName?: string;
  }): Promise<{ internee: InterneeProfile; user: UserProfile; password: string }> {
    const app = this.getApplications().find((a) => a.id === params.applicationId);
    if (!app) throw new Error('Internship application not found.');

    const batch = this.getBatchById(app.batch_id);
    if (!batch) throw new Error('Associated internship batch not found.');

    const existingInternee = this.getInternees(batch.id).find(
      (i) => i.email.toLowerCase() === app.email.toLowerCase()
    );
    if (existingInternee) {
      throw new Error(`${app.email} is already inducted in ${batch.name}.`);
    }

    const password = params.password?.trim() || this.generateTempPassword(app.full_name);
    const emailNorm = app.email.toLowerCase().trim();

    let user = StorageService.getUserByEmail(emailNorm);
    if (user && (user.role === 'admin' || user.role === 'team_leader')) {
      throw new Error(
        `Email ${emailNorm} already belongs to a ${user.role.replace('_', ' ')} account. Use a separate email for the internee account.`
      );
    }

    if (!user) {
      user = StorageService.createUser(
        {
          email: emailNorm,
          full_name: app.full_name,
          role: 'internee',
          phone: app.phone,
        },
        password
      );
    } else {
      StorageService.setUserPassword(emailNorm, password);
    }

    const existingCount = this.getInternees(batch.id).length + 1;
    const certCode = `MJ-CERT-${batch.slug.slice(0, 6).toUpperCase().replace(/[^A-Z0-9]/g, '')}-${String(existingCount).padStart(3, '0')}`;
    const now = new Date().toISOString();

    const internee: InterneeProfile = {
      id: generateUUID(),
      user_id: user.id,
      batch_id: batch.id,
      application_id: app.id,
      full_name: app.full_name,
      email: emailNorm,
      phone: app.phone,
      track: params.track || app.preferred_track || 'Field Operations',
      university: app.university,
      city: app.city,
      status: 'active',
      certificate_unlocked: false,
      certificate_code: certCode,
      joined_at: now,
      created_at: now,
    };

    const internees = this.getInternees();
    setStored(INTERNSHIP_STORAGE_KEYS.INTERNEES, [internee, ...internees]);

    // Update application record to approved
    const apps = this.getApplications();
    const aIdx = apps.findIndex((a) => a.id === app.id);
    if (aIdx !== -1) {
      apps[aIdx] = {
        ...apps[aIdx],
        status: 'approved',
        approved_internee_id: internee.id,
      };
      setStored(INTERNSHIP_STORAGE_KEYS.APPLICATIONS, apps);
      await CloudSyncService.pushInternshipApplication(apps[aIdx]);
    }

    await CloudSyncService.pushInternee(internee);

    StorageService.logActivity({
      user_name: params.adminName || 'Foundation Administrator',
      action: `Approved & inducted internee ${internee.full_name} into ${batch.name}`,
      entity_type: 'internee',
      entity_id: internee.id,
      metadata: { batchId: batch.id, email: internee.email },
    });

    emitSyncUpdate();
    return { internee, user, password };
  },

  // ====================================================================
  // Internees Directory
  // ====================================================================
  getInternees(batchId?: string): InterneeProfile[] {
    let list = getStored<InterneeProfile[]>(INTERNSHIP_STORAGE_KEYS.INTERNEES, []);
    if (batchId && batchId !== 'all') {
      list = list.filter((i) => i.batch_id === batchId);
    }
    return [...list].sort(
      (a, b) => new Date(b.joined_at).getTime() - new Date(a.joined_at).getTime()
    );
  },

  getInterneeById(id: string): InterneeProfile | undefined {
    return this.getInternees().find((i) => i.id === id);
  },

  getInterneesByUserId(userId: string): InterneeProfile[] {
    return this.getInternees().filter((i) => i.user_id === userId);
  },

  getPrimaryInterneeForUser(userId: string): InterneeProfile | undefined {
    const profiles = this.getInterneesByUserId(userId);
    if (profiles.length === 0) return undefined;
    // Prefer active batch internee if enrolled in multiple
    const batches = new Map(this.getBatches().map((b) => [b.id, b]));
    return (
      profiles.find((p) => batches.get(p.batch_id)?.status === 'active') ||
      profiles[0]
    );
  },

  async createManualInternee(params: {
    batch_id: string;
    full_name: string;
    email: string;
    phone?: string;
    track: string;
    university?: string;
    city?: string;
    password?: string;
    adminName?: string;
  }): Promise<{ internee: InterneeProfile; user: UserProfile; password: string }> {
    const batch = this.getBatchById(params.batch_id);
    if (!batch) throw new Error('Selected internship batch not found.');

    const emailNorm = params.email.toLowerCase().trim();
    const existingInBatch = this.getInternees(batch.id).find(
      (i) => i.email.toLowerCase() === emailNorm
    );
    if (existingInBatch) {
      throw new Error(`${emailNorm} is already enrolled in ${batch.name}.`);
    }

    const password = params.password?.trim() || this.generateTempPassword(params.full_name);

    let user = StorageService.getUserByEmail(emailNorm);
    if (user && (user.role === 'admin' || user.role === 'team_leader')) {
      throw new Error(
        `Email ${emailNorm} belongs to an existing ${user.role.replace('_', ' ')}. Please use another email.`
      );
    }

    if (!user) {
      user = StorageService.createUser(
        {
          email: emailNorm,
          full_name: params.full_name.trim(),
          role: 'internee',
          phone: params.phone?.trim(),
        },
        password
      );
    } else {
      StorageService.setUserPassword(emailNorm, password);
    }

    const existingCount = this.getInternees(batch.id).length + 1;
    const certCode = `MJ-CERT-${batch.slug.slice(0, 6).toUpperCase().replace(/[^A-Z0-9]/g, '')}-${String(existingCount).padStart(3, '0')}`;
    const now = new Date().toISOString();

    const internee: InterneeProfile = {
      id: generateUUID(),
      user_id: user.id,
      batch_id: batch.id,
      full_name: params.full_name.trim(),
      email: emailNorm,
      phone: params.phone?.trim(),
      track: params.track,
      university: params.university?.trim(),
      city: params.city?.trim(),
      status: 'active',
      certificate_unlocked: false,
      certificate_code: certCode,
      joined_at: now,
      created_at: now,
    };

    const internees = this.getInternees();
    setStored(INTERNSHIP_STORAGE_KEYS.INTERNEES, [internee, ...internees]);

    await CloudSyncService.pushInternee(internee);
    StorageService.logActivity({
      user_name: params.adminName || 'Foundation Administrator',
      action: `Added internee ${internee.full_name} directly to ${batch.name}`,
      entity_type: 'internee',
      entity_id: internee.id,
    });
    emitSyncUpdate();
    return { internee, user, password };
  },

  async updateInternee(
    id: string,
    updates: Partial<InterneeProfile>
  ): Promise<InterneeProfile | undefined> {
    const list = this.getInternees();
    const idx = list.findIndex((i) => i.id === id);
    if (idx === -1) return undefined;

    const updated = { ...list[idx], ...updates };
    list[idx] = updated;
    setStored(INTERNSHIP_STORAGE_KEYS.INTERNEES, list);
    await CloudSyncService.pushInternee(updated);
    emitSyncUpdate();
    return updated;
  },

  async deleteInternee(id: string, adminName = 'Foundation Administrator'): Promise<boolean> {
    const internee = this.getInterneeById(id);
    if (!internee) return false;

    setStored(
      INTERNSHIP_STORAGE_KEYS.INTERNEES,
      this.getInternees().filter((i) => i.id !== id)
    );
    setStored(
      INTERNSHIP_STORAGE_KEYS.SUBMISSIONS,
      this.getSubmissions().filter((s) => s.internee_id !== id)
    );

    // If user has no remaining internee profiles, optionally clean up user account
    const otherEnrollments = this.getInterneesByUserId(internee.user_id);
    if (otherEnrollments.length === 0) {
      StorageService.deleteUser(internee.user_id, adminName);
    }

    await CloudSyncService.deleteInternee(id);
    emitSyncUpdate();
    return true;
  },

  // ====================================================================
  // Tasks & Assignments
  // ====================================================================
  getTasks(batchId?: string): InternshipTask[] {
    let list = getStored<InternshipTask[]>(INTERNSHIP_STORAGE_KEYS.TASKS, []);
    if (batchId) {
      list = list.filter((t) => t.batch_id === batchId);
    }
    return [...list].sort(
      (a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime()
    );
  },

  isTaskAssignedToInternee(task: InternshipTask, internee: InterneeProfile): boolean {
    if (task.batch_id !== internee.batch_id) return false;
    if (task.target_type === 'all') return true;
    if (task.target_type === 'track') {
      return internee.track.toLowerCase() === (task.target_track || '').toLowerCase();
    }
    if (task.target_type === 'selected') {
      return Boolean(task.assigned_internee_ids?.includes(internee.id));
    }
    return true;
  },

  getTasksForInternee(internee: InterneeProfile): InternshipTask[] {
    return this.getTasks(internee.batch_id).filter((t) =>
      this.isTaskAssignedToInternee(t, internee)
    );
  },

  async createTask(data: {
    batch_id: string;
    title: string;
    description: string;
    category: TaskCategory;
    max_points: number;
    due_date: string;
    priority?: InternshipTask['priority'];
    requires_submission?: boolean;
    is_bonus?: boolean;
    target_type?: InternshipTask['target_type'];
    target_track?: string;
    assigned_internee_ids?: string[];
    resource_url?: string;
    created_by_name?: string;
  }): Promise<InternshipTask> {
    const task: InternshipTask = {
      id: generateUUID(),
      batch_id: data.batch_id,
      title: data.title.trim(),
      description: data.description.trim(),
      category: data.category || 'general',
      max_points: Math.max(1, Number(data.max_points) || 100),
      due_date: data.due_date,
      priority: data.priority || 'normal',
      requires_submission: data.requires_submission ?? true,
      is_bonus: Boolean(data.is_bonus),
      target_type: data.target_type || 'all',
      target_track: data.target_track,
      assigned_internee_ids: data.assigned_internee_ids || [],
      resource_url: data.resource_url?.trim() || undefined,
      created_by_name: data.created_by_name || 'Foundation Administrator',
      created_at: new Date().toISOString(),
    };

    const tasks = this.getTasks();
    tasks.push(task);
    setStored(INTERNSHIP_STORAGE_KEYS.TASKS, tasks);

    StorageService.logActivity({
      user_name: task.created_by_name,
      action: `Created internship task "${task.title}" (${task.max_points} pts)`,
      entity_type: 'internship_task',
      entity_id: task.id,
      metadata: { batchId: task.batch_id, category: task.category },
    });

    await CloudSyncService.pushInternshipTask(task);
    emitSyncUpdate();
    return task;
  },

  async updateTask(id: string, updates: Partial<InternshipTask>): Promise<InternshipTask | undefined> {
    const tasks = this.getTasks();
    const idx = tasks.findIndex((t) => t.id === id);
    if (idx === -1) return undefined;

    const updated = { ...tasks[idx], ...updates };
    tasks[idx] = updated;
    setStored(INTERNSHIP_STORAGE_KEYS.TASKS, tasks);
    await CloudSyncService.pushInternshipTask(updated);
    emitSyncUpdate();
    return updated;
  },

  async deleteTask(id: string, adminName = 'Foundation Administrator'): Promise<boolean> {
    const tasks = this.getTasks();
    const task = tasks.find((t) => t.id === id);
    if (!task) return false;

    setStored(
      INTERNSHIP_STORAGE_KEYS.TASKS,
      tasks.filter((t) => t.id !== id)
    );
    setStored(
      INTERNSHIP_STORAGE_KEYS.SUBMISSIONS,
      this.getSubmissions().filter((s) => s.task_id !== id)
    );

    StorageService.logActivity({
      user_name: adminName,
      action: `Deleted internship task "${task.title}"`,
      entity_type: 'internship_task',
      entity_id: id,
    });

    await CloudSyncService.deleteInternshipTask(id);
    emitSyncUpdate();
    return true;
  },

  // ====================================================================
  // Submissions & Grading
  // ====================================================================
  getSubmissions(filter?: { batchId?: string; taskId?: string; interneeId?: string }): TaskSubmission[] {
    let list = getStored<TaskSubmission[]>(INTERNSHIP_STORAGE_KEYS.SUBMISSIONS, []);
    if (filter?.batchId) list = list.filter((s) => s.batch_id === filter.batchId);
    if (filter?.taskId) list = list.filter((s) => s.task_id === filter.taskId);
    if (filter?.interneeId) list = list.filter((s) => s.internee_id === filter.interneeId);
    return list;
  },

  getSubmission(taskId: string, interneeId: string): TaskSubmission | undefined {
    return this.getSubmissions({ taskId, interneeId })[0];
  },

  async submitTaskDeliverable(params: {
    task_id: string;
    batch_id: string;
    internee_id: string;
    internee_name: string;
    proof_url?: string;
    submission_notes?: string;
  }): Promise<TaskSubmission> {
    const all = this.getSubmissions();
    const idx = all.findIndex(
      (s) => s.task_id === params.task_id && s.internee_id === params.internee_id
    );
    const now = new Date().toISOString();

    const record: TaskSubmission =
      idx !== -1
        ? {
            ...all[idx],
            status: 'submitted',
            proof_url: params.proof_url?.trim() || all[idx].proof_url,
            submission_notes: params.submission_notes?.trim() || '',
            submitted_at: all[idx].submitted_at || now,
            updated_at: now,
          }
        : {
            id: generateUUID(),
            task_id: params.task_id,
            batch_id: params.batch_id,
            internee_id: params.internee_id,
            status: 'submitted',
            proof_url: params.proof_url?.trim(),
            submission_notes: params.submission_notes?.trim() || '',
            submitted_at: now,
            points_awarded: 0,
            updated_at: now,
          };

    if (idx !== -1) all[idx] = record;
    else all.push(record);

    setStored(INTERNSHIP_STORAGE_KEYS.SUBMISSIONS, all);

    StorageService.logActivity({
      user_name: params.internee_name,
      action: `Submitted task deliverable`,
      entity_type: 'task_submission',
      entity_id: record.id,
      metadata: { taskId: params.task_id, batchId: params.batch_id },
    });

    await CloudSyncService.pushTaskSubmission(record);
    emitSyncUpdate();
    return record;
  },

  async gradeSubmission(params: {
    task_id: string;
    batch_id: string;
    internee_id: string;
    points_awarded: number;
    status: Extract<TaskSubmissionStatus, 'graded' | 'revision_requested' | 'pending'>;
    feedback?: string;
    grader_name?: string;
  }): Promise<TaskSubmission> {
    const task = this.getTasks(params.batch_id).find((t) => t.id === params.task_id);
    const maxPts = task ? task.max_points : 100;
    const clampedPts = Math.min(maxPts, Math.max(0, Math.round(params.points_awarded)));
    const now = new Date().toISOString();

    const all = this.getSubmissions();
    const idx = all.findIndex(
      (s) => s.task_id === params.task_id && s.internee_id === params.internee_id
    );

    const record: TaskSubmission =
      idx !== -1
        ? {
            ...all[idx],
            status: params.status,
            points_awarded: params.status === 'graded' ? clampedPts : 0,
            feedback: params.feedback?.trim() || undefined,
            graded_by_name: params.grader_name || 'Foundation Administrator',
            graded_at: now,
            updated_at: now,
          }
        : {
            id: generateUUID(),
            task_id: params.task_id,
            batch_id: params.batch_id,
            internee_id: params.internee_id,
            status: params.status,
            submitted_at: params.status === 'graded' ? now : undefined,
            points_awarded: params.status === 'graded' ? clampedPts : 0,
            feedback: params.feedback?.trim() || undefined,
            graded_by_name: params.grader_name || 'Foundation Administrator',
            graded_at: now,
            updated_at: now,
          };

    if (idx !== -1) all[idx] = record;
    else all.push(record);

    setStored(INTERNSHIP_STORAGE_KEYS.SUBMISSIONS, all);
    await CloudSyncService.pushTaskSubmission(record);
    emitSyncUpdate();
    return record;
  },

  async bulkMarkTaskComplete(params: {
    task_id: string;
    batch_id: string;
    internee_ids: string[];
    points_awarded: number;
    feedback?: string;
    grader_name?: string;
  }): Promise<number> {
    let count = 0;
    for (const interneeId of params.internee_ids) {
      await this.gradeSubmission({
        task_id: params.task_id,
        batch_id: params.batch_id,
        internee_id: interneeId,
        points_awarded: params.points_awarded,
        status: 'graded',
        feedback: params.feedback,
        grader_name: params.grader_name,
      });
      count += 1;
    }
    return count;
  },

  // ====================================================================
  // Announcements
  // ====================================================================
  getAnnouncements(batchId?: string): BatchAnnouncement[] {
    let list = getStored<BatchAnnouncement[]>(INTERNSHIP_STORAGE_KEYS.ANNOUNCEMENTS, []);
    if (batchId) list = list.filter((a) => a.batch_id === batchId);
    return [...list].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  },

  async createAnnouncement(data: {
    batch_id: string;
    title: string;
    message: string;
    resource_link?: string;
    pinned?: boolean;
    author_name?: string;
  }): Promise<BatchAnnouncement> {
    const ann: BatchAnnouncement = {
      id: generateUUID(),
      batch_id: data.batch_id,
      title: data.title.trim(),
      message: data.message.trim(),
      resource_link: data.resource_link?.trim() || undefined,
      pinned: Boolean(data.pinned),
      author_name: data.author_name || 'Foundation Administrator',
      created_at: new Date().toISOString(),
    };
    const all = this.getAnnouncements();
    setStored(INTERNSHIP_STORAGE_KEYS.ANNOUNCEMENTS, [ann, ...all]);
    await CloudSyncService.pushBatchAnnouncement(ann);
    emitSyncUpdate();
    return ann;
  },

  async deleteAnnouncement(id: string): Promise<void> {
    const all = this.getAnnouncements().filter((a) => a.id !== id);
    setStored(INTERNSHIP_STORAGE_KEYS.ANNOUNCEMENTS, all);
    await CloudSyncService.deleteBatchAnnouncement(id);
    emitSyncUpdate();
  },

  // ====================================================================
  // Progress Calculation, Live Rankings & Toppers Engine
  // ====================================================================
  getBatchLeaderboard(
    batchId: string,
    categoryFilter: TaskCategory | 'all' = 'all'
  ): InterneeProgressSummary[] {
    const internees = this.getInternees(batchId).filter((i) => i.status !== 'dropped');
    const tasks = this.getTasks(batchId);
    const submissions = this.getSubmissions({ batchId });

    const subMap = new Map<string, TaskSubmission>();
    submissions.forEach((s) => subMap.set(`${s.task_id}__${s.internee_id}`, s));

    const summaries: InterneeProgressSummary[] = internees.map((internee) => {
      const assignedTasks = tasks.filter((t) => this.isTaskAssignedToInternee(t, internee));

      const categoryScores: Record<TaskCategory, CategoryScoreSummary> = {
        fieldwork: { earned: 0, possible: 0, completed: 0, total: 0 },
        fundraising: { earned: 0, possible: 0, completed: 0, total: 0 },
        media: { earned: 0, possible: 0, completed: 0, total: 0 },
        research: { earned: 0, possible: 0, completed: 0, total: 0 },
        attendance: { earned: 0, possible: 0, completed: 0, total: 0 },
        general: { earned: 0, possible: 0, completed: 0, total: 0 },
      };

      let corePointsEarned = 0;
      let corePointsPossible = 0;
      let bonusPointsEarned = 0;
      let tasksCompleted = 0;
      let tasksSubmittedPending = 0;
      let revisionRequestedCount = 0;
      let onTimeCount = 0;
      let gradedPctSum = 0;
      let latestCompletionAt: string | undefined;

      assignedTasks.forEach((task) => {
        const sub = subMap.get(`${task.id}__${internee.id}`);
        const cat = categoryScores[task.category] ? task.category : 'general';

        if (!task.is_bonus) {
          corePointsPossible += task.max_points;
          categoryScores[cat].possible += task.max_points;
        }
        categoryScores[cat].total += 1;

        if (!sub) return;

        if (sub.status === 'submitted') {
          tasksSubmittedPending += 1;
        } else if (sub.status === 'revision_requested') {
          revisionRequestedCount += 1;
        } else if (sub.status === 'graded') {
          tasksCompleted += 1;
          categoryScores[cat].completed += 1;
          categoryScores[cat].earned += sub.points_awarded;

          if (task.is_bonus) {
            bonusPointsEarned += sub.points_awarded;
          } else {
            corePointsEarned += sub.points_awarded;
          }

          gradedPctSum += (sub.points_awarded / Math.max(1, task.max_points)) * 100;

          // Check on-time (compare against end of due_date day)
          const submitRef = sub.submitted_at || sub.graded_at;
          if (submitRef && task.due_date) {
            const dueEnd = new Date(`${task.due_date}T23:59:59`).getTime();
            if (new Date(submitRef).getTime() <= dueEnd) {
              onTimeCount += 1;
            }
          }

          if (sub.graded_at && (!latestCompletionAt || sub.graded_at > latestCompletionAt)) {
            latestCompletionAt = sub.graded_at;
          }
        }
      });

      const progressPercent =
        corePointsPossible > 0
          ? Math.min(100, Math.round((corePointsEarned / corePointsPossible) * 100))
          : 0;

      const totalScore = corePointsEarned + bonusPointsEarned;
      const onTimeRate =
        tasksCompleted > 0 ? Math.round((onTimeCount / tasksCompleted) * 100) : 0;
      const qualityAverage =
        tasksCompleted > 0 ? Math.round(gradedPctSum / tasksCompleted) : 0;

      const badges: string[] = [];
      if (tasksCompleted >= 1) badges.push('First Milestone');
      if (tasksCompleted >= 3 && onTimeRate === 100) badges.push('Punctual Pro');
      if (tasksCompleted >= 3 && qualityAverage >= 90) badges.push('High Quality');
      if (bonusPointsEarned > 0) badges.push('Bonus Achiever');
      if (assignedTasks.filter((t) => !t.is_bonus).length > 0 && progressPercent === 100) {
        badges.push('100% Complete');
      }

      return {
        internee,
        rank: 0,
        corePointsEarned,
        corePointsPossible,
        bonusPointsEarned,
        totalScore,
        progressPercent,
        tasksAssigned: assignedTasks.length,
        tasksCompleted,
        tasksSubmittedPending,
        revisionRequestedCount,
        onTimeCount,
        onTimeRate,
        qualityAverage,
        categoryScores,
        badges,
        latestCompletionAt,
      };
    });

    summaries.sort((a, b) => {
      if (categoryFilter !== 'all') {
        const catDiff =
          b.categoryScores[categoryFilter].earned - a.categoryScores[categoryFilter].earned;
        if (catDiff !== 0) return catDiff;
        const catCountDiff =
          b.categoryScores[categoryFilter].completed - a.categoryScores[categoryFilter].completed;
        if (catCountDiff !== 0) return catCountDiff;
      }

      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
      if (b.progressPercent !== a.progressPercent) return b.progressPercent - a.progressPercent;
      if (b.onTimeRate !== a.onTimeRate) return b.onTimeRate - a.onTimeRate;
      if (a.latestCompletionAt && b.latestCompletionAt) {
        return new Date(a.latestCompletionAt).getTime() - new Date(b.latestCompletionAt).getTime();
      }
      return a.internee.full_name.localeCompare(b.internee.full_name);
    });

    return summaries.map((item, idx) => ({
      ...item,
      rank: idx + 1,
    }));
  },

  getBatchToppersAndAchievers(batchId: string): {
    overallToppers: InterneeProgressSummary[];
    categoryAchievers: CategoryTopperAward[];
  } {
    const leaderboard = this.getBatchLeaderboard(batchId, 'all');
    const overallToppers = leaderboard.filter((s) => s.totalScore > 0).slice(0, 3);

    const categoryAchievers: CategoryTopperAward[] = [];

    ALL_CATEGORIES.forEach((cat) => {
      const catBoard = this.getBatchLeaderboard(batchId, cat);
      const top = catBoard.find((s) => s.categoryScores[cat].earned > 0);
      if (top) {
        categoryAchievers.push({
          category: cat,
          awardTitle: TASK_CATEGORY_META[cat].awardTitle,
          winner: top,
          scoreLabel: `${top.categoryScores[cat].earned} pts (${top.categoryScores[cat].completed} tasks)`,
        });
      }
    });

    // Punctuality & Consistency Star
    const consistentWinner = [...leaderboard]
      .filter((s) => s.tasksCompleted >= 2 && s.onTimeRate >= 85)
      .sort((a, b) => {
        if (b.onTimeCount !== a.onTimeCount) return b.onTimeCount - a.onTimeCount;
        return b.onTimeRate - a.onTimeRate;
      })[0];

    if (consistentWinner) {
      categoryAchievers.push({
        category: 'punctuality',
        awardTitle: 'Consistency & Punctuality Star',
        winner: consistentWinner,
        scoreLabel: `${consistentWinner.onTimeRate}% On-Time (${consistentWinner.onTimeCount}/${consistentWinner.tasksCompleted})`,
      });
    }

    return { overallToppers, categoryAchievers };
  },

  getBatchStats(batchId: string) {
    const apps = this.getApplications({ batchId });
    const internees = this.getInternees(batchId);
    const tasks = this.getTasks(batchId);
    const submissions = this.getSubmissions({ batchId });
    const leaderboard = this.getBatchLeaderboard(batchId);

    const avgProgress =
      leaderboard.length > 0
        ? Math.round(
            leaderboard.reduce((acc, s) => acc + s.progressPercent, 0) / leaderboard.length
          )
        : 0;

    return {
      totalApplicants: apps.length,
      pendingApplicants: apps.filter(
        (a) => a.status === 'new' || a.status === 'shortlisted' || a.status === 'interview_scheduled'
      ).length,
      totalInternees: internees.length,
      activeInternees: internees.filter((i) => i.status === 'active').length,
      totalTasks: tasks.length,
      pendingReviews: submissions.filter((s) => s.status === 'submitted').length,
      avgProgress,
    };
  },
};

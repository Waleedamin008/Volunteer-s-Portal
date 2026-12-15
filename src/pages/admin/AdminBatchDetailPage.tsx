import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Users,
  CheckSquare,
  ClipboardCheck,
  Trophy,
  Megaphone,
  Plus,
  Copy,
  Check,
  ExternalLink,
  Trash2,
  Award,
  KeyRound,
  Lock,
  Unlock,
  Sparkles,
  Download,
  X,
  CheckCircle2,
  AlertCircle,
  Clock,
  Send,
  Pin,
  Link2,
  FileEdit,
} from 'lucide-react';
import { Header } from '../../components/layout/Header';
import { InternshipService } from '../../lib/internshipStorage';
import { StorageService } from '../../lib/storage';
import { generateInternshipCertificatePDF } from '../../lib/pdfGenerator';
import { InternshipFormBuilder } from '../../components/internships/InternshipFormBuilder';
import { useAuth } from '../../context/AuthContext';
import { useConfirm } from '../../context/ConfirmationContext';
import {
  INTERNSHIP_JOIN_BASE_PATH,
  INTERNSHIP_TRACKS,
  TASK_CATEGORY_META,
} from '../../lib/constants';
import {
  InternshipBatchStatus,
  LeaderboardVisibility,
  TaskCategory,
  TaskPriority,
  TaskSubmissionStatus,
  InternshipTask,
  InterneeProfile,
} from '../../types';

type TabId = 'internees' | 'tasks' | 'reviews' | 'toppers' | 'form' | 'settings';

export const AdminBatchDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user: currentAdmin } = useAuth();
  const { confirm, showAlert } = useConfirm();

  const [, setSyncTick] = useState(0);
  const [activeTab, setActiveTab] = useState<TabId>('internees');
  const [copiedSlug, setCopiedSlug] = useState(false);
  const [copiedShort, setCopiedShort] = useState(false);
  const [isShortening, setIsShortening] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedToppers, setCopiedToppers] = useState(false);

  // Add Internee Modal
  const [isAddInterneeOpen, setIsAddInterneeOpen] = useState(false);
  const [intName, setIntName] = useState('');
  const [intEmail, setIntEmail] = useState('');
  const [intPhone, setIntPhone] = useState('');
  const [intTrack, setIntTrack] = useState(INTERNSHIP_TRACKS[0]);
  const [intUni, setIntUni] = useState('');
  const [intPassword, setIntPassword] = useState('');
  const [intError, setIntError] = useState('');

  // Reset Internee Password Modal
  const [pwInternee, setPwInternee] = useState<InterneeProfile | null>(null);
  const [pwValue, setPwValue] = useState('');

  // Create Task Modal
  const [isCreateTaskOpen, setIsCreateTaskOpen] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskCategory, setTaskCategory] = useState<TaskCategory>('fieldwork');
  const [taskPoints, setTaskPoints] = useState('100');
  const [taskDue, setTaskDue] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().slice(0, 10);
  });
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('normal');
  const [taskIsBonus, setTaskIsBonus] = useState(false);
  const [taskRequiresSub, setTaskRequiresSub] = useState(true);
  const [taskTargetType, setTaskTargetType] = useState<'all' | 'track' | 'selected'>('all');
  const [taskTargetTrack, setTaskTargetTrack] = useState(INTERNSHIP_TRACKS[0]);
  const [taskSelectedIds, setTaskSelectedIds] = useState<string[]>([]);
  const [taskResourceUrl, setTaskResourceUrl] = useState('');

  // Bulk Complete Modal
  const [bulkTask, setBulkTask] = useState<InternshipTask | null>(null);
  const [bulkInterneeIds, setBulkInterneeIds] = useState<string[]>([]);
  const [bulkPoints, setBulkPoints] = useState('100');
  const [bulkFeedback, setBulkFeedback] = useState('Verified and completed.');

  // Grade Submission Modal
  const [reviewFilter, setReviewFilter] = useState<'submitted' | 'revision_requested' | 'graded' | 'all'>('submitted');
  const [gradingTarget, setGradingTarget] = useState<{
    task: InternshipTask;
    internee: InterneeProfile;
    submissionId: string;
    currentPoints: number;
    feedback: string;
    proofUrl?: string;
    notes?: string;
  } | null>(null);

  // Announcements State
  const [annTitle, setAnnTitle] = useState('');
  const [annMsg, setAnnMsg] = useState('');
  const [annLink, setAnnLink] = useState('');
  const [annPinned, setAnnPinned] = useState(true);

  useEffect(() => {
    const handleSync = () => setSyncTick((v) => v + 1);
    window.addEventListener('mj_data_synced', handleSync);
    return () => window.removeEventListener('mj_data_synced', handleSync);
  }, []);

  const batch = id ? InternshipService.getBatchById(id) : undefined;
  const internees = batch ? InternshipService.getInternees(batch.id) : [];
  const tasks = batch ? InternshipService.getTasks(batch.id) : [];
  const submissions = batch ? InternshipService.getSubmissions({ batchId: batch.id }) : [];
  const announcements = batch ? InternshipService.getAnnouncements(batch.id) : [];
  const leaderboard = useMemo(
    () => (batch ? InternshipService.getBatchLeaderboard(batch.id) : []),
    [batch, internees, tasks, submissions]
  );
  const { overallToppers, categoryAchievers } = useMemo(
    () =>
      batch
        ? InternshipService.getBatchToppersAndAchievers(batch.id)
        : { overallToppers: [], categoryAchievers: [] },
    [batch, leaderboard]
  );

  const summaryByInterneeId = useMemo(
    () => new Map(leaderboard.map((s) => [s.internee.id, s])),
    [leaderboard]
  );

  if (!batch) {
    return (
      <div className="p-8 text-center space-y-3">
        <AlertCircle className="w-10 h-10 text-amber-500 mx-auto" />
        <h2 className="text-lg font-bold text-brand-navy">Internship Batch Not Found</h2>
        <button
          onClick={() => navigate('/admin/internships')}
          className="px-4 py-2 bg-brand-navy text-white text-xs font-semibold rounded-lg cursor-pointer"
        >
          Back to Batches
        </button>
      </div>
    );
  }

  const adminName = currentAdmin?.full_name || 'Foundation Administrator';
  const joinPath = `${INTERNSHIP_JOIN_BASE_PATH}/${batch.slug}`;
  const pendingReviewCount = submissions.filter((s) => s.status === 'submitted').length;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(`${window.location.origin}${joinPath}`);
    setCopiedSlug(true);
    setTimeout(() => setCopiedSlug(false), 2000);
  };

  const handleShortenUrl = async () => {
    setIsShortening(true);
    try {
      const shortUrl = batch.short_url || (await InternshipService.shortenBatchUrl(batch.id));
      navigator.clipboard.writeText(shortUrl);
      setCopiedShort(true);
      setTimeout(() => setCopiedShort(false), 2500);
    } finally {
      setIsShortening(false);
    }
  };

  const handleCopyCredentials = (internee: InterneeProfile) => {
    const pw = StorageService.getUserPassword(internee.email);
    const text = [
      `MAQAM-E-JOUD Foundation — Volunteer Internship Portal`,
      `Batch: ${batch.name}`,
      `Track: ${internee.track}`,
      `Portal Link: ${window.location.origin}/login`,
      `Email: ${internee.email}`,
      `Password: ${pw}`,
    ].join('\n');
    navigator.clipboard.writeText(text);
    setCopiedId(internee.id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const handleAddInternee = async (e: React.FormEvent) => {
    e.preventDefault();
    setIntError('');
    try {
      const pw = intPassword.trim() || InternshipService.generateTempPassword(intName);
      await InternshipService.createManualInternee({
        batch_id: batch.id,
        full_name: intName,
        email: intEmail,
        phone: intPhone,
        track: intTrack,
        university: intUni,
        password: pw,
        adminName,
      });
      setIsAddInterneeOpen(false);
      setIntName('');
      setIntEmail('');
      setIntPhone('');
      setIntUni('');
      setIntPassword('');
      await showAlert({
        title: 'Internee Added',
        message: `Account provisioned for ${intEmail} with password "${pw}". You can copy their full credentials anytime from the directory.`,
        variant: 'success',
      });
    } catch (err: any) {
      setIntError(err?.message || 'Failed to add internee.');
    }
  };

  const handleSaveInterneePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pwInternee || pwValue.trim().length < 6) return;
    StorageService.setUserPassword(pwInternee.email, pwValue.trim());
    setPwInternee(null);
    await showAlert({
      title: 'Password Updated',
      message: `Updated password for ${pwInternee.full_name} (${pwInternee.email}).`,
      variant: 'success',
    });
  };

  const handleDeleteInternee = async (internee: InterneeProfile) => {
    const ok = await confirm({
      title: 'Remove Internee from Batch',
      message: `Remove ${internee.full_name} and all their task submissions from ${batch.name}?`,
      confirmText: 'Remove Internee',
      variant: 'danger',
    });
    if (!ok) return;
    await InternshipService.deleteInternee(internee.id, adminName);
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    await InternshipService.createTask({
      batch_id: batch.id,
      title: taskTitle,
      description: taskDesc,
      category: taskCategory,
      max_points: Number(taskPoints) || 100,
      due_date: taskDue,
      priority: taskPriority,
      requires_submission: taskRequiresSub,
      is_bonus: taskIsBonus,
      target_type: taskTargetType,
      target_track: taskTargetType === 'track' ? taskTargetTrack : undefined,
      assigned_internee_ids: taskTargetType === 'selected' ? taskSelectedIds : undefined,
      resource_url: taskResourceUrl,
      created_by_name: adminName,
    });
    setIsCreateTaskOpen(false);
    setTaskTitle('');
    setTaskDesc('');
    setTaskResourceUrl('');
    setTaskIsBonus(false);
    setTaskSelectedIds([]);
  };

  const openBulkModal = (task: InternshipTask) => {
    setBulkTask(task);
    setBulkPoints(String(task.max_points));
    const eligible = internees
      .filter((i) => i.status !== 'dropped' && InternshipService.isTaskAssignedToInternee(task, i))
      .map((i) => i.id);
    setBulkInterneeIds(eligible);
  };

  const handleConfirmBulkComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bulkTask || bulkInterneeIds.length === 0) return;
    const count = await InternshipService.bulkMarkTaskComplete({
      task_id: bulkTask.id,
      batch_id: batch.id,
      internee_ids: bulkInterneeIds,
      points_awarded: Number(bulkPoints) || bulkTask.max_points,
      feedback: bulkFeedback,
      grader_name: adminName,
    });
    setBulkTask(null);
    await showAlert({
      title: 'Bulk Points Awarded',
      message: `Marked "${bulkTask.title}" complete for ${count} internee(s). Live rankings updated!`,
      variant: 'success',
    });
  };

  const handleGradeSubmit = async (status: Extract<TaskSubmissionStatus, 'graded' | 'revision_requested'>) => {
    if (!gradingTarget) return;
    await InternshipService.gradeSubmission({
      task_id: gradingTarget.task.id,
      batch_id: batch.id,
      internee_id: gradingTarget.internee.id,
      points_awarded: gradingTarget.currentPoints,
      status,
      feedback: gradingTarget.feedback,
      grader_name: adminName,
    });
    setGradingTarget(null);
  };

  const handleFinalizeBatch = async () => {
    const ok = await confirm({
      title: 'Finalize Batch & Unlock Certificates',
      message: `This will mark "${batch.name}" as Completed, lock final Batch Toppers & Category High Achievers, and unlock PDF Certificates for all internees with >= ${batch.min_certificate_progress}% progress.`,
      confirmText: 'Finalize & Publish Toppers',
      variant: 'info',
    });
    if (!ok) return;

    await InternshipService.updateBatch(
      batch.id,
      { status: 'completed', toppers_locked: true },
      adminName
    );

    for (const summary of leaderboard) {
      if (summary.progressPercent >= batch.min_certificate_progress) {
        await InternshipService.updateInternee(summary.internee.id, {
          status: 'completed',
          certificate_unlocked: true,
        });
      }
    }

    await showAlert({
      title: 'Batch Finalized & Certificates Unlocked',
      message: `Final rankings, Batch Toppers, and Certificates are now live on internees' dashboards.`,
      variant: 'success',
    });
  };

  const handleCopyToppersAnnouncement = () => {
    const lines = [
      `MAQAM-E-JOUD Foundation — ${batch.name}`,
      `LIVE STANDINGS & HIGH ACHIEVERS`,
      ``,
      ...overallToppers.map(
        (t, idx) =>
          `${idx === 0 ? '1st' : idx === 1 ? '2nd' : '3rd'} Place: ${t.internee.full_name} (${t.internee.track}) — ${t.totalScore} pts (${t.progressPercent}%)`
      ),
    ];

    if (categoryAchievers.length > 0) {
      lines.push('', 'Task Category High Achievers:');
      categoryAchievers.forEach((a) => {
        lines.push(`- ${a.awardTitle}: ${a.winner.internee.full_name} (${a.scoreLabel})`);
      });
    }

    navigator.clipboard.writeText(lines.join('\n'));
    setCopiedToppers(true);
    setTimeout(() => setCopiedToppers(false), 2500);
  };

  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annMsg.trim()) return;
    await InternshipService.createAnnouncement({
      batch_id: batch.id,
      title: annTitle,
      message: annMsg,
      resource_link: annLink,
      pinned: annPinned,
      author_name: adminName,
    });
    setAnnTitle('');
    setAnnMsg('');
    setAnnLink('');
  };

  const reviewItems = useMemo(() => {
    const taskMap = new Map(tasks.map((t) => [t.id, t]));
    const intMap = new Map(internees.map((i) => [i.id, i]));
    return submissions
      .filter((s) => (reviewFilter === 'all' ? true : s.status === reviewFilter))
      .map((s) => ({
        sub: s,
        task: taskMap.get(s.task_id),
        internee: intMap.get(s.internee_id),
      }))
      .filter((x): x is { sub: typeof x.sub; task: InternshipTask; internee: InterneeProfile } =>
        Boolean(x.task && x.internee)
      )
      .sort(
        (a, b) =>
          new Date(b.sub.updated_at).getTime() - new Date(a.sub.updated_at).getTime()
      );
  }, [submissions, tasks, internees, reviewFilter]);

  return (
    <div className="space-y-6">
      <Header
        title={batch.name}
        subtitle={`Cohort Period: ${batch.start_date} to ${batch.end_date} • ${internees.length} Inducted Internees`}
        actionButton={
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-gray-50 border border-gray-200 text-brand-navy text-xs font-semibold rounded-lg shadow-2xs cursor-pointer"
            >
              {copiedSlug ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-brand-gold" />
              )}
              <span>{copiedSlug ? 'Copied Link' : 'Copy Join Link'}</span>
            </button>
            <button
              onClick={handleShortenUrl}
              disabled={isShortening}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-brand-warmIvory/70 hover:bg-brand-warmIvory border border-brand-gold/40 text-brand-navy text-xs font-semibold rounded-lg shadow-2xs cursor-pointer disabled:opacity-60"
              title={batch.short_url ? `Short URL: ${batch.short_url}` : 'Generate & copy short URL for social media'}
            >
              {copiedShort ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Link2 className="w-3.5 h-3.5 text-brand-gold" />
              )}
              <span>
                {copiedShort
                  ? 'Short URL Copied!'
                  : isShortening
                  ? 'Shortening...'
                  : batch.short_url
                  ? 'Copy Short URL'
                  : 'Shorten URL'}
              </span>
            </button>
            <a
              href={joinPath}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-gray-50 border border-gray-200 text-brand-navy text-xs font-semibold rounded-lg shadow-2xs"
            >
              <ExternalLink className="w-3.5 h-3.5 text-brand-gold" />
              <span>Open Form</span>
            </a>
            <button
              onClick={() => navigate('/admin/internships')}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-brand-navy text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-brand-gold" />
              <span>All Batches</span>
            </button>
          </div>
        }
      />

      {/* Navigation Tabs (Horizontally scrollable on mobile) */}
      <div className="bg-white p-1.5 rounded-xl border border-gray-200 shadow-2xs flex overflow-x-auto gap-1">
        {(
          [
            { id: 'internees', label: `Internees (${internees.length})`, icon: Users },
            { id: 'tasks', label: `Tasks (${tasks.length})`, icon: CheckSquare },
            {
              id: 'reviews',
              label: `Review Queue${pendingReviewCount > 0 ? ` (${pendingReviewCount})` : ''}`,
              icon: ClipboardCheck,
            },
            { id: 'toppers', label: 'Rankings & Toppers', icon: Trophy },
            { id: 'form', label: 'Form Builder & Timer', icon: FileEdit },
            { id: 'settings', label: 'Notices & Settings', icon: Megaphone },
          ] as { id: TabId; label: string; icon: React.ComponentType<any> }[]
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-brand-navy text-white shadow-xs'
                  : 'text-brand-mutedGray hover:text-brand-navy hover:bg-gray-50'
              }`}
            >
              <tab.icon className={`w-3.5 h-3.5 ${active ? 'text-brand-gold' : ''}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: INTERNEES DIRECTORY */}
      {activeTab === 'internees' && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-2xs overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-brand-navy">Batch Internees &amp; Progress</h3>
              <p className="text-xs text-brand-mutedGray">
                Manage credentials, tracks, completion progress, and certificate access
              </p>
            </div>
            <button
              onClick={() => {
                setIntPassword('');
                setIntError('');
                setIsAddInterneeOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-brand-navy hover:bg-brand-darkNavy text-white text-xs font-semibold rounded-lg shadow-sm cursor-pointer self-start sm:self-auto"
            >
              <Plus className="w-3.5 h-3.5 text-brand-gold" />
              <span>Add Internee Directly</span>
            </button>
          </div>

          {internees.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-3">
              <Users className="w-10 h-10 text-brand-gold mx-auto opacity-80" />
              <p className="text-sm font-bold text-brand-navy">No Internees Inducted Yet</p>
              <p className="text-xs text-brand-mutedGray max-w-md mx-auto">
                Approve applicants from the Applicants Inbox or add internees directly to generate their portal credentials.
              </p>
            </div>
          ) : (
            <>
              {/* Mobile Cards View (< sm screens) */}
              <div className="sm:hidden divide-y divide-gray-100">
                {internees.map((internee) => {
                  const summary = summaryByInterneeId.get(internee.id);
                  const pct = summary?.progressPercent ?? 0;
                  const rank = summary?.rank ?? '—';
                  return (
                    <div key={internee.id} className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-8 h-8 rounded-full bg-brand-warmIvory border border-brand-gold/40 text-brand-navy font-bold text-xs flex items-center justify-center shrink-0">
                            #{rank}
                          </span>
                          <div className="min-w-0">
                            <p className="font-bold text-brand-navy text-sm truncate">
                              {internee.full_name}
                            </p>
                            <p className="text-xs text-brand-mutedGray truncate">
                              {internee.email}
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() =>
                            InternshipService.updateInternee(internee.id, {
                              certificate_unlocked: !internee.certificate_unlocked,
                            })
                          }
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-semibold border shrink-0 cursor-pointer ${
                            internee.certificate_unlocked
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-gray-50 text-gray-600 border-gray-200'
                          }`}
                        >
                          {internee.certificate_unlocked ? (
                            <>
                              <Unlock className="w-3 h-3" />
                              <span>Unlocked</span>
                            </>
                          ) : (
                            <>
                              <Lock className="w-3 h-3" />
                              <span>Locked</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="space-y-2">
                        <select
                          value={internee.track}
                          onChange={(e) =>
                            InternshipService.updateInternee(internee.id, {
                              track: e.target.value,
                            })
                          }
                          className="w-full text-xs p-2 rounded-lg border border-gray-200 bg-gray-50 text-brand-navy font-medium"
                        >
                          {INTERNSHIP_TRACKS.map((tr) => (
                            <option key={tr} value={tr}>
                              {tr}
                            </option>
                          ))}
                        </select>

                        <div className="bg-gray-50 p-2.5 rounded-lg space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-emerald-700">{pct}% Progress</span>
                            <span className="font-bold text-brand-navy">
                              {summary?.totalScore ?? 0} pts ({summary?.tasksCompleted ?? 0}/
                              {summary?.tasksAssigned ?? 0})
                            </span>
                          </div>
                          <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-emerald-600 rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleCopyCredentials(internee)}
                          className="flex-1 py-2 px-3 text-xs font-semibold bg-white hover:bg-brand-warmIvory/60 border border-gray-200 rounded-lg text-brand-navy flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          {copiedId === internee.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              <span className="text-emerald-700">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5 text-brand-gold" />
                              <span>Copy Credentials</span>
                            </>
                          )}
                        </button>
                        <button
                          onClick={() => {
                            setPwInternee(internee);
                            setPwValue(InternshipService.generateTempPassword(internee.full_name));
                          }}
                          className="p-2 text-brand-navy bg-brand-warmIvory/60 border border-brand-gold/40 rounded-lg cursor-pointer shrink-0"
                          title="Reset password"
                        >
                          <KeyRound className="w-4 h-4 text-brand-gold" />
                        </button>
                        <button
                          onClick={() => handleDeleteInternee(internee)}
                          className="p-2 text-rose-500 bg-rose-50 border border-rose-200 rounded-lg cursor-pointer shrink-0"
                          title="Remove internee"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table View (>= sm screens) */}
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-brand-navy text-white text-[11px] font-semibold uppercase tracking-wider">
                    <th className="py-3 px-4">Rank &amp; Internee</th>
                    <th className="py-3 px-4">Track</th>
                    <th className="py-3 px-4">Live Progress</th>
                    <th className="py-3 px-4">Score</th>
                    <th className="py-3 px-4">Certificate</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {internees.map((internee) => {
                    const summary = summaryByInterneeId.get(internee.id);
                    const pct = summary?.progressPercent ?? 0;
                    const rank = summary?.rank ?? '—';
                    return (
                      <tr key={internee.id} className="hover:bg-brand-warmIvory/10">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <span className="w-7 h-7 rounded-full bg-brand-warmIvory border border-brand-gold/40 text-brand-navy font-bold text-xs flex items-center justify-center shrink-0">
                              #{rank}
                            </span>
                            <div>
                              <p className="font-bold text-brand-navy">{internee.full_name}</p>
                              <p className="text-[11px] text-brand-mutedGray">{internee.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <select
                            value={internee.track}
                            onChange={(e) =>
                              InternshipService.updateInternee(internee.id, {
                                track: e.target.value,
                              })
                            }
                            className="text-xs px-2 py-1 rounded-lg border border-gray-200 bg-gray-50 text-brand-navy font-medium"
                          >
                            {INTERNSHIP_TRACKS.map((tr) => (
                              <option key={tr} value={tr}>
                                {tr}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3.5 px-4 min-w-[160px]">
                          <div className="flex items-center justify-between text-[11px] font-semibold mb-1">
                            <span className="text-brand-navy">{pct}%</span>
                            <span className="text-brand-mutedGray">
                              {summary?.tasksCompleted ?? 0}/{summary?.tasksAssigned ?? 0} tasks
                            </span>
                          </div>
                          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-emerald-600 rounded-full transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-brand-navy">
                            {summary?.totalScore ?? 0} pts
                          </span>
                          {(summary?.bonusPointsEarned ?? 0) > 0 && (
                            <span className="block text-[10px] text-amber-700 font-semibold">
                              +{summary?.bonusPointsEarned} bonus
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <button
                            onClick={() =>
                              InternshipService.updateInternee(internee.id, {
                                certificate_unlocked: !internee.certificate_unlocked,
                              })
                            }
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                              internee.certificate_unlocked
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-gray-50 text-gray-600 border-gray-200'
                            }`}
                          >
                            {internee.certificate_unlocked ? (
                              <>
                                <Unlock className="w-3 h-3" />
                                <span>Unlocked</span>
                              </>
                            ) : (
                              <>
                                <Lock className="w-3 h-3" />
                                <span>Locked</span>
                              </>
                            )}
                          </button>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleCopyCredentials(internee)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-white hover:bg-brand-warmIvory/60 border border-gray-200 rounded-lg text-brand-navy cursor-pointer"
                              title="Copy portal credentials"
                            >
                              {copiedId === internee.id ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                  <span className="text-emerald-700">Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5 text-brand-gold" />
                                  <span>Credentials</span>
                                </>
                              )}
                            </button>
                            <button
                              onClick={() => {
                                setPwInternee(internee);
                                setPwValue(InternshipService.generateTempPassword(internee.full_name));
                              }}
                              className="p-1.5 text-brand-navy hover:bg-brand-warmIvory/60 border border-gray-200 rounded-lg cursor-pointer"
                              title="Reset password"
                            >
                              <KeyRound className="w-3.5 h-3.5 text-brand-gold" />
                            </button>
                            <button
                              onClick={() => handleDeleteInternee(internee)}
                              className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                              title="Remove internee"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 2: TASKS & MILESTONES */}
      {activeTab === 'tasks' && (
        <div className="space-y-4">
          <div className="bg-white p-4 sm:p-5 rounded-xl border border-gray-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-brand-navy">Tasks &amp; Scoring Milestones</h3>
              <p className="text-xs text-brand-mutedGray">
                Assign core or bonus tasks across categories to drive progress % and category toppers
              </p>
            </div>
            <button
              onClick={() => setIsCreateTaskOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-brand-navy hover:bg-brand-darkNavy text-white text-xs font-semibold rounded-lg shadow-sm cursor-pointer self-start sm:self-auto"
            >
              <Plus className="w-4 h-4 text-brand-gold" />
              <span>Add Task</span>
            </button>
          </div>

          {tasks.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-200 p-10 text-center space-y-3">
              <CheckSquare className="w-10 h-10 text-brand-gold mx-auto opacity-80" />
              <p className="text-sm font-bold text-brand-navy">No Tasks Assigned Yet</p>
              <p className="text-xs text-brand-mutedGray max-w-md mx-auto">
                Add your first orientation, fieldwork, fundraising, or media task to start tracking progress.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {tasks.map((task) => {
                const catMeta = TASK_CATEGORY_META[task.category] || TASK_CATEGORY_META.general;
                const taskSubs = submissions.filter((s) => s.task_id === task.id);
                const gradedCount = taskSubs.filter((s) => s.status === 'graded').length;
                const pendingCount = taskSubs.filter((s) => s.status === 'submitted').length;
                const assignedCount = internees.filter(
                  (i) => i.status !== 'dropped' && InternshipService.isTaskAssignedToInternee(task, i)
                ).length;

                return (
                  <div
                    key={task.id}
                    className="bg-white rounded-xl border border-gray-200 p-5 shadow-2xs flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${catMeta.bg} ${catMeta.text} ${catMeta.border}`}
                          >
                            {catMeta.label}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-brand-warmIvory text-brand-navy border border-brand-gold/30">
                            {task.max_points} pts
                          </span>
                          {task.is_bonus && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                              BONUS
                            </span>
                          )}
                        </div>
                        <button
                          onClick={async () => {
                            const ok = await confirm({
                              title: 'Delete Task',
                              message: `Delete "${task.title}" and all submissions for it?`,
                              confirmText: 'Delete Task',
                              variant: 'danger',
                            });
                            if (ok) await InternshipService.deleteTask(task.id, adminName);
                          }}
                          className="p-1 text-gray-400 hover:text-rose-600 rounded cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <h4 className="text-sm font-bold text-brand-navy">{task.title}</h4>
                      <p className="text-xs text-brand-mutedGray line-clamp-2">{task.description}</p>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-brand-mutedGray pt-1">
                        <span>Due: {task.due_date}</span>
                        <span>
                          Scope:{' '}
                          {task.target_type === 'all'
                            ? 'Entire Batch'
                            : task.target_type === 'track'
                            ? task.target_track
                            : `${task.assigned_internee_ids?.length || 0} selected`}
                        </span>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
                      <div className="text-xs">
                        <span className="font-bold text-emerald-700">
                          {gradedCount}/{assignedCount} graded
                        </span>
                        {pendingCount > 0 && (
                          <span className="ml-2 text-amber-700 font-semibold">
                            • {pendingCount} to review
                          </span>
                        )}
                      </div>
                      <button
                        onClick={() => openBulkModal(task)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-brand-warmIvory/60 hover:bg-brand-warmIvory border border-brand-gold/40 text-brand-navy rounded-lg cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-brand-gold" />
                        <span>Bulk Award</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: SUBMISSIONS REVIEW QUEUE */}
      {activeTab === 'reviews' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-brand-navy">Deliverables Review Queue</h3>
              <p className="text-xs text-brand-mutedGray">
                Evaluate submitted proof, award scores, or request revisions
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'submitted', label: `Needs Review (${pendingReviewCount})` },
                  { id: 'revision_requested', label: 'Revision Requested' },
                  { id: 'graded', label: 'Graded' },
                  { id: 'all', label: 'All' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  onClick={() => setReviewFilter(f.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    reviewFilter === f.id
                      ? 'bg-brand-navy text-white'
                      : 'bg-gray-100 text-brand-navy hover:bg-gray-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {reviewItems.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-200 p-10 text-center space-y-2">
              <ClipboardCheck className="w-10 h-10 text-emerald-600 mx-auto opacity-80" />
              <p className="text-sm font-bold text-brand-navy">Nothing in this queue</p>
              <p className="text-xs text-brand-mutedGray">
                Submissions from internees appear here in real time.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {reviewItems.map(({ sub, task, internee }) => (
                <div
                  key={sub.id}
                  className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-brand-navy">
                        {internee.full_name}
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded bg-brand-warmIvory/70 text-brand-navy font-medium">
                        {internee.track}
                      </span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                          sub.status === 'graded'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : sub.status === 'revision_requested'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-blue-50 text-blue-700 border border-blue-200'
                        }`}
                      >
                        {sub.status.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-brand-navy">
                      {task.title}{' '}
                      <span className="text-xs font-normal text-brand-mutedGray">
                        (Max {task.max_points} pts)
                      </span>
                    </p>
                    {sub.submission_notes && (
                      <p className="text-xs text-brand-charcoal bg-gray-50 p-2.5 rounded-lg border border-gray-100">
                        {sub.submission_notes}
                      </p>
                    )}
                    {sub.proof_url && (
                      <a
                        href={sub.proof_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Open Deliverable Proof</span>
                      </a>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {sub.status === 'graded' && (
                      <span className="text-sm font-bold text-emerald-700 mr-2">
                        {sub.points_awarded}/{task.max_points} pts
                      </span>
                    )}
                    <button
                      onClick={() =>
                        setGradingTarget({
                          task,
                          internee,
                          submissionId: sub.id,
                          currentPoints:
                            sub.status === 'graded' ? sub.points_awarded : task.max_points,
                          feedback: sub.feedback || '',
                          proofUrl: sub.proof_url,
                          notes: sub.submission_notes,
                        })
                      }
                      className="px-4 py-2 bg-brand-navy hover:bg-brand-darkNavy text-white text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      {sub.status === 'graded' ? 'Update Score' : 'Grade / Review'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: RANKINGS, BATCH TOPPERS & HIGH ACHIEVERS */}
      {activeTab === 'toppers' && (
        <div className="space-y-6">
          <div className="bg-white p-4 sm:p-5 rounded-xl border border-gray-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-brand-navy">
                Batch Toppers &amp; Category High Achievers
              </h3>
              <p className="text-xs text-brand-mutedGray">
                Calculated automatically from graded task scores, core completion %, and on-time delivery
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleCopyToppersAnnouncement}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-gray-50 border border-gray-200 text-brand-navy text-xs font-semibold rounded-lg cursor-pointer"
              >
                {copiedToppers ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-brand-gold" />
                )}
                <span>{copiedToppers ? 'Copied Announcement!' : 'Copy Toppers Shoutout'}</span>
              </button>
              <button
                onClick={handleFinalizeBatch}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-sm cursor-pointer"
              >
                <Award className="w-4 h-4" />
                <span>
                  {batch.toppers_locked
                    ? 'Batch Finalized (Certificates Unlocked)'
                    : 'Finalize Batch & Unlock Certificates'}
                </span>
              </button>
            </div>
          </div>

          {/* Top 3 Podium */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[0, 1, 2].map((idx) => {
              const item = overallToppers[idx];
              const medal =
                idx === 0
                  ? { label: '1st Place — Gold Topper', border: 'border-amber-300 bg-amber-50/40', badge: 'bg-amber-400 text-brand-navy' }
                  : idx === 1
                  ? { label: '2nd Place — Silver Topper', border: 'border-slate-300 bg-slate-50/60', badge: 'bg-slate-300 text-brand-navy' }
                  : { label: '3rd Place — Bronze Topper', border: 'border-orange-300 bg-orange-50/40', badge: 'bg-orange-300 text-brand-navy' };

              return (
                <div
                  key={idx}
                  className={`rounded-2xl border p-5 shadow-2xs ${medal.border}`}
                >
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${medal.badge}`}
                  >
                    {medal.label}
                  </span>
                  {item ? (
                    <div className="mt-3 space-y-2">
                      <h4 className="text-base font-bold text-brand-navy">
                        {item.internee.full_name}
                      </h4>
                      <p className="text-xs text-brand-mutedGray">{item.internee.track}</p>
                      <div className="flex items-center justify-between pt-2 border-t border-black/5 text-xs">
                        <span className="font-bold text-brand-navy">{item.totalScore} pts</span>
                        <span className="font-semibold text-emerald-700">
                          {item.progressPercent}% Complete
                        </span>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-4 text-xs text-brand-mutedGray italic">
                      Awaiting graded submissions...
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {/* Category High Achievers */}
          {categoryAchievers.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-2xs space-y-3">
              <h4 className="text-sm font-bold text-brand-navy flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-brand-gold" />
                <span>High Achievers by Task Category</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {categoryAchievers.map((award) => (
                  <div
                    key={award.category}
                    className="p-3.5 rounded-xl border border-brand-gold/30 bg-brand-warmIvory/30 space-y-1"
                  >
                    <span className="text-[10px] font-bold uppercase tracking-wider text-brand-gold block">
                      {award.awardTitle}
                    </span>
                    <p className="text-sm font-bold text-brand-navy">
                      {award.winner.internee.full_name}
                    </p>
                    <p className="text-xs text-brand-mutedGray">{award.scoreLabel}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Full Standings + PDF Certificate Download */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-2xs overflow-hidden">
            {/* Mobile Standings Cards (< sm screens) */}
            <div className="sm:hidden divide-y divide-gray-100">
              {leaderboard.map((row) => {
                const honors = categoryAchievers
                  .filter((a) => a.winner.internee.id === row.internee.id)
                  .map((a) => a.awardTitle);
                return (
                  <div key={row.internee.id} className="p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-7 h-7 rounded-full bg-brand-navy text-brand-gold text-xs font-bold flex items-center justify-center shrink-0">
                          #{row.rank}
                        </span>
                        <div className="min-w-0">
                          <p className="font-bold text-brand-navy text-sm truncate">
                            {row.internee.full_name}
                          </p>
                          <p className="text-[11px] text-brand-mutedGray truncate">
                            {row.internee.track}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs font-bold text-brand-navy">{row.totalScore} pts</p>
                        <p className="text-[11px] font-semibold text-emerald-700">
                          {row.progressPercent}%
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() =>
                        generateInternshipCertificatePDF({
                          batch,
                          summary: row,
                          totalBatchmates: leaderboard.length,
                          honors,
                        })
                      }
                      className="w-full py-2 px-3 text-xs font-semibold bg-brand-warmIvory/60 hover:bg-brand-warmIvory border border-brand-gold/40 text-brand-navy rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-brand-gold" />
                      <span>Download Certificate PDF</span>
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Desktop Standings Table (>= sm screens) */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-brand-navy text-white text-[11px] font-semibold uppercase">
                    <th className="py-3 px-4">Rank</th>
                    <th className="py-3 px-4">Internee</th>
                    <th className="py-3 px-4">Tasks</th>
                    <th className="py-3 px-4">Progress</th>
                    <th className="py-3 px-4">On-Time</th>
                    <th className="py-3 px-4">Total Score</th>
                    <th className="py-3 px-4 text-right">Certificate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {leaderboard.map((row) => {
                    const honors = categoryAchievers
                      .filter((a) => a.winner.internee.id === row.internee.id)
                      .map((a) => a.awardTitle);
                    return (
                      <tr key={row.internee.id} className="hover:bg-brand-warmIvory/10">
                        <td className="py-3 px-4 font-bold text-brand-navy">#{row.rank}</td>
                        <td className="py-3 px-4">
                          <p className="font-bold text-brand-navy">{row.internee.full_name}</p>
                          <p className="text-[11px] text-brand-mutedGray">{row.internee.track}</p>
                        </td>
                        <td className="py-3 px-4">
                          {row.tasksCompleted}/{row.tasksAssigned}
                        </td>
                        <td className="py-3 px-4 font-semibold text-emerald-700">
                          {row.progressPercent}%
                        </td>
                        <td className="py-3 px-4">{row.onTimeRate}%</td>
                        <td className="py-3 px-4 font-bold text-brand-navy">
                          {row.totalScore} pts
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() =>
                              generateInternshipCertificatePDF({
                                batch,
                                summary: row,
                                totalBatchmates: leaderboard.length,
                                honors,
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-brand-warmIvory/60 hover:bg-brand-warmIvory border border-brand-gold/40 text-brand-navy rounded-lg cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5 text-brand-gold" />
                            <span>Certificate PDF</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4B: FORM BUILDER & TIMER */}
      {activeTab === 'form' && <InternshipFormBuilder batch={batch} />}

      {/* TAB 5: ANNOUNCEMENTS & SETTINGS */}
      {activeTab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Batch Notice Board */}
          <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-2xs space-y-4">
            <h3 className="text-base font-bold text-brand-navy">Batch Notice Board</h3>
            <form onSubmit={handlePostAnnouncement} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Announcement headline (e.g. Orientation Zoom Link)"
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                className="w-full text-xs sm:text-sm p-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-gold focus:outline-none"
              />
              <textarea
                rows={3}
                required
                placeholder="Share guidelines, meeting schedules, or deadlines with all internees..."
                value={annMsg}
                onChange={(e) => setAnnMsg(e.target.value)}
                className="w-full text-xs sm:text-sm p-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-gold focus:outline-none"
              />
              <input
                type="url"
                placeholder="Optional Resource / Meeting URL (https://...)"
                value={annLink}
                onChange={(e) => setAnnLink(e.target.value)}
                className="w-full text-xs sm:text-sm p-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-gold focus:outline-none"
              />
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-xs text-brand-navy cursor-pointer">
                  <input
                    type="checkbox"
                    checked={annPinned}
                    onChange={(e) => setAnnPinned(e.target.checked)}
                    className="rounded border-gray-300"
                  />
                  <span>Pin to top of Internee Dashboard</span>
                </label>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-brand-navy text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5 text-brand-gold" />
                  <span>Post Notice</span>
                </button>
              </div>
            </form>

            <div className="space-y-2.5 pt-3 border-t border-gray-100">
              {announcements.map((a) => (
                <div
                  key={a.id}
                  className="p-3 rounded-xl bg-brand-warmIvory/30 border border-brand-gold/30 flex items-start justify-between gap-2"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5">
                      {a.pinned && <Pin className="w-3 h-3 text-brand-gold" />}
                      <p className="text-xs font-bold text-brand-navy">{a.title}</p>
                    </div>
                    <p className="text-xs text-brand-charcoal">{a.message}</p>
                    {a.resource_link && (
                      <a
                        href={a.resource_link}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] font-semibold text-blue-700 hover:underline inline-block"
                      >
                        Open Resource Link →
                      </a>
                    )}
                  </div>
                  <button
                    onClick={() => InternshipService.deleteAnnouncement(a.id)}
                    className="p-1 text-gray-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Batch Configuration */}
          <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-2xs space-y-4">
            <h3 className="text-base font-bold text-brand-navy">Batch Settings</h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-brand-navy block mb-1">Batch Status</label>
                <select
                  value={batch.status}
                  onChange={(e) =>
                    InternshipService.updateBatch(
                      batch.id,
                      { status: e.target.value as InternshipBatchStatus },
                      adminName
                    )
                  }
                  className="w-full p-2.5 rounded-lg border border-gray-300 bg-white text-brand-navy font-medium"
                >
                  <option value="upcoming">Upcoming</option>
                  <option value="active">Active (Open &amp; Live)</option>
                  <option value="completed">Completed (Graduated)</option>
                  <option value="archived">Archived</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-brand-navy block mb-1">
                  Leaderboard Privacy Visibility
                </label>
                <select
                  value={batch.leaderboard_visibility}
                  onChange={(e) =>
                    InternshipService.updateBatch(
                      batch.id,
                      { leaderboard_visibility: e.target.value as LeaderboardVisibility },
                      adminName
                    )
                  }
                  className="w-full p-2.5 rounded-lg border border-gray-300 bg-white text-brand-navy font-medium"
                >
                  <option value="full_names">Show Full Names of Batchmates</option>
                  <option value="initials">Show First Name + Last Initial</option>
                  <option value="top_10">Show Top 10 Names + Current User</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-brand-navy block mb-1">
                  Minimum Progress % for Completion Certificate
                </label>
                <input
                  type="number"
                  min="10"
                  max="100"
                  value={batch.min_certificate_progress}
                  onChange={(e) =>
                    InternshipService.updateBatch(
                      batch.id,
                      { min_certificate_progress: Number(e.target.value) || 70 },
                      adminName
                    )
                  }
                  className="w-full p-2.5 rounded-lg border border-gray-300 text-brand-navy"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ADD INTERNEE MODAL */}
      {isAddInterneeOpen && (
        <div
          className="fixed inset-0 z-[100] bg-black/60 flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setIsAddInterneeOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-gray-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="text-base font-bold text-brand-navy">Add Internee Directly</h3>
              <button
                onClick={() => setIsAddInterneeOpen(false)}
                className="text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {intError && (
              <div className="mt-3 p-2.5 rounded-lg bg-rose-50 text-rose-700 text-xs">
                {intError}
              </div>
            )}
            <form onSubmit={handleAddInternee} className="mt-4 space-y-3">
              <input
                type="text"
                required
                placeholder="Full Name *"
                value={intName}
                onChange={(e) => setIntName(e.target.value)}
                className="w-full text-xs sm:text-sm p-2.5 rounded-lg border border-gray-300"
              />
              <input
                type="email"
                required
                placeholder="Email Address *"
                value={intEmail}
                onChange={(e) => setIntEmail(e.target.value)}
                className="w-full text-xs sm:text-sm p-2.5 rounded-lg border border-gray-300"
              />
              <input
                type="text"
                placeholder="Phone / WhatsApp"
                value={intPhone}
                onChange={(e) => setIntPhone(e.target.value)}
                className="w-full text-xs sm:text-sm p-2.5 rounded-lg border border-gray-300"
              />
              <input
                type="text"
                placeholder="University / Institution"
                value={intUni}
                onChange={(e) => setIntUni(e.target.value)}
                className="w-full text-xs sm:text-sm p-2.5 rounded-lg border border-gray-300"
              />
              <select
                value={intTrack}
                onChange={(e) => setIntTrack(e.target.value)}
                className="w-full text-xs sm:text-sm p-2.5 rounded-lg border border-gray-300 bg-white"
              >
                {INTERNSHIP_TRACKS.map((tr) => (
                  <option key={tr} value={tr}>
                    {tr}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Temporary Password (auto-generated if blank)"
                value={intPassword}
                onChange={(e) => setIntPassword(e.target.value)}
                className="w-full text-xs sm:text-sm p-2.5 rounded-lg border border-gray-300 font-mono"
              />
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddInterneeOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold bg-brand-navy text-white rounded-lg cursor-pointer"
                >
                  Add &amp; Provision Login
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RESET PASSWORD MODAL */}
      {pwInternee && (
        <div
          className="fixed inset-0 z-[100] bg-black/60 flex items-center justify-center p-4"
          onClick={() => setPwInternee(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-brand-navy mb-1">Reset Internee Password</h3>
            <p className="text-xs text-brand-mutedGray mb-3">{pwInternee.email}</p>
            <form onSubmit={handleSaveInterneePassword} className="space-y-3">
              <input
                type="text"
                required
                minLength={6}
                value={pwValue}
                onChange={(e) => setPwValue(e.target.value)}
                className="w-full p-2.5 text-sm font-mono rounded-lg border border-gray-300"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPwInternee(null)}
                  className="px-3 py-1.5 text-xs font-semibold text-gray-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-bold bg-brand-navy text-white rounded-lg cursor-pointer"
                >
                  Save Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE TASK MODAL */}
      {isCreateTaskOpen && (
        <div
          className="fixed inset-0 z-[100] bg-black/60 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          onClick={() => setIsCreateTaskOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-gray-100 my-auto max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="text-base font-bold text-brand-navy">Create Internship Task</h3>
              <button
                onClick={() => setIsCreateTaskOpen(false)}
                className="text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateTask} className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-semibold text-brand-navy block mb-1">
                  Task Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Weekend Ration Distribution Drive Report"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  className="w-full text-xs sm:text-sm p-2.5 rounded-lg border border-gray-300"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-brand-navy block mb-1">
                    Task Category
                  </label>
                  <select
                    value={taskCategory}
                    onChange={(e) => setTaskCategory(e.target.value as TaskCategory)}
                    className="w-full text-xs sm:text-sm p-2.5 rounded-lg border border-gray-300 bg-white"
                  >
                    {Object.entries(TASK_CATEGORY_META).map(([k, meta]) => (
                      <option key={k} value={k}>
                        {meta.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-brand-navy block mb-1">
                    Max Points *
                  </label>
                  <input
                    type="number"
                    required
                    min="5"
                    max="1000"
                    value={taskPoints}
                    onChange={(e) => setTaskPoints(e.target.value)}
                    className="w-full text-xs sm:text-sm p-2.5 rounded-lg border border-gray-300"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-brand-navy block mb-1">
                    Due Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={taskDue}
                    onChange={(e) => setTaskDue(e.target.value)}
                    className="w-full text-xs sm:text-sm p-2.5 rounded-lg border border-gray-300"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-brand-navy block mb-1">
                    Priority
                  </label>
                  <select
                    value={taskPriority}
                    onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
                    className="w-full text-xs sm:text-sm p-2.5 rounded-lg border border-gray-300 bg-white"
                  >
                    <option value="normal">Normal</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-brand-navy block mb-1">
                  Assign To
                </label>
                <select
                  value={taskTargetType}
                  onChange={(e) => setTaskTargetType(e.target.value as any)}
                  className="w-full text-xs sm:text-sm p-2.5 rounded-lg border border-gray-300 bg-white"
                >
                  <option value="all">All Batchmates</option>
                  <option value="track">Specific Track Only</option>
                  <option value="selected">Selected Internees</option>
                </select>
              </div>

              {taskTargetType === 'track' && (
                <select
                  value={taskTargetTrack}
                  onChange={(e) => setTaskTargetTrack(e.target.value)}
                  className="w-full text-xs sm:text-sm p-2.5 rounded-lg border border-gray-300 bg-white"
                >
                  {INTERNSHIP_TRACKS.map((tr) => (
                    <option key={tr} value={tr}>
                      {tr}
                    </option>
                  ))}
                </select>
              )}

              {taskTargetType === 'selected' && (
                <div className="max-h-32 overflow-y-auto p-2 border border-gray-200 rounded-lg space-y-1">
                  {internees.map((i) => (
                    <label key={i.id} className="flex items-center gap-2 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={taskSelectedIds.includes(i.id)}
                        onChange={(e) =>
                          setTaskSelectedIds((prev) =>
                            e.target.checked ? [...prev, i.id] : prev.filter((x) => x !== i.id)
                          )
                        }
                      />
                      <span>
                        {i.full_name} ({i.track})
                      </span>
                    </label>
                  ))}
                </div>
              )}

              <div>
                <label className="text-xs font-semibold text-brand-navy block mb-1">
                  Instructions &amp; Deliverable Criteria *
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Describe clearly what the internee needs to accomplish and submit..."
                  value={taskDesc}
                  onChange={(e) => setTaskDesc(e.target.value)}
                  className="w-full text-xs sm:text-sm p-2.5 rounded-lg border border-gray-300"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-brand-navy block mb-1">
                  Brief / Template Link (Optional)
                </label>
                <input
                  type="url"
                  placeholder="https://drive.google.com/..."
                  value={taskResourceUrl}
                  onChange={(e) => setTaskResourceUrl(e.target.value)}
                  className="w-full text-xs sm:text-sm p-2.5 rounded-lg border border-gray-300"
                />
              </div>

              <div className="flex flex-wrap gap-4 pt-1 text-xs text-brand-navy">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={taskIsBonus}
                    onChange={(e) => setTaskIsBonus(e.target.checked)}
                  />
                  <span>Bonus Challenge (Extra Credit)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={taskRequiresSub}
                    onChange={(e) => setTaskRequiresSub(e.target.checked)}
                  />
                  <span>Requires Online Proof Submission</span>
                </label>
              </div>

              <div className="pt-3 border-t border-gray-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreateTaskOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold bg-brand-navy text-white rounded-lg cursor-pointer"
                >
                  Publish Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* BULK MARK COMPLETE MODAL */}
      {bulkTask && (
        <div
          className="fixed inset-0 z-[100] bg-black/60 flex items-center justify-center p-4"
          onClick={() => setBulkTask(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-brand-navy">
              Bulk Award Points: {bulkTask.title}
            </h3>
            <form onSubmit={handleConfirmBulkComplete} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-brand-navy block mb-1">
                  Points to Award (Max {bulkTask.max_points})
                </label>
                <input
                  type="number"
                  min="0"
                  max={bulkTask.max_points}
                  value={bulkPoints}
                  onChange={(e) => setBulkPoints(e.target.value)}
                  className="w-full p-2 text-sm rounded-lg border border-gray-300"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-brand-navy block mb-1">
                  Select Internees ({bulkInterneeIds.length} selected)
                </label>
                <div className="max-h-40 overflow-y-auto p-2.5 border border-gray-200 rounded-lg space-y-1.5">
                  {internees
                    .filter(
                      (i) =>
                        i.status !== 'dropped' &&
                        InternshipService.isTaskAssignedToInternee(bulkTask, i)
                    )
                    .map((i) => (
                      <label key={i.id} className="flex items-center gap-2 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={bulkInterneeIds.includes(i.id)}
                          onChange={(e) =>
                            setBulkInterneeIds((prev) =>
                              e.target.checked ? [...prev, i.id] : prev.filter((x) => x !== i.id)
                            )
                          }
                        />
                        <span>{i.full_name}</span>
                      </label>
                    ))}
                </div>
              </div>
              <input
                type="text"
                placeholder="Optional feedback note"
                value={bulkFeedback}
                onChange={(e) => setBulkFeedback(e.target.value)}
                className="w-full p-2 text-xs rounded-lg border border-gray-300"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setBulkTask(null)}
                  className="px-4 py-2 text-xs text-gray-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold bg-emerald-600 text-white rounded-lg cursor-pointer"
                >
                  Award Points
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* GRADE SUBMISSION MODAL */}
      {gradingTarget && (
        <div
          className="fixed inset-0 z-[100] bg-black/60 flex items-center justify-center p-4"
          onClick={() => setGradingTarget(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-brand-navy">Evaluate Submission</h3>
                <p className="text-xs text-brand-mutedGray">
                  {gradingTarget.internee.full_name} &bull; {gradingTarget.task.title}
                </p>
              </div>
              <button
                onClick={() => setGradingTarget(null)}
                className="text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {gradingTarget.notes && (
              <div className="p-3 rounded-xl bg-gray-50 border border-gray-100 text-xs text-brand-charcoal">
                {gradingTarget.notes}
              </div>
            )}

            {gradingTarget.proofUrl && (
              <a
                href={gradingTarget.proofUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 hover:underline"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>View Submitted Proof Link</span>
              </a>
            )}

            <div>
              <label className="text-xs font-semibold text-brand-navy block mb-1">
                Points Awarded (Max {gradingTarget.task.max_points})
              </label>
              <input
                type="number"
                min="0"
                max={gradingTarget.task.max_points}
                value={gradingTarget.currentPoints}
                onChange={(e) =>
                  setGradingTarget({
                    ...gradingTarget,
                    currentPoints: Number(e.target.value),
                  })
                }
                className="w-full p-2.5 text-sm font-bold rounded-lg border border-gray-300"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-brand-navy block mb-1">
                Mentor Feedback
              </label>
              <textarea
                rows={3}
                placeholder="Share appreciation or revision notes..."
                value={gradingTarget.feedback}
                onChange={(e) =>
                  setGradingTarget({ ...gradingTarget, feedback: e.target.value })
                }
                className="w-full p-2.5 text-xs rounded-lg border border-gray-300"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={() => handleGradeSubmit('revision_requested')}
                className="px-3.5 py-2 text-xs font-semibold bg-amber-100 hover:bg-amber-200 text-amber-900 rounded-lg cursor-pointer"
              >
                Request Revision
              </button>
              <button
                type="button"
                onClick={() => handleGradeSubmit('graded')}
                className="px-4 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg cursor-pointer"
              >
                Approve &amp; Award Points
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

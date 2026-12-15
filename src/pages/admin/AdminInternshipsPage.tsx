import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  Plus,
  Users,
  CheckSquare,
  Calendar,
  Copy,
  Check,
  ExternalLink,
  ArrowRight,
  ClipboardList,
  Clock,
  Sparkles,
  X,
  Database,
  Trash2,
  Link2,
} from 'lucide-react';
import { Header } from '../../components/layout/Header';
import { InternshipService } from '../../lib/internshipStorage';
import { StorageService } from '../../lib/storage';
import { CloudSyncService } from '../../lib/cloudSync';
import { useAuth } from '../../context/AuthContext';
import { useConfirm } from '../../context/ConfirmationContext';
import { INTERNSHIP_JOIN_BASE_PATH, INTERNSHIP_MIGRATION_SQL } from '../../lib/constants';
import { InternshipBatch, LeaderboardVisibility } from '../../types';

export const AdminInternshipsPage: React.FC = () => {
  const navigate = useNavigate();
  const { user: currentAdmin } = useAuth();
  const { confirm, showAlert } = useConfirm();

  const [, setSyncTick] = useState(0);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [copiedShortId, setCopiedShortId] = useState<string | null>(null);
  const [shorteningId, setShorteningId] = useState<string | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);

  // Create Batch Modal State
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 42);
    return d.toISOString().slice(0, 10);
  });
  const [maxSeats, setMaxSeats] = useState('30');
  const [applicationDeadline, setApplicationDeadline] = useState('');
  const [mentorId, setMentorId] = useState('');
  const [visibility, setVisibility] = useState<LeaderboardVisibility>('full_names');
  const [minCertPct, setMinCertPct] = useState('70');
  const [cloneFromBatchId, setCloneFromBatchId] = useState('');
  const [createError, setCreateError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const handleSync = () => setSyncTick((v) => v + 1);
    window.addEventListener('mj_data_synced', handleSync);
    return () => window.removeEventListener('mj_data_synced', handleSync);
  }, []);

  const batches = InternshipService.getBatches();
  const allApps = InternshipService.getApplications();
  const allInternees = InternshipService.getInternees();
  const allSubmissions = InternshipService.getSubmissions();
  const mentors = StorageService.getUsers().filter(
    (u) => u.role === 'admin' || u.role === 'team_leader'
  );
  const tablesReady = CloudSyncService.areInternshipTablesReady();

  const handleNameChange = (val: string) => {
    setName(val);
    if (!slugTouched) {
      setSlug(
        val
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
      );
    }
  };

  const handleCopyJoinLink = (batchSlug: string) => {
    const url = `${window.location.origin}${INTERNSHIP_JOIN_BASE_PATH}/${batchSlug}`;
    navigator.clipboard.writeText(url);
    setCopiedSlug(batchSlug);
    setTimeout(() => setCopiedSlug(null), 2200);
  };

  const handleShortenUrl = async (batch: InternshipBatch) => {
    setShorteningId(batch.id);
    try {
      const shortUrl = batch.short_url || (await InternshipService.shortenBatchUrl(batch.id));
      navigator.clipboard.writeText(shortUrl);
      setCopiedShortId(batch.id);
      setTimeout(() => setCopiedShortId(null), 2500);
    } finally {
      setShorteningId(null);
    }
  };

  const handleCopySql = () => {
    navigator.clipboard.writeText(INTERNSHIP_MIGRATION_SQL);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 3000);
  };

  const handleCreateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError('');
    if (!name.trim() || !slug.trim() || !startDate || !endDate) {
      setCreateError('Please fill in batch name, joining slug, start date, and end date.');
      return;
    }

    setIsSaving(true);
    try {
      const created = await InternshipService.createBatch({
        name,
        slug,
        description:
          description ||
          'Hands-on volunteer internship cohort focused on community impact, mentorship, and measurable deliverables.',
        start_date: startDate,
        end_date: endDate,
        application_deadline: applicationDeadline
          ? new Date(applicationDeadline).toISOString()
          : undefined,
        status: 'active',
        max_seats: maxSeats ? Number(maxSeats) : undefined,
        mentor_id: mentorId || undefined,
        leaderboard_visibility: visibility,
        min_certificate_progress: Number(minCertPct) || 70,
        adminName: currentAdmin?.full_name || 'Foundation Administrator',
      });

      if (cloneFromBatchId) {
        await InternshipService.cloneTasksFromBatch(
          cloneFromBatchId,
          created.id,
          currentAdmin?.full_name || 'Foundation Administrator'
        );
      }

      setIsCreateOpen(false);
      setName('');
      setSlug('');
      setSlugTouched(false);
      setDescription('');
      setCloneFromBatchId('');
      navigate(`/admin/internships/batches/${created.id}`);
    } catch (err: any) {
      setCreateError(err?.message || 'Failed to create internship batch.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteBatch = async (batch: InternshipBatch) => {
    const ok = await confirm({
      title: 'Delete Internship Batch',
      message: `Are you sure you want to permanently delete "${batch.name}" along with its tasks, submissions, and inducted internees? This cannot be undone.`,
      confirmText: 'Delete Batch',
      variant: 'danger',
    });
    if (!ok) return;
    await InternshipService.deleteBatch(
      batch.id,
      currentAdmin?.full_name || 'Foundation Administrator'
    );
    await showAlert({
      title: 'Batch Deleted',
      message: `"${batch.name}" has been removed.`,
      variant: 'info',
    });
  };

  const pendingReviewsTotal = allSubmissions.filter((s) => s.status === 'submitted').length;
  const pendingApplicantsTotal = allApps.filter(
    (a) => a.status === 'new' || a.status === 'shortlisted' || a.status === 'interview_scheduled'
  ).length;

  return (
    <div className="space-y-6">
      <Header
        title="Volunteer Internship Program"
        subtitle="Manage internship cohorts, separate joining links, tasks, live rankings & batch toppers"
        actionButton={
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => navigate('/admin/internships/applications')}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-gray-50 border border-gray-200 text-brand-navy text-xs font-semibold rounded-lg shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <ClipboardList className="w-3.5 h-3.5 text-brand-gold shrink-0" />
              <span>Applicants ({pendingApplicantsTotal})</span>
            </button>
            <button
              onClick={() => setIsCreateOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-brand-navy hover:bg-brand-darkNavy text-white text-xs font-semibold rounded-lg shadow-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4 text-brand-gold shrink-0" />
              <span>New Batch</span>
            </button>
          </div>
        }
      />

      {/* Database Migration Notice if Internship Tables Not Yet Created in Supabase */}
      {!tablesReady && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Database className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-900 space-y-0.5">
              <p className="font-bold">Cloud Sync Setup Required for Internship Tables</p>
              <p className="text-amber-800 leading-relaxed">
                Copy the new internship SQL tables and run them once in your Supabase SQL Editor so batches, tasks, rankings, and internees sync across all devices.
              </p>
            </div>
          </div>
          <button
            onClick={handleCopySql}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-lg shadow-2xs transition-colors cursor-pointer shrink-0"
          >
            {copiedSql ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedSql ? 'Copied SQL!' : 'Copy Internship SQL'}</span>
          </button>
        </div>
      )}

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs">
          <div className="flex items-center justify-between text-brand-mutedGray mb-1.5">
            <span className="text-xs font-semibold">Internship Batches</span>
            <GraduationCap className="w-4 h-4 text-brand-navy" />
          </div>
          <p className="text-2xl font-bold text-brand-navy">{batches.length}</p>
          <span className="text-[11px] text-emerald-700 font-medium">
            {batches.filter((b) => b.status === 'active').length} active now
          </span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs">
          <div className="flex items-center justify-between text-brand-mutedGray mb-1.5">
            <span className="text-xs font-semibold">Inducted Internees</span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-bold text-brand-navy">{allInternees.length}</p>
          <span className="text-[11px] text-brand-mutedGray">With dedicated credentials</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs">
          <div className="flex items-center justify-between text-brand-mutedGray mb-1.5">
            <span className="text-xs font-semibold">Pending Applicants</span>
            <ClipboardList className="w-4 h-4 text-brand-gold" />
          </div>
          <p className="text-2xl font-bold text-brand-navy">{pendingApplicantsTotal}</p>
          <button
            onClick={() => navigate('/admin/internships/applications')}
            className="text-[11px] text-brand-gold hover:underline font-semibold cursor-pointer"
          >
            Review applications →
          </button>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs">
          <div className="flex items-center justify-between text-brand-mutedGray mb-1.5">
            <span className="text-xs font-semibold">Submissions to Grade</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-bold text-brand-navy">{pendingReviewsTotal}</p>
          <span className="text-[11px] text-brand-mutedGray">Awaiting mentor score</span>
        </div>
      </div>

      {/* Batches Grid */}
      {batches.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-brand-warmIvory/70 border border-brand-gold/30 text-brand-navy flex items-center justify-center mx-auto">
            <GraduationCap className="w-7 h-7 text-brand-gold" />
          </div>
          <div className="max-w-md mx-auto space-y-1.5">
            <h3 className="text-lg font-bold text-brand-navy">Launch Your First Internship Batch</h3>
            <p className="text-xs text-brand-mutedGray leading-relaxed">
              Create a cohort to generate its dedicated public joining link, induct approved internees with dashboard credentials, assign weighted tasks, and automatically rank batch toppers.
            </p>
          </div>
          <button
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-navy hover:bg-brand-darkNavy text-white text-xs font-bold rounded-xl shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 text-brand-gold" />
            <span>Create First Internship Batch</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {batches.map((batch) => {
            const stats = InternshipService.getBatchStats(batch.id);
            const joinPath = `${INTERNSHIP_JOIN_BASE_PATH}/${batch.slug}`;
            const statusColor =
              batch.status === 'active'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : batch.status === 'completed'
                ? 'bg-blue-50 text-blue-700 border-blue-200'
                : batch.status === 'upcoming'
                ? 'bg-amber-50 text-amber-700 border-amber-200'
                : 'bg-gray-100 text-gray-600 border-gray-200';

            return (
              <div
                key={batch.id}
                className="bg-white rounded-2xl border border-gray-200 shadow-2xs hover:border-brand-gold/50 transition-all overflow-hidden flex flex-col"
              >
                <div className="p-5 space-y-4 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${statusColor}`}
                        >
                          {batch.status}
                        </span>
                        <span className="text-[11px] text-brand-mutedGray flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-brand-gold" />
                          {new Date(batch.start_date).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                          })}{' '}
                          –{' '}
                          {new Date(batch.end_date).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-brand-navy truncate">{batch.name}</h3>
                      <p className="text-xs text-brand-mutedGray line-clamp-2">{batch.description}</p>
                    </div>

                    <button
                      onClick={() => handleDeleteBatch(batch)}
                      className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer shrink-0"
                      title="Delete batch"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Separate Joining Link & URL Shortener Bar */}
                  <div className="p-2.5 sm:p-3 rounded-xl bg-brand-warmIvory/40 border border-brand-gold/30 space-y-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-brand-mutedGray block">
                          Public Internship Joining Link
                        </span>
                        <code className="text-xs font-mono text-brand-navy truncate block">
                          {joinPath}
                        </code>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => handleCopyJoinLink(batch.slug)}
                          className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1 px-2.5 py-1.5 bg-white hover:bg-gray-50 border border-gray-200 rounded-lg text-[11px] font-semibold text-brand-navy cursor-pointer whitespace-nowrap"
                        >
                          {copiedSlug === batch.slug ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-600" />
                              <span className="text-emerald-700">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3 text-brand-gold" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                        <button
                          onClick={() => handleShortenUrl(batch)}
                          disabled={shorteningId === batch.id}
                          className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1 px-2.5 py-1.5 bg-brand-navy hover:bg-brand-darkNavy text-white rounded-lg text-[11px] font-semibold cursor-pointer disabled:opacity-60 whitespace-nowrap"
                          title="Shorten URL & copy for social media"
                        >
                          {copiedShortId === batch.id ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-400" />
                              <span>Short Copied!</span>
                            </>
                          ) : (
                            <>
                              <Link2 className="w-3 h-3 text-brand-gold" />
                              <span>
                                {shorteningId === batch.id
                                  ? 'Shortening...'
                                  : batch.short_url
                                  ? 'Copy Short'
                                  : 'Shorten URL'}
                              </span>
                            </>
                          )}
                        </button>
                        <a
                          href={joinPath}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 bg-white hover:bg-gray-50 border border-gray-200 rounded-lg text-brand-navy shrink-0"
                          title="Open joining form"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                    {batch.short_url && (
                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-brand-gold/20 text-[11px]">
                        <span className="text-brand-mutedGray font-medium shrink-0">Short URL:</span>
                        <code className="font-mono font-semibold text-emerald-700 truncate">
                          {batch.short_url}
                        </code>
                      </div>
                    )}
                  </div>

                  {/* Batch Metrics Row */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                    <div className="bg-gray-50 rounded-lg p-2">
                      <span className="text-[10px] text-brand-mutedGray block">Internees</span>
                      <span className="text-sm font-bold text-brand-navy">
                        {stats.totalInternees}
                        {batch.max_seats ? `/${batch.max_seats}` : ''}
                      </span>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-2">
                      <span className="text-[10px] text-brand-mutedGray block">Applicants</span>
                      <span className="text-sm font-bold text-brand-navy">
                        {stats.totalApplicants}
                      </span>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-2">
                      <span className="text-[10px] text-brand-mutedGray block">Tasks</span>
                      <span className="text-sm font-bold text-brand-navy">{stats.totalTasks}</span>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-2">
                      <span className="text-[10px] text-brand-mutedGray block">Avg Progress</span>
                      <span className="text-sm font-bold text-emerald-700">
                        {stats.avgProgress}%
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Footer */}
                <div className="px-5 py-3 bg-gray-50 border-t border-gray-100 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs">
                    {stats.pendingReviews > 0 ? (
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold text-[11px]">
                        {stats.pendingReviews} task review{stats.pendingReviews > 1 ? 's' : ''} pending
                      </span>
                    ) : (
                      <span className="text-[11px] text-brand-mutedGray flex items-center gap-1">
                        <CheckSquare className="w-3.5 h-3.5 text-emerald-600" />
                        All reviews up to date
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => navigate(`/admin/internships/batches/${batch.id}`)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-brand-navy hover:bg-brand-darkNavy text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                  >
                    <span>Manage Batch</span>
                    <ArrowRight className="w-3.5 h-3.5 text-brand-gold" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Batch Modal */}
      {isCreateOpen && (
        <div
          className="fixed inset-0 z-[100] bg-black/60 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          onClick={() => setIsCreateOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-gray-100 my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-brand-warmIvory/70 border border-brand-gold/30 flex items-center justify-center text-brand-navy">
                  <GraduationCap className="w-5 h-5 text-brand-gold" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-brand-navy">Create Internship Batch</h3>
                  <p className="text-xs text-brand-mutedGray">
                    Launch a new cohort with its dedicated joining link &amp; leaderboard
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsCreateOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {createError && (
              <div className="mt-3 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateBatch} className="mt-4 space-y-3.5">
              <div>
                <label className="text-xs font-semibold text-brand-navy block mb-1">
                  Batch Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Winter Social Impact Batch 2026"
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  className="w-full text-xs sm:text-sm p-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-gold focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-brand-navy block mb-1">
                  Separate Public Joining Link <span className="text-rose-500">*</span>
                </label>
                <div className="flex items-center rounded-lg border border-gray-300 overflow-hidden focus-within:ring-2 focus-within:ring-brand-gold">
                  <span className="px-2.5 py-2.5 bg-gray-50 text-xs text-brand-mutedGray border-r border-gray-200 font-mono">
                    {INTERNSHIP_JOIN_BASE_PATH}/
                  </span>
                  <input
                    type="text"
                    required
                    placeholder="winter-batch-2026"
                    value={slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setSlug(e.target.value);
                    }}
                    className="flex-1 text-xs sm:text-sm p-2.5 font-mono focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-brand-navy block mb-1">
                    Start Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full text-xs sm:text-sm p-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-gold focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-brand-navy block mb-1">
                    End Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full text-xs sm:text-sm p-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-gold focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-brand-navy block mb-1">
                  Application Closing Timer (Optional)
                </label>
                <input
                  type="datetime-local"
                  value={applicationDeadline}
                  onChange={(e) => setApplicationDeadline(e.target.value)}
                  className="w-full text-xs sm:text-sm p-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-gold focus:outline-none"
                />
                <p className="text-[11px] text-brand-mutedGray mt-1">
                  Shows a live countdown timer on top of the form and closes admissions automatically.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-brand-navy block mb-1">
                    Max Seats (Optional)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={maxSeats}
                    onChange={(e) => setMaxSeats(e.target.value)}
                    className="w-full text-xs sm:text-sm p-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-gold focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-brand-navy block mb-1">
                    Min Progress % for Certificate
                  </label>
                  <input
                    type="number"
                    min="10"
                    max="100"
                    value={minCertPct}
                    onChange={(e) => setMinCertPct(e.target.value)}
                    className="w-full text-xs sm:text-sm p-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-gold focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-brand-navy block mb-1">
                    Batch Mentor / Coordinator
                  </label>
                  <select
                    value={mentorId}
                    onChange={(e) => setMentorId(e.target.value)}
                    className="w-full text-xs sm:text-sm p-2.5 rounded-lg border border-gray-300 bg-white focus:ring-2 focus:ring-brand-gold focus:outline-none"
                  >
                    <option value="">Foundation Admin (Default)</option>
                    {mentors.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.full_name} ({m.role === 'admin' ? 'Admin' : 'Leader'})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-brand-navy block mb-1">
                    Leaderboard Display
                  </label>
                  <select
                    value={visibility}
                    onChange={(e) => setVisibility(e.target.value as LeaderboardVisibility)}
                    className="w-full text-xs sm:text-sm p-2.5 rounded-lg border border-gray-300 bg-white focus:ring-2 focus:ring-brand-gold focus:outline-none"
                  >
                    <option value="full_names">Full Cohort Names</option>
                    <option value="initials">First Name + Initials</option>
                    <option value="top_10">Top 10 Names + Self</option>
                  </select>
                </div>
              </div>

              {batches.length > 0 && (
                <div>
                  <label className="text-xs font-semibold text-brand-navy block mb-1">
                    <Sparkles className="w-3.5 h-3.5 inline text-brand-gold mr-1" />
                    Import Tasks from Previous Batch (Optional)
                  </label>
                  <select
                    value={cloneFromBatchId}
                    onChange={(e) => setCloneFromBatchId(e.target.value)}
                    className="w-full text-xs sm:text-sm p-2.5 rounded-lg border border-gray-300 bg-white focus:ring-2 focus:ring-brand-gold focus:outline-none"
                  >
                    <option value="">Start with fresh task list</option>
                    {batches.map((b) => (
                      <option key={b.id} value={b.id}>
                        Copy tasks from: {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="text-xs font-semibold text-brand-navy block mb-1">
                  Cohort Description
                </label>
                <textarea
                  rows={2}
                  placeholder="Describe program goals, expectations, and focus areas..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full text-xs sm:text-sm p-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-gold focus:outline-none"
                />
              </div>

              <div className="pt-3 border-t border-gray-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:text-gray-900 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2 text-xs font-semibold text-white bg-brand-navy hover:bg-brand-darkNavy rounded-lg shadow-sm cursor-pointer disabled:opacity-60"
                >
                  {isSaving ? 'Creating...' : 'Create Internship Batch'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

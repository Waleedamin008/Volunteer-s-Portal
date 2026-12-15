import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ClipboardList,
  Search,
  Eye,
  UserPlus,
  Trash2,
  Copy,
  Check,
  X,
  CheckCircle2,
  Sparkles,
  ArrowLeft,
  AlertCircle,
} from 'lucide-react';
import { Header } from '../../components/layout/Header';
import { InternshipService } from '../../lib/internshipStorage';
import { useAuth } from '../../context/AuthContext';
import { useConfirm } from '../../context/ConfirmationContext';
import {
  INTERNSHIP_APP_STATUS_META,
  INTERNSHIP_TRACKS,
  DEFAULT_INTERNSHIP_FORM_FIELDS,
} from '../../lib/constants';
import { InternshipApplication, InternshipApplicationStatus } from '../../types';

export const AdminInternshipAppsPage: React.FC = () => {
  const navigate = useNavigate();
  const { user: currentAdmin } = useAuth();
  const { confirm, showAlert } = useConfirm();

  const [, setSyncTick] = useState(0);
  const [batchFilter, setBatchFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<InternshipApplicationStatus | 'all'>('all');
  const [searchTerm, setSearchTerm] = useState('');

  // View Details Modal
  const [detailApp, setDetailApp] = useState<InternshipApplication | null>(null);
  const [reviewerNotes, setReviewerNotes] = useState('');

  // Approve & Induct Modal
  const [approveApp, setApproveApp] = useState<InternshipApplication | null>(null);
  const [assignTrack, setAssignTrack] = useState('');
  const [tempPassword, setTempPassword] = useState('');
  const [approveError, setApproveError] = useState('');
  const [inductedCreds, setInductedCreds] = useState<{
    fullName: string;
    email: string;
    password: string;
    batchName: string;
    track: string;
  } | null>(null);
  const [copiedCreds, setCopiedCreds] = useState(false);

  useEffect(() => {
    const handleSync = () => setSyncTick((v) => v + 1);
    window.addEventListener('mj_data_synced', handleSync);
    return () => window.removeEventListener('mj_data_synced', handleSync);
  }, []);

  const batches = InternshipService.getBatches();
  const applications = useMemo(
    () =>
      InternshipService.getApplications({
        batchId: batchFilter,
        status: statusFilter,
        search: searchTerm,
      }),
    [batchFilter, statusFilter, searchTerm, batches]
  );

  const openDetailModal = (app: InternshipApplication) => {
    setDetailApp(app);
    setReviewerNotes(app.reviewer_notes || '');
  };

  const openApproveModal = (app: InternshipApplication) => {
    setApproveApp(app);
    const matchedTrack = INTERNSHIP_TRACKS.includes(app.preferred_track)
      ? app.preferred_track
      : INTERNSHIP_TRACKS[0];
    setAssignTrack(matchedTrack);
    setTempPassword(InternshipService.generateTempPassword(app.full_name));
    setApproveError('');
    setInductedCreds(null);
    setCopiedCreds(false);
  };

  const handleStatusChange = async (
    app: InternshipApplication,
    newStatus: InternshipApplicationStatus
  ) => {
    const updated = await InternshipService.updateApplicationStatus(
      app.id,
      newStatus,
      detailApp?.id === app.id ? reviewerNotes : undefined,
      currentAdmin?.full_name || 'Foundation Administrator'
    );
    if (updated && detailApp?.id === app.id) {
      setDetailApp(updated);
    }
  };

  const handleSaveNotes = async () => {
    if (!detailApp) return;
    const updated = await InternshipService.updateApplicationStatus(
      detailApp.id,
      detailApp.status,
      reviewerNotes,
      currentAdmin?.full_name || 'Foundation Administrator'
    );
    if (updated) {
      setDetailApp(updated);
      await showAlert({
        title: 'Notes Saved',
        message: 'Evaluation notes saved and synced.',
        variant: 'success',
      });
    }
  };

  const handleConfirmInduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!approveApp) return;
    setApproveError('');

    if (!tempPassword || tempPassword.trim().length < 6) {
      setApproveError('Temporary password must be at least 6 characters.');
      return;
    }

    try {
      const batch = InternshipService.getBatchById(approveApp.batch_id);
      const res = await InternshipService.approveAndInductApplication({
        applicationId: approveApp.id,
        password: tempPassword,
        track: assignTrack,
        adminName: currentAdmin?.full_name || 'Foundation Administrator',
      });
      setInductedCreds({
        fullName: res.internee.full_name,
        email: res.internee.email,
        password: res.password,
        batchName: batch?.name || approveApp.batch_name || 'Internship Batch',
        track: res.internee.track,
      });
      if (detailApp?.id === approveApp.id) {
        setDetailApp(null);
      }
    } catch (err: any) {
      setApproveError(err?.message || 'Failed to induct internee.');
    }
  };

  const handleCopyCredentials = () => {
    if (!inductedCreds) return;
    const loginUrl = `${window.location.origin}/login`;
    const msg = [
      `Assalam-o-Alaikum ${inductedCreds.fullName}!`,
      `Congratulations! You have been selected for the MAQAM-E-JOUD Foundation Volunteer Internship Program.`,
      ``,
      `Batch: ${inductedCreds.batchName}`,
      `Assigned Track: ${inductedCreds.track}`,
      `Internee Portal: ${loginUrl}`,
      `Email: ${inductedCreds.email}`,
      `Temporary Password: ${inductedCreds.password}`,
      ``,
      `Please sign in to view your tasks, submit deliverables, and track live cohort rankings!`,
    ].join('\n');

    navigator.clipboard.writeText(msg);
    setCopiedCreds(true);
    setTimeout(() => setCopiedCreds(false), 3000);
  };

  const handleDelete = async (app: InternshipApplication) => {
    const ok = await confirm({
      title: 'Delete Internship Application',
      message: `Remove application ${app.reference_number} from ${app.full_name}?`,
      confirmText: 'Delete',
      variant: 'danger',
    });
    if (!ok) return;
    await InternshipService.deleteApplication(
      app.id,
      currentAdmin?.full_name || 'Foundation Administrator'
    );
  };

  const fieldLabelMap = useMemo(() => {
    const map: Record<string, string> = {};
    DEFAULT_INTERNSHIP_FORM_FIELDS.forEach((f) => {
      map[f.id] = f.label;
    });
    return map;
  }, []);

  return (
    <div className="space-y-6">
      <Header
        title="Internship Applicants & Induction"
        subtitle="Evaluate candidates and approve them to issue dedicated internee dashboard credentials"
        actionButton={
          <button
            onClick={() => navigate('/admin/internships')}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-gray-50 border border-gray-200 text-brand-navy text-xs font-semibold rounded-lg shadow-2xs cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Batches</span>
          </button>
        }
      />

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-brand-mutedGray absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, email, university, track, or reference..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-gray-50 border border-gray-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-gold/50"
          />
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
          <select
            value={batchFilter}
            onChange={(e) => setBatchFilter(e.target.value)}
            className="w-full sm:w-auto px-3 py-2 text-xs font-medium bg-gray-50 border border-gray-200 rounded-lg text-brand-navy focus:outline-none focus:ring-2 focus:ring-brand-gold/50"
          >
            <option value="all">All Batches</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="w-full sm:w-auto px-3 py-2 text-xs font-medium bg-gray-50 border border-gray-200 rounded-lg text-brand-navy focus:outline-none focus:ring-2 focus:ring-brand-gold/50"
          >
            <option value="all">All Statuses</option>
            {Object.entries(INTERNSHIP_APP_STATUS_META).map(([key, meta]) => (
              <option key={key} value={key}>
                {meta.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Applicants List */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-2xs overflow-hidden">
        {applications.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-2">
            <ClipboardList className="w-10 h-10 text-brand-gold mx-auto opacity-80" />
            <p className="text-sm font-bold text-brand-navy">No Internship Applications Yet</p>
            <p className="text-xs text-brand-mutedGray max-w-md mx-auto">
              Share your Internship Batch joining link to start receiving applications.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Cards View (< sm screens) */}
            <div className="sm:hidden divide-y divide-gray-100">
              {applications.map((app) => {
                const meta =
                  INTERNSHIP_APP_STATUS_META[app.status] || INTERNSHIP_APP_STATUS_META.new;
                return (
                  <div key={app.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[10px] font-mono text-brand-gold font-bold block">
                          {app.reference_number}
                        </span>
                        <p className="font-bold text-brand-navy text-sm truncate">
                          {app.full_name}
                        </p>
                        <p className="text-xs text-brand-mutedGray truncate">{app.email}</p>
                        <p className="text-[11px] text-brand-mutedGray">{app.phone}</p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 ${meta.bg} ${meta.text} ${meta.border}`}
                      >
                        {meta.label}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="bg-gray-50 p-2 rounded-lg">
                        <span className="text-[10px] text-brand-mutedGray block">Track</span>
                        <span className="font-medium text-brand-navy truncate block">
                          {app.preferred_track}
                        </span>
                      </div>
                      <div className="bg-gray-50 p-2 rounded-lg">
                        <span className="text-[10px] text-brand-mutedGray block">City / Uni</span>
                        <span className="font-medium text-brand-navy truncate block">
                          {app.city || app.university || '—'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        onClick={() => openDetailModal(app)}
                        className="flex-1 py-2 px-3 bg-white hover:bg-gray-50 border border-gray-200 text-brand-navy text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5 text-brand-gold" />
                        <span>View</span>
                      </button>
                      {app.status !== 'approved' && (
                        <button
                          onClick={() => openApproveModal(app)}
                          className="flex-1 py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>Approve</span>
                        </button>
                      )}
                      <button
                        onClick={() => handleDelete(app)}
                        className="p-2 text-rose-500 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg cursor-pointer shrink-0"
                        title="Delete application"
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
                  <th className="py-3 px-4">Candidate</th>
                  <th className="py-3 px-4">Batch &amp; Track</th>
                  <th className="py-3 px-4">University / City</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {applications.map((app) => {
                  const meta = INTERNSHIP_APP_STATUS_META[app.status] || INTERNSHIP_APP_STATUS_META.new;
                  return (
                    <tr key={app.id} className="hover:bg-brand-warmIvory/10">
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-brand-navy">{app.full_name}</p>
                        <p className="text-[11px] text-brand-mutedGray">
                          {app.email} &bull; {app.phone}
                        </p>
                        <span className="text-[10px] font-mono text-brand-gold font-semibold">
                          {app.reference_number}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-xs font-semibold text-brand-navy">
                          {app.batch_name || 'Batch'}
                        </p>
                        <span className="inline-block mt-0.5 px-2 py-0.5 rounded bg-brand-warmIvory/60 border border-brand-gold/30 text-[10px] font-medium text-brand-navy">
                          {app.preferred_track}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-brand-charcoal">
                        <p className="font-medium truncate max-w-[180px]">
                          {app.university || '—'}
                        </p>
                        <p className="text-[11px] text-brand-mutedGray">{app.city || ''}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${meta.bg} ${meta.text} ${meta.border}`}
                        >
                          {meta.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => openDetailModal(app)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-white hover:bg-gray-50 border border-gray-200 text-brand-navy rounded-lg cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5 text-brand-gold" />
                            <span>View</span>
                          </button>
                          {app.status !== 'approved' && (
                            <button
                              onClick={() => openApproveModal(app)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg cursor-pointer shadow-2xs"
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                              <span>Approve &amp; Induct</span>
                            </button>
                          )}
                          <button
                            onClick={() => handleDelete(app)}
                            className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                            title="Delete application"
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

      {/* Application Detail Modal */}
      {detailApp && (
        <div
          className="fixed inset-0 z-[100] bg-black/60 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          onClick={() => setDetailApp(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl border border-gray-100 my-auto max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between pb-3 border-b border-gray-100">
              <div>
                <span className="text-[11px] font-mono font-bold text-brand-gold">
                  {detailApp.reference_number}
                </span>
                <h3 className="text-lg font-bold text-brand-navy">{detailApp.full_name}</h3>
                <p className="text-xs text-brand-mutedGray">
                  {detailApp.email} &bull; {detailApp.phone} &bull; {detailApp.batch_name}
                </p>
              </div>
              <button
                onClick={() => setDetailApp(null)}
                className="text-gray-400 hover:text-gray-600 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Status & Quick Induct */}
            <div className="my-4 p-3 rounded-xl bg-gray-50 border border-gray-100 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-brand-navy">Review Status:</span>
                <select
                  value={detailApp.status}
                  onChange={(e) =>
                    handleStatusChange(detailApp, e.target.value as InternshipApplicationStatus)
                  }
                  className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-gray-300 bg-white text-brand-navy"
                >
                  {Object.entries(INTERNSHIP_APP_STATUS_META).map(([k, meta]) => (
                    <option key={k} value={k}>
                      {meta.label}
                    </option>
                  ))}
                </select>
              </div>

              {detailApp.status !== 'approved' && (
                <button
                  onClick={() => openApproveModal(detailApp)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-sm cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Approve &amp; Issue Credentials</span>
                </button>
              )}
            </div>

            {/* Answers */}
            <div className="space-y-2.5">
              {Object.entries(detailApp.answers || {}).map(([key, val]) => (
                <div key={key} className="p-3 rounded-xl border border-gray-100 bg-white">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-brand-mutedGray block mb-0.5">
                    {fieldLabelMap[key] || key.replace(/^f_/, '').replace(/_/g, ' ')}
                  </span>
                  <p className="text-xs text-brand-charcoal whitespace-pre-wrap break-words">
                    {Array.isArray(val) ? val.join(', ') : String(val || '—')}
                  </p>
                </div>
              ))}
            </div>

            {/* Internal Evaluator Notes */}
            <div className="mt-4 pt-4 border-t border-gray-100 space-y-2">
              <label className="text-xs font-bold text-brand-navy block">
                Interview / Evaluator Notes
              </label>
              <textarea
                rows={2}
                placeholder="Add interview impression, recommended track, or selection remarks..."
                value={reviewerNotes}
                onChange={(e) => setReviewerNotes(e.target.value)}
                className="w-full p-2.5 text-xs rounded-xl border border-gray-300 focus:ring-2 focus:ring-brand-gold focus:outline-none"
              />
              <div className="flex justify-end">
                <button
                  onClick={handleSaveNotes}
                  className="px-4 py-1.5 bg-brand-navy hover:bg-brand-darkNavy text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Save Notes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Approve & Issue Internee Credentials Modal */}
      {approveApp && (
        <div
          className="fixed inset-0 z-[110] bg-black/60 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          onClick={() => setApproveApp(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-gray-100 my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-brand-navy">
                    {inductedCreds ? 'Internee Inducted!' : 'Approve & Issue Credentials'}
                  </h3>
                  <p className="text-xs text-brand-mutedGray">{approveApp.full_name}</p>
                </div>
              </div>
              <button
                onClick={() => setApproveApp(null)}
                className="text-gray-400 hover:text-gray-600 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {approveError && (
              <div className="mt-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{approveError}</span>
              </div>
            )}

            {inductedCreds ? (
              <div className="mt-4 space-y-4">
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-3">
                  <div className="flex items-center gap-2 text-emerald-800 font-bold text-xs">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Dashboard Access Created &amp; Synced</span>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-emerald-200 font-mono text-xs text-brand-navy space-y-1.5 break-all">
                    <p>
                      <strong>Portal:</strong> {window.location.origin}/login
                    </p>
                    <p>
                      <strong>Batch:</strong> {inductedCreds.batchName}
                    </p>
                    <p>
                      <strong>Track:</strong> {inductedCreds.track}
                    </p>
                    <p>
                      <strong>Email:</strong> {inductedCreds.email}
                    </p>
                    <p>
                      <strong>Password:</strong>{' '}
                      <span className="bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 font-bold">
                        {inductedCreds.password}
                      </span>
                    </p>
                  </div>
                  <button
                    onClick={handleCopyCredentials}
                    className="w-full py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {copiedCreds ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Copied Welcome Kit!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>Copy Welcome Kit &amp; Credentials</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex justify-end">
                  <button
                    onClick={() => setApproveApp(null)}
                    className="px-4 py-2 bg-brand-navy text-white text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleConfirmInduct} className="mt-4 space-y-3.5">
                <div className="p-3 rounded-xl bg-gray-50 border border-gray-100 text-xs space-y-1">
                  <p>
                    <strong>Email:</strong> {approveApp.email}
                  </p>
                  <p>
                    <strong>University:</strong> {approveApp.university || 'Not specified'}
                  </p>
                </div>

                <div>
                  <label className="text-xs font-semibold text-brand-navy block mb-1">
                    Assigned Internship Track
                  </label>
                  <select
                    value={assignTrack}
                    onChange={(e) => setAssignTrack(e.target.value)}
                    className="w-full text-xs sm:text-sm p-2.5 rounded-lg border border-gray-300 bg-white focus:ring-2 focus:ring-brand-gold focus:outline-none"
                  >
                    {INTERNSHIP_TRACKS.map((tr) => (
                      <option key={tr} value={tr}>
                        {tr}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-brand-navy">
                      Temporary Dashboard Password <span className="text-rose-500">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setTempPassword(InternshipService.generateTempPassword(approveApp.full_name))
                      }
                      className="text-[11px] text-brand-gold hover:underline font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>Regenerate</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    value={tempPassword}
                    onChange={(e) => setTempPassword(e.target.value)}
                    className="w-full text-xs sm:text-sm p-2.5 rounded-lg border border-gray-300 font-mono focus:ring-2 focus:ring-brand-gold focus:outline-none"
                  />
                </div>

                <div className="pt-3 border-t border-gray-100 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setApproveApp(null)}
                    className="px-4 py-2 text-xs font-semibold text-gray-600 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm cursor-pointer"
                  >
                    Approve &amp; Induct into Batch
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

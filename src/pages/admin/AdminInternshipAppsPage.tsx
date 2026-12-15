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
  Mail,
  Phone,
  MapPin,
  ExternalLink,
  Calendar,
  User,
  GraduationCap,
  Briefcase,
  Heart,
  FileText,
  MessageSquare,
} from 'lucide-react';
import { Header } from '../../components/layout/Header';
import { InternshipService } from '../../lib/internshipStorage';
import { StorageService } from '../../lib/storage';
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
  const [detailTab, setDetailTab] = useState<'profile' | 'notes'>('profile');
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
  const [copiedAppId, setCopiedAppId] = useState<string | null>(null);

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
    setDetailTab('profile');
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

  const handleCopyApplicantCredentials = (app: InternshipApplication) => {
    const internee = app.approved_internee_id
      ? InternshipService.getInterneeById(app.approved_internee_id)
      : InternshipService.getInternees(app.batch_id).find(
          (i) => i.email.toLowerCase() === app.email.toLowerCase()
        );
    const pw = StorageService.getUserPassword(app.email);
    const loginUrl = `${window.location.origin}/login`;
    const batchName = app.batch_name || 'Internship Batch';
    const track = internee?.track || app.preferred_track || 'Volunteer Internship';

    const msg = [
      `Assalam-o-Alaikum ${app.full_name}!`,
      `Congratulations! You have been selected for the MAQAM-E-JOUD Foundation Volunteer Internship Program.`,
      ``,
      `Batch: ${batchName}`,
      `Assigned Track: ${track}`,
      `Internee Portal: ${loginUrl}`,
      `Email: ${app.email}`,
      `Password: ${pw}`,
      ``,
      `Please sign in to view your tasks, submit deliverables, and track live cohort rankings!`,
    ].join('\n');

    navigator.clipboard.writeText(msg);
    setCopiedAppId(app.id);
    setTimeout(() => setCopiedAppId(null), 2500);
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
                      {app.status !== 'approved' ? (
                        <button
                          onClick={() => openApproveModal(app)}
                          className="flex-1 py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>Approve</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => handleCopyApplicantCredentials(app)}
                          className="flex-1 py-2 px-3 bg-brand-warmIvory/70 hover:bg-brand-warmIvory border border-brand-gold/40 text-brand-navy text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          {copiedAppId === app.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              <span className="text-emerald-700">Copied!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5 text-brand-gold" />
                              <span>Credentials</span>
                            </>
                          )}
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
                          {app.status !== 'approved' ? (
                            <button
                              onClick={() => openApproveModal(app)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg cursor-pointer shadow-2xs"
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                              <span>Approve &amp; Induct</span>
                            </button>
                          ) : (
                            <button
                              onClick={() => handleCopyApplicantCredentials(app)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-brand-warmIvory/70 hover:bg-brand-warmIvory border border-brand-gold/40 text-brand-navy rounded-lg cursor-pointer shadow-2xs"
                            >
                              {copiedAppId === app.id ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                  <span className="text-emerald-700">Copied!</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5 text-brand-gold" />
                                  <span>Copy Credentials</span>
                                </>
                              )}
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

      {/* Application Detail Modal (Matches Volunteer Application Profile View) */}
      {detailApp && (() => {
        const answers = detailApp.answers || {};
        const statusMeta =
          INTERNSHIP_APP_STATUS_META[detailApp.status] || INTERNSHIP_APP_STATUS_META.new;
        const cleanPhone = (detailApp.phone || '').replace(/[^0-9]/g, '');
        const waUrl = cleanPhone
          ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
              `Assalamu Alaikum ${detailApp.full_name}, this is ${
                currentAdmin?.full_name || 'the team'
              } from MAQAM-E-JOUD Foundation regarding your Volunteer Internship application (Ref: ${
                detailApp.reference_number
              }).`
            )}`
          : '#';
        const telUrl = detailApp.phone ? `tel:${detailApp.phone}` : '#';
        const mailUrl = detailApp.email
          ? `mailto:${detailApp.email}?subject=${encodeURIComponent(
              `MAQAM-E-JOUD Foundation — Internship Application ${detailApp.reference_number}`
            )}`
          : '#';

        const knownIds = new Set(DEFAULT_INTERNSHIP_FORM_FIELDS.map((f) => f.id));
        const extraEntries = Object.entries(answers).filter(([k]) => !knownIds.has(k));

        const sections: {
          title: string;
          icon: React.ComponentType<any>;
          items: { id: string; label: string; value: any }[];
        }[] = [];

        const sectionIcon = (secTitle: string) => {
          if (secTitle.startsWith('1.')) return User;
          if (secTitle.startsWith('2.')) return GraduationCap;
          if (secTitle.startsWith('3.')) return Briefcase;
          if (secTitle.startsWith('4.')) return Heart;
          return CheckCircle2;
        };

        DEFAULT_INTERNSHIP_FORM_FIELDS.forEach((f) => {
          if (answers[f.id] === undefined || answers[f.id] === '') return;
          const secTitle = f.section || 'Details';
          let sec = sections.find((s) => s.title === secTitle);
          if (!sec) {
            sec = { title: secTitle, icon: sectionIcon(secTitle), items: [] };
            sections.push(sec);
          }
          sec.items.push({ id: f.id, label: f.label, value: answers[f.id] });
        });

        return (
          <div
            className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
            onClick={() => setDetailApp(null)}
          >
            <div
              className="bg-white rounded-2xl max-w-3xl w-full max-h-[95vh] sm:max-h-[92vh] flex flex-col shadow-2xl border border-gray-100 animate-in fade-in zoom-in-95 my-auto"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header Bar (Matches Volunteer ApplicationDetailModal) */}
              <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-gray-100 flex items-center justify-between bg-brand-navy text-white rounded-t-2xl gap-2">
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-brand-gold/20 border border-brand-gold/40 flex items-center justify-center text-brand-gold font-bold text-xs sm:text-sm shrink-0">
                    {detailApp.full_name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                      <h2 className="text-sm sm:text-lg font-bold text-white tracking-tight truncate">
                        {detailApp.full_name}
                      </h2>
                      <span className="text-[10px] sm:text-[11px] font-mono text-brand-lightGold bg-white/10 px-1.5 py-0.5 rounded shrink-0">
                        {detailApp.reference_number}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-300 truncate">
                      {detailApp.batch_name} &bull; {detailApp.preferred_track} &bull; Submitted{' '}
                      {new Date(detailApp.submitted_at).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                  <button
                    onClick={async () => {
                      const target = detailApp;
                      await handleDelete(target);
                      if (!InternshipService.getApplications().some((a) => a.id === target.id)) {
                        setDetailApp(null);
                      }
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 sm:px-3 bg-rose-600/90 hover:bg-rose-600 text-white rounded-lg text-xs font-semibold transition-colors shadow-sm cursor-pointer"
                    title="Delete Application"
                  >
                    <Trash2 className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden sm:inline">Delete</span>
                  </button>

                  {detailApp.status === 'approved' ? (
                    <button
                      onClick={() => handleCopyApplicantCredentials(detailApp)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 sm:px-3 bg-brand-gold text-brand-navy rounded-lg text-xs font-semibold hover:bg-brand-lightGold transition-colors shadow-sm cursor-pointer"
                      title="Copy Internee Portal Credentials"
                    >
                      {copiedAppId === detailApp.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 shrink-0" />
                          <span>Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 shrink-0" />
                          <span className="hidden xs:inline sm:inline">Copy Credentials</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <button
                      onClick={() => openApproveModal(detailApp)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 sm:px-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold transition-colors shadow-sm cursor-pointer"
                      title="Approve & Issue Credentials"
                    >
                      <UserPlus className="w-3.5 h-3.5 shrink-0" />
                      <span className="hidden xs:inline sm:inline">Approve</span>
                    </button>
                  )}

                  <button
                    onClick={() => setDetailApp(null)}
                    className="p-1.5 text-gray-400 hover:text-white rounded-lg transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Action / Contact Strip */}
              <div className="bg-brand-warmIvory/30 px-4 sm:px-6 py-2.5 sm:py-3 border-b border-gray-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-semibold text-brand-navy">Status:</span>
                  <select
                    value={detailApp.status}
                    onChange={(e) =>
                      handleStatusChange(detailApp, e.target.value as InternshipApplicationStatus)
                    }
                    className="text-xs font-semibold bg-white border border-gray-300 text-brand-navy rounded-lg px-2.5 py-1.5 focus:ring-2 focus:ring-brand-gold focus:outline-none shadow-2xs cursor-pointer"
                  >
                    {Object.entries(INTERNSHIP_APP_STATUS_META).map(([k, meta]) => (
                      <option key={k} value={k}>
                        {meta.label}
                      </option>
                    ))}
                  </select>
                  <span
                    className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold border ${statusMeta.bg} ${statusMeta.text} ${statusMeta.border}`}
                  >
                    {statusMeta.label}
                  </span>
                </div>

                {/* Contact Direct Actions */}
                <div className="flex items-center gap-1.5 self-end sm:self-auto flex-wrap">
                  {detailApp.phone && (
                    <a
                      href={telUrl}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-gray-200 text-brand-navy hover:border-brand-gold text-xs font-medium rounded-lg transition-colors shadow-2xs"
                    >
                      <Phone className="w-3.5 h-3.5 text-blue-600" />
                      <span>Call</span>
                    </a>
                  )}
                  {cleanPhone && (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 border border-emerald-200 text-emerald-800 hover:bg-emerald-100 text-xs font-medium rounded-lg transition-colors shadow-2xs"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                      <span>WhatsApp</span>
                    </a>
                  )}
                  {detailApp.email && (
                    <a
                      href={mailUrl}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-gray-200 text-brand-navy hover:border-brand-gold text-xs font-medium rounded-lg transition-colors shadow-2xs"
                    >
                      <Mail className="w-3.5 h-3.5 text-purple-600" />
                      <span>Email</span>
                    </a>
                  )}
                </div>
              </div>

              {/* Navigation Tabs */}
              <div className="flex border-b border-gray-100 px-3 sm:px-6 bg-white overflow-x-auto whitespace-nowrap">
                <button
                  onClick={() => setDetailTab('profile')}
                  className={`py-2.5 sm:py-3 px-3 sm:px-4 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer ${
                    detailTab === 'profile'
                      ? 'border-brand-navy text-brand-navy'
                      : 'border-transparent text-brand-mutedGray hover:text-brand-navy'
                  }`}
                >
                  <User className="w-3.5 h-3.5" />
                  <span>Profile</span>
                </button>
                <button
                  onClick={() => setDetailTab('notes')}
                  className={`py-2.5 sm:py-3 px-3 sm:px-4 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer ${
                    detailTab === 'notes'
                      ? 'border-brand-navy text-brand-navy'
                      : 'border-transparent text-brand-mutedGray hover:text-brand-navy'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Notes</span>
                </button>
              </div>

              {/* Tab Body */}
              <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-6">
                {detailTab === 'profile' ? (
                  <div className="space-y-6">
                    {sections.map((sec) => {
                      const SecIcon = sec.icon;
                      return (
                        <div key={sec.title}>
                          <h4 className="text-xs font-bold uppercase tracking-wider text-brand-navy border-b pb-1.5 border-brand-warmIvory mb-3 flex items-center gap-2">
                            <SecIcon className="w-3.5 h-3.5 text-brand-gold" />
                            <span>{sec.title}</span>
                          </h4>

                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                            {sec.items.map((item) => {
                              const isArray = Array.isArray(item.value);
                              const isLong =
                                isArray ||
                                item.id === 'f_motivation' ||
                                item.id === 'f_contribution_vision' ||
                                item.id === 'f_experience_details' ||
                                item.id === 'f_email' ||
                                String(item.value).length > 48;
                              const isPortfolio =
                                item.id === 'f_portfolio' && String(item.value).trim();
                              const isDecl = item.id === 'f_declarations' && isArray;

                              return (
                                <div
                                  key={item.id}
                                  className={`bg-gray-50/70 p-3 rounded-lg border border-gray-100 ${
                                    isLong ? 'sm:col-span-2 md:col-span-3' : ''
                                  }`}
                                >
                                  <span className="text-[11px] text-brand-mutedGray block mb-1">
                                    {item.label}
                                  </span>

                                  {isDecl ? (
                                    <div className="space-y-1">
                                      {(item.value as string[]).map((stmt, i) => (
                                        <div
                                          key={i}
                                          className="flex items-start gap-1.5 text-xs text-emerald-800"
                                        >
                                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                          <span>{stmt}</span>
                                        </div>
                                      ))}
                                    </div>
                                  ) : isArray ? (
                                    <div className="flex flex-wrap gap-1.5 mt-0.5">
                                      {(item.value as string[]).map((chip, i) => (
                                        <span
                                          key={i}
                                          className="px-2 py-0.5 bg-brand-warmIvory/60 border border-brand-gold/30 text-brand-navy text-[11px] rounded-md font-medium"
                                        >
                                          {chip}
                                        </span>
                                      ))}
                                    </div>
                                  ) : isPortfolio ? (
                                    <a
                                      href={
                                        String(item.value).startsWith('http')
                                          ? String(item.value)
                                          : `https://${String(item.value)}`
                                      }
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-blue-700 hover:underline break-all"
                                    >
                                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                                      <span>{String(item.value)}</span>
                                    </a>
                                  ) : (
                                    <p className="text-xs sm:text-sm font-semibold text-brand-navy whitespace-pre-line break-words">
                                      {String(item.value || '—')}
                                    </p>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}

                    {extraEntries.length > 0 && (
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-brand-navy border-b pb-1.5 border-brand-warmIvory mb-3">
                          Additional Responses
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {extraEntries.map(([key, val]) => (
                            <div
                              key={key}
                              className="bg-gray-50/70 p-3 rounded-lg border border-gray-100"
                            >
                              <span className="text-[11px] text-brand-mutedGray block mb-0.5">
                                {fieldLabelMap[key] || key.replace(/^f_/, '').replace(/_/g, ' ')}
                              </span>
                              <p className="text-xs sm:text-sm font-semibold text-brand-navy break-words">
                                {Array.isArray(val) ? val.join(', ') : String(val || '—')}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <label className="text-xs font-bold text-brand-navy block">
                      Interview / Evaluator Notes
                    </label>
                    <textarea
                      rows={4}
                      placeholder="Add interview impression, recommended track, or selection remarks..."
                      value={reviewerNotes}
                      onChange={(e) => setReviewerNotes(e.target.value)}
                      className="w-full p-3 text-xs sm:text-sm rounded-xl border border-gray-300 focus:ring-2 focus:ring-brand-gold focus:outline-none"
                    />
                    <div className="flex justify-end">
                      <button
                        onClick={handleSaveNotes}
                        className="px-4 py-2 bg-brand-navy hover:bg-brand-darkNavy text-white text-xs font-semibold rounded-lg cursor-pointer"
                      >
                        Save Notes
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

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

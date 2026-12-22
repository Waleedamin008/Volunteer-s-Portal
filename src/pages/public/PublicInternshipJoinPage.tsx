import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Shield,
  Loader2,
  GraduationCap,
  Calendar,
  Clock,
  ArrowRight,
  Users,
  MessageCircle,
  ExternalLink,
} from 'lucide-react';
import { CloudSyncService } from '../../lib/cloudSync';
import { InternshipService } from '../../lib/internshipStorage';
import {
  DEFAULT_INTERNSHIP_FORM_FIELDS,
  INTERNSHIP_JOIN_BASE_PATH,
  INTERNSHIP_WHATSAPP_GROUP_URL,
} from '../../lib/constants';
import { DynamicFormRenderer } from '../../components/forms/DynamicFormRenderer';
import { Logo } from '../../components/brand/Logo';
import { InternshipBatch } from '../../types';

export const PublicInternshipJoinPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();

  const [isLoading, setIsLoading] = useState(true);
  const [batch, setBatch] = useState<InternshipBatch | null>(null);
  const [openBatches, setOpenBatches] = useState<InternshipBatch[]>([]);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [submittedName, setSubmittedName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!batch?.application_deadline) return;
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [batch?.application_deadline]);

  useEffect(() => {
    let isMounted = true;

    async function load() {
      setIsLoading(true);
      await CloudSyncService.pullAllFromCloud();
      if (!isMounted) return;

      const allBatches = InternshipService.getBatches();
      const open = allBatches.filter((b) => b.status === 'active' || b.status === 'upcoming');
      setOpenBatches(open);

      if (slug) {
        const found = InternshipService.getBatchBySlug(slug) || null;
        setBatch(found);
      } else {
        setBatch(null);
      }
      setIsLoading(false);
    }

    load();
    return () => {
      isMounted = false;
    };
  }, [slug]);

  const handleSubmit = async (formData: Record<string, any>) => {
    if (isSubmitting || !batch) return;
    setIsSubmitting(true);
    setErrorMsg('');

    try {
      const res = await InternshipService.submitApplication({
        batch_slug: batch.slug,
        answers: formData,
      });
      setSubmittedRef(res.application.reference_number);
      setSubmittedName(res.application.full_name);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to submit application. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyRef = () => {
    if (!submittedRef) return;
    navigator.clipboard.writeText(submittedRef);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-brand-ivoryBg flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-2xl max-w-md w-full text-center shadow-lg border border-gray-100 space-y-4">
          <Logo size="lg" variant="emblem" theme="light" className="mx-auto" />
          <div className="flex items-center justify-center gap-2 text-brand-navy">
            <Loader2 className="w-5 h-5 animate-spin text-brand-gold" />
            <span className="text-sm font-semibold">Loading Volunteer Internship Portal...</span>
          </div>
        </div>
      </div>
    );
  }

  // Directory mode when visiting /internship/join without a specific batch slug
  if (!slug) {
    return (
      <div className="min-h-screen bg-brand-ivoryBg py-10 px-4 sm:px-6 flex flex-col items-center">
        <div className="w-full max-w-3xl space-y-6">
          <div className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden">
            <div className="h-2 bg-gradient-to-r from-brand-gold via-brand-lightGold to-brand-gold" />
            <div className="p-6 sm:p-10 text-center space-y-3">
              <Logo size="lg" variant="emblem" theme="light" className="mx-auto" />
              <span className="font-urdu text-xl text-brand-gold font-bold block">
                مقامِ جود فاؤنڈیشن
              </span>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-warmIvory/70 border border-brand-gold/30 text-xs font-semibold text-brand-navy">
                <GraduationCap className="w-3.5 h-3.5 text-brand-gold" />
                <span>Volunteer Internship Program</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-brand-navy tracking-tight">
                Join an Active Internship Cohort
              </h1>
              <p className="text-xs sm:text-sm text-brand-mutedGray max-w-xl mx-auto leading-relaxed">
                Serve humanity while developing real-world leadership, fundraising, media, and field operations skills. Selected fellows receive dedicated dashboard access, live progress tracking, rankings, and verified certificates.
              </p>
            </div>
          </div>

          {openBatches.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 text-center border border-gray-200 shadow-sm space-y-3">
              <AlertCircle className="w-10 h-10 text-amber-500 mx-auto" />
              <h2 className="text-lg font-bold text-brand-navy">No Open Internship Batches Right Now</h2>
              <p className="text-xs text-brand-mutedGray max-w-md mx-auto">
                Admissions for our next Volunteer Internship Cohort will open soon. Please check back later or apply through a specific batch invitation link.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {openBatches.map((b) => {
                const count = InternshipService.getInternees(b.id).length;
                return (
                  <div
                    key={b.id}
                    className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm hover:border-brand-gold/50 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {b.status === 'active' ? 'Admissions Open' : 'Upcoming Batch'}
                        </span>
                        <span className="text-xs text-brand-mutedGray flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-brand-gold" />
                          {new Date(b.start_date).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                          })}{' '}
                          –{' '}
                          {new Date(b.end_date).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </span>
                        {b.max_seats && (
                          <span className="text-xs text-brand-mutedGray flex items-center gap-1">
                            <Users className="w-3.5 h-3.5 text-brand-gold" />
                            {count}/{b.max_seats} Seats Filled
                          </span>
                        )}
                      </div>
                      <h3 className="text-lg font-bold text-brand-navy">{b.name}</h3>
                      <p className="text-xs text-brand-mutedGray leading-relaxed max-w-xl">
                        {b.description}
                      </p>
                    </div>
                    <button
                      onClick={() => navigate(`${INTERNSHIP_JOIN_BASE_PATH}/${b.slug}`)}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-brand-navy hover:bg-brand-darkNavy text-white text-xs font-bold shadow-sm transition-colors cursor-pointer shrink-0"
                    >
                      <span>Apply for This Batch</span>
                      <ArrowRight className="w-4 h-4 text-brand-gold" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <footer className="text-center text-xs text-brand-mutedGray pt-4">
            MAQAM-E-JOUD Foundation &bull; Volunteer Internship Program
          </footer>
        </div>
      </div>
    );
  }

  // Invalid slug
  if (!batch) {
    return (
      <div className="min-h-screen bg-brand-ivoryBg flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-2xl max-w-md w-full text-center shadow-lg border border-gray-100 space-y-3">
          <Logo size="lg" variant="emblem" theme="light" className="mx-auto mb-2" />
          <AlertCircle className="w-10 h-10 text-amber-500 mx-auto" />
          <h2 className="text-lg font-bold text-brand-navy">Internship Batch Not Found</h2>
          <p className="text-xs text-brand-mutedGray">
            The internship link <code>"{slug}"</code> is invalid or has been removed.
          </p>
          <button
            onClick={() => navigate(INTERNSHIP_JOIN_BASE_PATH)}
            className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 bg-brand-navy text-white text-xs font-semibold rounded-lg cursor-pointer"
          >
            <span>View Open Internship Batches</span>
          </button>
        </div>
      </div>
    );
  }

  // Closed batch or deadline reached
  const deadlineMs = batch.application_deadline
    ? new Date(batch.application_deadline).getTime()
    : null;
  const isDeadlinePassed = Boolean(deadlineMs && !Number.isNaN(deadlineMs) && nowMs >= deadlineMs);

  if (batch.status === 'completed' || batch.status === 'archived' || isDeadlinePassed) {
    return (
      <div className="min-h-screen bg-brand-ivoryBg flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-2xl max-w-md w-full text-center shadow-lg border border-gray-100 space-y-3">
          <Logo size="lg" variant="emblem" theme="light" className="mx-auto mb-2" />
          <AlertCircle className="w-10 h-10 text-amber-500 mx-auto" />
          <h2 className="text-lg font-bold text-brand-navy">Applications Closed</h2>
          <p className="text-xs text-brand-mutedGray leading-relaxed">
            {isDeadlinePassed
              ? `The application deadline for ${batch.name} has passed and submissions are now closed.`
              : `Admissions for ${batch.name} are currently closed. Selected fellows can sign in through the portal to view tasks and rankings.`}
          </p>
        </div>
      </div>
    );
  }

  const hasCustomOrUpdatedFields = Boolean(
    batch.form_customized || batch.form_fields?.some((f) => f.id === 'f_declarations')
  );

  const formConfig = {
    title: batch.form_title || `${batch.name} — 3-Month Digital Volunteer Internship`,
    description:
      batch.form_description ||
      batch.description ||
      'Apply to join MAQAM-E-JOUD Foundation 3-Month Volunteer Internship Program.',
    submit_button_text: 'Submit Internship Application',
    fields:
      hasCustomOrUpdatedFields && batch.form_fields && batch.form_fields.length > 0
        ? batch.form_fields
        : DEFAULT_INTERNSHIP_FORM_FIELDS,
  };

  // Compute remaining countdown parts if deadline is active
  const remainingMs = deadlineMs && deadlineMs > nowMs ? deadlineMs - nowMs : 0;
  const totalSec = Math.floor(remainingMs / 1000);
  const daysLeft = Math.floor(totalSec / 86400);
  const hoursLeft = Math.floor((totalSec % 86400) / 3600);
  const minsLeft = Math.floor((totalSec % 3600) / 60);
  const secsLeft = totalSec % 60;
  const pad2 = (n: number) => String(n).padStart(2, '0');
  const isUrgent = remainingMs > 0 && remainingMs < 24 * 3600 * 1000;

  return (
    <div className="min-h-screen bg-brand-ivoryBg py-4 sm:py-8 px-3 sm:px-6 flex flex-col items-center">
      <div className="w-full max-w-2xl bg-white rounded-2xl sm:rounded-3xl shadow-xl border border-gray-100 overflow-hidden">
        <div className="h-2 bg-gradient-to-r from-brand-gold via-brand-lightGold to-brand-gold" />

        <div className="p-4 sm:p-10">
          {submittedRef ? (
            <div className="text-center py-6 space-y-6 animate-in fade-in zoom-in-95">
              <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto shadow-sm">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div>
                <span className="font-urdu text-xl text-brand-gold block mb-1">
                  مقامِ جود فاؤنڈیشن
                </span>
                <h2 className="text-2xl font-bold text-brand-navy">
                  Internship Application Received!
                </h2>
                <p className="text-xs sm:text-sm text-brand-mutedGray mt-2 max-w-md mx-auto">
                  Thank you, <strong>{submittedName}</strong>. Your application for{' '}
                  <strong>{batch.name}</strong> has been logged for evaluation.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-brand-warmIvory/30 border border-brand-gold/40 max-w-sm mx-auto text-center space-y-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-brand-mutedGray block">
                  Internship Reference ID
                </span>
                <div className="flex items-center justify-center gap-2">
                  <span className="text-xl font-mono font-bold text-brand-navy">
                    {submittedRef}
                  </span>
                  <button
                    onClick={handleCopyRef}
                    className="p-1.5 rounded-md hover:bg-brand-gold/20 text-brand-navy transition-colors cursor-pointer"
                    title="Copy Reference Number"
                  >
                    {copied ? (
                      <Check className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Copy className="w-4 h-4 text-brand-gold" />
                    )}
                  </button>
                </div>
                <p className="text-[10px] text-brand-mutedGray">
                  Save this ID for your interview &amp; onboarding status.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 max-w-md mx-auto text-center space-y-3 shadow-2xs">
                <div className="flex items-center justify-center gap-2 text-emerald-900 font-bold text-xs sm:text-sm">
                  <MessageCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Join Official Internship WhatsApp Group</span>
                </div>
                <p className="text-[11px] text-emerald-800 leading-relaxed">
                  Join our official WhatsApp community for orientation updates, announcements, and onboarding instructions.
                </p>
                <a
                  href={INTERNSHIP_WHATSAPP_GROUP_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold rounded-xl shadow-sm transition-colors"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>Join WhatsApp Group</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-90" />
                </a>
              </div>

              <div className="p-4 rounded-xl bg-gray-50 border border-gray-100 max-w-md mx-auto text-xs text-brand-charcoal text-left space-y-1.5">
                <div className="flex items-center gap-2 text-brand-navy font-semibold">
                  <Shield className="w-4 h-4 text-brand-gold" />
                  <span>Selection &amp; Internee Dashboard Access</span>
                </div>
                <p className="text-[11px] text-brand-mutedGray leading-relaxed">
                  Once our selection panel approves your application into <strong>{batch.name}</strong>, you will receive your dedicated <strong>Internee Portal login credentials</strong> via WhatsApp/Email to access tasks, live rankings, and certificates.
                </p>
              </div>

              <div className="pt-2">
                <button
                  onClick={() => {
                    setSubmittedRef(null);
                    setSubmittedName('');
                  }}
                  className="px-6 py-2.5 rounded-xl border border-gray-300 text-brand-navy hover:bg-gray-50 text-xs font-semibold transition-colors cursor-pointer"
                >
                  Submit Another Application
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Live Closing Countdown Timer on Top of Form */}
              {remainingMs > 0 && batch.application_deadline && (
                <div
                  className={`mb-6 p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    isUrgent
                      ? 'bg-rose-50 border-rose-200 text-rose-950'
                      : 'bg-brand-navy text-white border-brand-gold/40'
                  }`}
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider">
                      <Clock
                        className={`w-3.5 h-3.5 ${
                          isUrgent ? 'text-rose-600 animate-pulse' : 'text-brand-gold'
                        }`}
                      />
                      <span>Applications Closing Countdown</span>
                    </div>
                    <p
                      className={`text-[11px] ${
                        isUrgent ? 'text-rose-700' : 'text-brand-lightGold'
                      }`}
                    >
                      Link closes on{' '}
                      {new Date(batch.application_deadline!).toLocaleString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>

                  <div className="grid grid-cols-4 sm:flex items-center gap-1.5 font-mono w-full sm:w-auto">
                    {[
                      { label: 'D', val: pad2(daysLeft) },
                      { label: 'H', val: pad2(hoursLeft) },
                      { label: 'M', val: pad2(minsLeft) },
                      { label: 'S', val: pad2(secsLeft) },
                    ].map((unit) => (
                      <div
                        key={unit.label}
                        className={`px-2 sm:px-2.5 py-1.5 rounded-lg text-center sm:min-w-[44px] ${
                          isUrgent
                            ? 'bg-white border border-rose-200 text-rose-800'
                            : 'bg-white/10 border border-white/15 text-white'
                        }`}
                      >
                        <span className="text-sm font-bold block leading-none">{unit.val}</span>
                        <span className="text-[9px] uppercase opacity-75">{unit.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="mb-6 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <DynamicFormRenderer
                formConfig={formConfig}
                teamName={`Internship Cohort: ${batch.name}`}
                onSubmit={handleSubmit}
                isSubmitting={isSubmitting}
              />
            </>
          )}
        </div>
      </div>

      <footer className="mt-8 text-center text-xs text-brand-mutedGray space-y-1">
        <p className="font-medium text-brand-navy">
          MAQAM-E-JOUD Foundation &bull; Volunteer Internship Program
        </p>
        <p className="text-[11px]">
          Serving Humanity with Compassion, Dignity &amp; Excellence
        </p>
      </footer>
    </div>
  );
};

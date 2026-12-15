import React, { useState, useEffect, useMemo } from 'react';
import { Award, Trophy, Sparkles, Download, Lock, CheckCircle2 } from 'lucide-react';
import { Header } from '../../components/layout/Header';
import { useAuth } from '../../context/AuthContext';
import { InternshipService } from '../../lib/internshipStorage';
import { generateInternshipCertificatePDF } from '../../lib/pdfGenerator';

const ALL_MILESTONE_BADGES = [
  { name: 'First Milestone', desc: 'Completed your first graded internship task.' },
  { name: 'Punctual Pro', desc: '100% on-time submission rate across at least 3 tasks.' },
  { name: 'High Quality', desc: 'Maintained 90%+ average score across at least 3 tasks.' },
  { name: 'Bonus Achiever', desc: 'Completed an extra-credit stretch challenge.' },
  { name: '100% Complete', desc: 'Earned full core points across all assigned tasks.' },
];

export const InterneeAchievementsPage: React.FC = () => {
  const { interneeProfile, activeBatch } = useAuth();
  const [, setSyncTick] = useState(0);

  useEffect(() => {
    const handleSync = () => setSyncTick((v) => v + 1);
    window.addEventListener('mj_data_synced', handleSync);
    return () => window.removeEventListener('mj_data_synced', handleSync);
  }, []);

  const leaderboard = useMemo(
    () => (activeBatch ? InternshipService.getBatchLeaderboard(activeBatch.id) : []),
    [activeBatch]
  );

  const mySummary = useMemo(
    () => leaderboard.find((s) => s.internee.id === interneeProfile?.id),
    [leaderboard, interneeProfile]
  );

  const { overallToppers, categoryAchievers } = useMemo(
    () =>
      activeBatch
        ? InternshipService.getBatchToppersAndAchievers(activeBatch.id)
        : { overallToppers: [], categoryAchievers: [] },
    [activeBatch, leaderboard]
  );

  if (!interneeProfile || !activeBatch || !mySummary) {
    return (
      <div className="space-y-6">
        <Header title="Toppers, Badges & Certificates" subtitle="Hall of Fame & credentials" />
        <div className="bg-white rounded-xl p-8 text-center border border-gray-200 text-xs text-brand-mutedGray">
          No active internship record found.
        </div>
      </div>
    );
  }

  const maskName = (fullName: string, rank: number, isSelf: boolean) => {
    if (isSelf || activeBatch.leaderboard_visibility === 'full_names') return fullName;
    if (activeBatch.leaderboard_visibility === 'top_10' && rank <= 10) return fullName;
    const parts = fullName.trim().split(/\s+/);
    if (parts.length === 1) return parts[0];
    return `${parts[0]} ${parts[1][0]}.`;
  };

  const myHonors = categoryAchievers
    .filter((a) => a.winner.internee.id === interneeProfile.id)
    .map((a) => a.awardTitle);

  const canDownloadCert =
    Boolean(interneeProfile.certificate_unlocked) ||
    (activeBatch.status === 'completed' &&
      mySummary.progressPercent >= activeBatch.min_certificate_progress);

  return (
    <div className="space-y-6">
      <Header
        title="Batch Toppers, Badges & Certificate"
        subtitle="Track earned milestones, category high achievers, and download your official certificate"
      />

      {/* Official PDF Certificate Card */}
      <div className="bg-brand-navy text-white rounded-2xl p-6 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-brand-gold text-brand-navy text-[10px] font-bold uppercase">
            <Award className="w-3.5 h-3.5" />
            <span>Official Internship Credential</span>
          </div>
          <h3 className="text-lg sm:text-xl font-bold">
            {canDownloadCert
              ? 'Your Official Certificate is Ready!'
              : 'Unlock Your Verified Internship Certificate'}
          </h3>
          <p className="text-xs text-gray-300 leading-relaxed">
            {canDownloadCert
              ? `Congratulations! You achieved ${mySummary.progressPercent}% progress (Rank #${mySummary.rank} of ${leaderboard.length}) in ${activeBatch.name}.`
              : `Reach at least ${activeBatch.min_certificate_progress}% core progress (currently ${mySummary.progressPercent}%) and wait for batch completion or administrator approval to download your verified certificate.`}
          </p>
        </div>

        <button
          disabled={!canDownloadCert}
          onClick={() =>
            generateInternshipCertificatePDF({
              batch: activeBatch,
              summary: mySummary,
              totalBatchmates: leaderboard.length,
              honors: myHonors,
            })
          }
          className={`w-full md:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs font-bold shrink-0 transition-colors ${
            canDownloadCert
              ? 'bg-brand-gold hover:bg-brand-lightGold text-brand-navy cursor-pointer shadow-sm'
              : 'bg-white/10 text-gray-400 cursor-not-allowed border border-white/10'
          }`}
        >
          {canDownloadCert ? (
            <>
              <Download className="w-4 h-4" />
              <span>Download Certificate PDF</span>
            </>
          ) : (
            <>
              <Lock className="w-4 h-4" />
              <span>Locked ({mySummary.progressPercent}% / {activeBatch.min_certificate_progress}%)</span>
            </>
          )}
        </button>
      </div>

      {/* Personal Milestone Badges */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-2xs space-y-4">
        <h3 className="text-base font-bold text-brand-navy flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-brand-gold" />
          <span>My Earned Badges ({mySummary.badges.length}/{ALL_MILESTONE_BADGES.length})</span>
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {ALL_MILESTONE_BADGES.map((badge) => {
            const unlocked = mySummary.badges.includes(badge.name);
            return (
              <div
                key={badge.name}
                className={`p-4 rounded-xl border flex items-start gap-3 ${
                  unlocked
                    ? 'bg-brand-warmIvory/40 border-brand-gold/50'
                    : 'bg-gray-50 border-gray-200 opacity-65'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    unlocked
                      ? 'bg-brand-gold text-brand-navy'
                      : 'bg-gray-200 text-gray-500'
                  }`}
                >
                  {unlocked ? <CheckCircle2 className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
                </div>
                <div>
                  <p className="text-xs font-bold text-brand-navy">{badge.name}</p>
                  <p className="text-[11px] text-brand-mutedGray mt-0.5">{badge.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Batch Toppers & Category High Achievers Hall of Fame */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-2xs space-y-4">
        <h3 className="text-base font-bold text-brand-navy flex items-center gap-2">
          <Trophy className="w-4 h-4 text-brand-gold" />
          <span>
            {activeBatch.toppers_locked
              ? 'Official Batch Toppers & High Achievers'
              : 'Current Projected Toppers & Category Leaders'}
          </span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[0, 1, 2].map((idx) => {
            const item = overallToppers[idx];
            const isSelf = item?.internee.id === interneeProfile.id;
            return (
              <div
                key={idx}
                className="p-4 rounded-xl border border-brand-gold/30 bg-brand-warmIvory/30 space-y-1.5"
              >
                <span className="text-[10px] font-bold uppercase tracking-wider text-brand-gold block">
                  {idx === 0 ? '1st Place — Gold' : idx === 1 ? '2nd Place — Silver' : '3rd Place — Bronze'}
                </span>
                {item ? (
                  <>
                    <p className="text-sm font-bold text-brand-navy">
                      {maskName(item.internee.full_name, item.rank, isSelf)}{' '}
                      {isSelf && '(You)'}
                    </p>
                    <p className="text-xs text-brand-mutedGray">
                      {item.totalScore} pts &bull; {item.progressPercent}% progress
                    </p>
                  </>
                ) : (
                  <p className="text-xs text-brand-mutedGray italic">Pending scores...</p>
                )}
              </div>
            );
          })}
        </div>

        {categoryAchievers.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
            {categoryAchievers.map((award) => {
              const isSelf = award.winner.internee.id === interneeProfile.id;
              return (
                <div
                  key={award.category}
                  className="p-3.5 rounded-xl border border-gray-200 bg-gray-50/70 space-y-1"
                >
                  <span className="text-[10px] font-bold uppercase text-brand-gold block">
                    {award.awardTitle}
                  </span>
                  <p className="text-xs font-bold text-brand-navy">
                    {maskName(award.winner.internee.full_name, award.winner.rank, isSelf)}{' '}
                    {isSelf && '(You)'}
                  </p>
                  <p className="text-[11px] text-brand-mutedGray">{award.scoreLabel}</p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

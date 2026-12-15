import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Trophy,
  CheckSquare,
  TrendingUp,
  Clock,
  Pin,
  ExternalLink,
  ArrowRight,
  Award,
  AlertCircle,
  Sparkles,
  Calendar,
} from 'lucide-react';
import { Header } from '../../components/layout/Header';
import { useAuth } from '../../context/AuthContext';
import { InternshipService } from '../../lib/internshipStorage';
import { TASK_CATEGORY_META } from '../../lib/constants';
import { TaskCategory } from '../../types';

export const InterneeDashboard: React.FC = () => {
  const { user, interneeProfile, activeBatch } = useAuth();
  const navigate = useNavigate();
  const [, setSyncTick] = useState(0);

  useEffect(() => {
    const handleSync = () => setSyncTick((v) => v + 1);
    window.addEventListener('mj_data_synced', handleSync);
    return () => window.removeEventListener('mj_data_synced', handleSync);
  }, []);

  const leaderboard = useMemo(
    () => (activeBatch ? InternshipService.getBatchLeaderboard(activeBatch.id) : []),
    [activeBatch, user]
  );

  const mySummary = useMemo(
    () => leaderboard.find((s) => s.internee.id === interneeProfile?.id),
    [leaderboard, interneeProfile]
  );

  const myTasks = useMemo(
    () => (interneeProfile ? InternshipService.getTasksForInternee(interneeProfile) : []),
    [interneeProfile]
  );

  const mySubsMap = useMemo(() => {
    if (!interneeProfile) return new Map();
    const subs = InternshipService.getSubmissions({ interneeId: interneeProfile.id });
    return new Map(subs.map((s) => [s.task_id, s]));
  }, [interneeProfile, leaderboard]);

  const announcements = useMemo(
    () => (activeBatch ? InternshipService.getAnnouncements(activeBatch.id).slice(0, 3) : []),
    [activeBatch]
  );

  if (!interneeProfile || !activeBatch || !mySummary) {
    return (
      <div className="space-y-6">
        <Header title="Internee Dashboard" subtitle="MAQAM-E-JOUD Volunteer Internship Program" />
        <div className="bg-white rounded-2xl p-8 border border-gray-200 text-center space-y-3">
          <AlertCircle className="w-10 h-10 text-amber-500 mx-auto" />
          <h3 className="text-base font-bold text-brand-navy">No Active Internship Batch Linked</h3>
          <p className="text-xs text-brand-mutedGray max-w-md mx-auto">
            Your account is registered, but no active batch enrollment was found. Please contact the Foundation Administrator.
          </p>
        </div>
      </div>
    );
  }

  const daysRemaining = Math.max(
    0,
    Math.ceil(
      (new Date(activeBatch.end_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    )
  );

  const actionTasks = myTasks.filter((t) => {
    const sub = mySubsMap.get(t.id);
    return !sub || sub.status === 'pending' || sub.status === 'revision_requested';
  });

  const maskName = (fullName: string, rank: number, isSelf: boolean) => {
    if (isSelf || activeBatch.leaderboard_visibility === 'full_names') return fullName;
    if (activeBatch.leaderboard_visibility === 'top_10' && rank <= 10) return fullName;
    const parts = fullName.trim().split(/\s+/);
    if (parts.length === 1) return parts[0];
    return `${parts[0]} ${parts[1][0]}.`;
  };

  return (
    <div className="space-y-6">
      <Header
        title={`Welcome, ${interneeProfile.full_name.split(' ')[0]}`}
        subtitle={`${activeBatch.name} • Track: ${interneeProfile.track}`}
        actionButton={
          <button
            onClick={() => navigate('/internee/tasks')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-brand-navy hover:bg-brand-darkNavy text-white text-xs font-semibold rounded-lg shadow-sm cursor-pointer"
          >
            <CheckSquare className="w-4 h-4 text-brand-gold" />
            <span>Open My Tasks</span>
          </button>
        }
      />

      {/* Batch Timeline Hero Banner */}
      <div className="bg-brand-navy text-white rounded-2xl p-5 sm:p-6 shadow-md relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-brand-gold text-brand-navy">
                {activeBatch.status === 'completed' ? 'Batch Completed' : 'Active Cohort'}
              </span>
              <span className="text-xs text-brand-lightGold flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                {activeBatch.status === 'completed'
                  ? 'Final Standings Published'
                  : `${daysRemaining} day${daysRemaining === 1 ? '' : 's'} remaining`}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold">{activeBatch.name}</h2>
            <p className="text-xs text-gray-300 max-w-2xl">{activeBatch.description}</p>
          </div>

          <div className="w-full md:w-auto flex items-center justify-around md:justify-start gap-4 bg-white/10 border border-white/15 rounded-xl px-4 py-3 shrink-0">
            <div>
              <span className="text-[10px] uppercase tracking-wider text-brand-lightGold block">
                Your Live Rank
              </span>
              <span className="text-2xl font-bold text-white">
                #{mySummary.rank}
                <span className="text-xs font-normal text-gray-300"> / {leaderboard.length}</span>
              </span>
            </div>
            <div className="h-9 w-px bg-white/15" />
            <div>
              <span className="text-[10px] uppercase tracking-wider text-brand-lightGold block">
                Completion
              </span>
              <span className="text-2xl font-bold text-brand-gold">
                {mySummary.progressPercent}%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs">
          <div className="flex items-center justify-between text-brand-mutedGray mb-1.5">
            <span className="text-xs font-semibold">Progress</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-brand-navy">{mySummary.progressPercent}%</p>
          <div className="h-1.5 bg-gray-100 rounded-full mt-2 overflow-hidden">
            <div
              className="h-full bg-emerald-600 rounded-full"
              style={{ width: `${mySummary.progressPercent}%` }}
            />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs">
          <div className="flex items-center justify-between text-brand-mutedGray mb-1.5">
            <span className="text-xs font-semibold">Total Score</span>
            <Sparkles className="w-4 h-4 text-brand-gold" />
          </div>
          <p className="text-2xl font-bold text-brand-navy">{mySummary.totalScore} pts</p>
          <span className="text-[11px] text-brand-mutedGray">
            {mySummary.corePointsEarned} core + {mySummary.bonusPointsEarned} bonus
          </span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs">
          <div className="flex items-center justify-between text-brand-mutedGray mb-1.5">
            <span className="text-xs font-semibold">Tasks Completed</span>
            <CheckSquare className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-bold text-brand-navy">
            {mySummary.tasksCompleted}
            <span className="text-sm font-normal text-brand-mutedGray">
              /{mySummary.tasksAssigned}
            </span>
          </p>
          <span className="text-[11px] text-amber-700 font-medium">
            {mySummary.tasksSubmittedPending} awaiting review
          </span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs">
          <div className="flex items-center justify-between text-brand-mutedGray mb-1.5">
            <span className="text-xs font-semibold">On-Time Rate</span>
            <Clock className="w-4 h-4 text-purple-600" />
          </div>
          <p className="text-2xl font-bold text-brand-navy">{mySummary.onTimeRate}%</p>
          <span className="text-[11px] text-brand-mutedGray">
            Quality avg: {mySummary.qualityAverage}%
          </span>
        </div>
      </div>

      {/* Announcements */}
      {announcements.length > 0 && (
        <div className="bg-white rounded-xl border border-brand-gold/40 p-4 sm:p-5 shadow-2xs space-y-3">
          <h3 className="text-sm font-bold text-brand-navy flex items-center gap-2">
            <Pin className="w-4 h-4 text-brand-gold" />
            <span>Batch Announcements &amp; Resources</span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {announcements.map((a) => (
              <div
                key={a.id}
                className="p-3.5 rounded-xl bg-brand-warmIvory/40 border border-brand-gold/25 space-y-1.5"
              >
                <p className="text-xs font-bold text-brand-navy">{a.title}</p>
                <p className="text-xs text-brand-charcoal leading-relaxed">{a.message}</p>
                {a.resource_link && (
                  <a
                    href={a.resource_link}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 hover:underline pt-1"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>Open Link</span>
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Two Column Grid: Pending Tasks + Live Cohort Standings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending / Action Tasks */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-brand-navy">Action Required Tasks</h3>
            <button
              onClick={() => navigate('/internee/tasks')}
              className="text-xs font-semibold text-brand-gold hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {actionTasks.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <Award className="w-9 h-9 text-emerald-600 mx-auto" />
              <p className="text-sm font-bold text-brand-navy">All caught up!</p>
              <p className="text-xs text-brand-mutedGray">
                Every assigned task has been submitted or graded.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {actionTasks.slice(0, 4).map((task) => {
                const sub = mySubsMap.get(task.id);
                const catMeta = TASK_CATEGORY_META[task.category] || TASK_CATEGORY_META.general;
                const isRevision = sub?.status === 'revision_requested';
                return (
                  <div
                    key={task.id}
                    onClick={() => navigate('/internee/tasks')}
                    className="p-3.5 rounded-xl border border-gray-200 hover:border-brand-gold/50 transition-colors cursor-pointer flex items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${catMeta.bg} ${catMeta.text} ${catMeta.border}`}
                        >
                          {catMeta.label}
                        </span>
                        {isRevision && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                            Revision Requested
                          </span>
                        )}
                      </div>
                      <p className="text-xs sm:text-sm font-bold text-brand-navy truncate">
                        {task.title}
                      </p>
                      <p className="text-[11px] text-brand-mutedGray">
                        Due: {task.due_date} &bull; {task.max_points} pts
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-brand-gold shrink-0" />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Live Batchmates Snapshot */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-brand-navy flex items-center gap-2">
              <Trophy className="w-4 h-4 text-brand-gold" />
              <span>Live Cohort Ranking</span>
            </h3>
            <button
              onClick={() => navigate('/internee/leaderboard')}
              className="text-xs font-semibold text-brand-gold hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Full Leaderboard</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-2">
            {leaderboard.slice(0, 6).map((row) => {
              const isSelf = row.internee.id === interneeProfile.id;
              return (
                <div
                  key={row.internee.id}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                    isSelf
                      ? 'bg-brand-warmIvory/60 border-brand-gold'
                      : 'bg-gray-50/70 border-gray-100'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-full font-bold text-xs flex items-center justify-center shrink-0 ${
                        row.rank === 1
                          ? 'bg-amber-400 text-brand-navy'
                          : row.rank === 2
                          ? 'bg-slate-300 text-brand-navy'
                          : row.rank === 3
                          ? 'bg-orange-300 text-brand-navy'
                          : 'bg-white border border-gray-200 text-brand-navy'
                      }`}
                    >
                      #{row.rank}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-brand-navy truncate">
                        {maskName(row.internee.full_name, row.rank, isSelf)}{' '}
                        {isSelf && (
                          <span className="text-[10px] text-brand-gold font-bold">(You)</span>
                        )}
                      </p>
                      <p className="text-[11px] text-brand-mutedGray truncate">
                        {row.internee.track} &bull; {row.tasksCompleted}/{row.tasksAssigned} tasks
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-bold text-brand-navy">{row.totalScore} pts</p>
                    <p className="text-[10px] font-semibold text-emerald-700">
                      {row.progressPercent}%
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Category Progress Breakdown */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-2xs space-y-3">
        <h3 className="text-sm font-bold text-brand-navy">My Progress by Task Category</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {(Object.keys(TASK_CATEGORY_META) as TaskCategory[]).map((cat) => {
            const cScore = mySummary.categoryScores[cat];
            if (!cScore || cScore.total === 0) return null;
            const meta = TASK_CATEGORY_META[cat];
            const pct =
              cScore.possible > 0
                ? Math.min(100, Math.round((cScore.earned / cScore.possible) * 100))
                : 0;
            return (
              <div key={cat} className="p-3.5 rounded-xl border border-gray-100 bg-gray-50/70 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-brand-navy">{meta.label}</span>
                  <span className="font-semibold text-emerald-700">{pct}%</span>
                </div>
                <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div className="h-full bg-brand-navy rounded-full" style={{ width: `${pct}%` }} />
                </div>
                <p className="text-[11px] text-brand-mutedGray">
                  {cScore.earned}/{cScore.possible} pts &bull; {cScore.completed}/{cScore.total} tasks completed
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

import React, { useState, useEffect, useMemo } from 'react';
import { Trophy, Medal, Sparkles, Search } from 'lucide-react';
import { Header } from '../../components/layout/Header';
import { useAuth } from '../../context/AuthContext';
import { InternshipService } from '../../lib/internshipStorage';
import { TASK_CATEGORY_META } from '../../lib/constants';
import { TaskCategory } from '../../types';

export const InterneeLeaderboardPage: React.FC = () => {
  const { interneeProfile, activeBatch } = useAuth();
  const [, setSyncTick] = useState(0);
  const [categoryFilter, setCategoryFilter] = useState<TaskCategory | 'all'>('all');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const handleSync = () => setSyncTick((v) => v + 1);
    window.addEventListener('mj_data_synced', handleSync);
    return () => window.removeEventListener('mj_data_synced', handleSync);
  }, []);

  const leaderboard = useMemo(
    () =>
      activeBatch
        ? InternshipService.getBatchLeaderboard(activeBatch.id, categoryFilter)
        : [],
    [activeBatch, categoryFilter]
  );

  if (!interneeProfile || !activeBatch) {
    return (
      <div className="space-y-6">
        <Header title="Live Cohort Rankings" subtitle="Track your standing among batchmates" />
        <div className="bg-white rounded-xl p-8 text-center border border-gray-200 text-xs text-brand-mutedGray">
          No active batch enrollment found.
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

  const filtered = leaderboard.filter((row) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase().trim();
    const isSelf = row.internee.id === interneeProfile.id;
    const display = maskName(row.internee.full_name, row.rank, isSelf).toLowerCase();
    return display.includes(q) || row.internee.track.toLowerCase().includes(q);
  });

  const top3 = leaderboard.slice(0, 3);

  return (
    <div className="space-y-6">
      <Header
        title="Batchmates Progress & Live Ranking"
        subtitle={`${activeBatch.name} • Live standings updated automatically as tasks are graded`}
      />

      {/* Category Filter Tabs (Horizontally scrollable on mobile) */}
      <div className="bg-white p-2 rounded-xl border border-gray-200 shadow-2xs flex overflow-x-auto gap-1.5">
        <button
          onClick={() => setCategoryFilter('all')}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
            categoryFilter === 'all'
              ? 'bg-brand-navy text-white'
              : 'text-brand-mutedGray hover:bg-gray-100 hover:text-brand-navy'
          }`}
        >
          Overall Cohort Ranking
        </button>
        {(Object.keys(TASK_CATEGORY_META) as TaskCategory[]).map((cat) => (
          <button
            key={cat}
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
              categoryFilter === cat
                ? 'bg-brand-navy text-white'
                : 'text-brand-mutedGray hover:bg-gray-100 hover:text-brand-navy'
            }`}
          >
            {TASK_CATEGORY_META[cat].label}
          </button>
        ))}
      </div>

      {/* Top 3 Podium Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {top3.map((row, idx) => {
          const isSelf = row.internee.id === interneeProfile.id;
          const styles =
            idx === 0
              ? 'border-amber-300 bg-gradient-to-br from-amber-50 to-white'
              : idx === 1
              ? 'border-slate-300 bg-gradient-to-br from-slate-50 to-white'
              : 'border-orange-300 bg-gradient-to-br from-orange-50 to-white';
          const scoreDisplay =
            categoryFilter === 'all'
              ? `${row.totalScore} pts`
              : `${row.categoryScores[categoryFilter].earned} pts`;

          return (
            <div key={row.internee.id} className={`rounded-2xl border p-5 shadow-2xs ${styles}`}>
              <div className="flex items-center justify-between mb-3">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-brand-navy text-brand-gold">
                  <Medal className="w-3.5 h-3.5" />
                  <span>Rank #{row.rank}</span>
                </span>
                {isSelf && (
                  <span className="px-2 py-0.5 rounded bg-brand-gold/25 text-brand-navy text-[10px] font-bold">
                    YOU
                  </span>
                )}
              </div>
              <h3 className="text-base font-bold text-brand-navy">
                {maskName(row.internee.full_name, row.rank, isSelf)}
              </h3>
              <p className="text-xs text-brand-mutedGray">{row.internee.track}</p>
              <div className="mt-4 pt-3 border-t border-black/5 flex items-center justify-between text-xs">
                <span className="font-bold text-brand-navy text-sm">{scoreDisplay}</span>
                <span className="font-semibold text-emerald-700">
                  {row.progressPercent}% Progress
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Search & Full Table */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-brand-mutedGray absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search batchmate or track..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs bg-gray-50 border border-gray-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-gold/50"
            />
          </div>
          <span className="text-xs text-brand-mutedGray flex items-center gap-1">
            <Trophy className="w-3.5 h-3.5 text-brand-gold" />
            <span>{leaderboard.length} Active Batchmates</span>
          </span>
        </div>

        {/* Mobile Batchmates Cards (< sm screens) */}
        <div className="sm:hidden divide-y divide-gray-100">
          {filtered.map((row) => {
            const isSelf = row.internee.id === interneeProfile.id;
            const catData =
              categoryFilter !== 'all' ? row.categoryScores[categoryFilter] : null;
            return (
              <div
                key={row.internee.id}
                className={`p-4 space-y-2.5 ${isSelf ? 'bg-brand-warmIvory/50' : ''}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-full font-bold text-xs flex items-center justify-center shrink-0 ${
                        row.rank === 1
                          ? 'bg-amber-400 text-brand-navy'
                          : row.rank === 2
                          ? 'bg-slate-300 text-brand-navy'
                          : row.rank === 3
                          ? 'bg-orange-300 text-brand-navy'
                          : 'bg-brand-navy text-white'
                      }`}
                    >
                      #{row.rank}
                    </span>
                    <div className="min-w-0">
                      <p className="font-bold text-brand-navy text-sm truncate">
                        {maskName(row.internee.full_name, row.rank, isSelf)}{' '}
                        {isSelf && (
                          <span className="ml-1 px-1.5 py-0.5 rounded bg-brand-gold text-brand-navy text-[10px] font-bold">
                            YOU
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-brand-mutedGray truncate">
                        {row.internee.track}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-brand-navy">
                      {catData ? `${catData.earned} pts` : `${row.totalScore} pts`}
                    </p>
                    <p className="text-[11px] font-semibold text-emerald-700">
                      {row.progressPercent}%
                    </p>
                  </div>
                </div>

                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 rounded-full"
                    style={{ width: `${row.progressPercent}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] text-brand-mutedGray">
                  <span>
                    Tasks:{' '}
                    <strong className="text-brand-navy">
                      {catData
                        ? `${catData.completed}/${catData.total}`
                        : `${row.tasksCompleted}/${row.tasksAssigned}`}
                    </strong>
                  </span>
                  <span>
                    On-Time: <strong className="text-brand-navy">{row.onTimeRate}%</strong>
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop Leaderboard Table (>= sm screens) */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-brand-navy text-white text-[11px] font-semibold uppercase tracking-wider">
                <th className="py-3 px-4">Rank</th>
                <th className="py-3 px-4">Internee</th>
                <th className="py-3 px-4">Tasks Done</th>
                <th className="py-3 px-4">Progress</th>
                <th className="py-3 px-4">On-Time</th>
                <th className="py-3 px-4">Score</th>
                <th className="py-3 px-4">Badges</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((row) => {
                const isSelf = row.internee.id === interneeProfile.id;
                const catData =
                  categoryFilter !== 'all' ? row.categoryScores[categoryFilter] : null;

                return (
                  <tr
                    key={row.internee.id}
                    className={
                      isSelf ? 'bg-brand-warmIvory/50 font-medium' : 'hover:bg-gray-50'
                    }
                  >
                    <td className="py-3.5 px-4 font-bold text-brand-navy">#{row.rank}</td>
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-brand-navy">
                        {maskName(row.internee.full_name, row.rank, isSelf)}{' '}
                        {isSelf && (
                          <span className="ml-1 px-1.5 py-0.5 rounded bg-brand-gold text-brand-navy text-[10px] font-bold">
                            YOU
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-brand-mutedGray">{row.internee.track}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      {catData
                        ? `${catData.completed}/${catData.total}`
                        : `${row.tasksCompleted}/${row.tasksAssigned}`}
                    </td>
                    <td className="py-3.5 px-4 min-w-[140px]">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-600 rounded-full"
                            style={{ width: `${row.progressPercent}%` }}
                          />
                        </div>
                        <span className="text-xs font-bold text-brand-navy">
                          {row.progressPercent}%
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs">{row.onTimeRate}%</td>
                    <td className="py-3.5 px-4 font-bold text-brand-navy">
                      {catData ? `${catData.earned} pts` : `${row.totalScore} pts`}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1">
                        {row.badges.length > 0 ? (
                          row.badges.slice(0, 2).map((b) => (
                            <span
                              key={b}
                              className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-brand-warmIvory border border-brand-gold/30 text-brand-navy"
                            >
                              <Sparkles className="w-2.5 h-2.5 text-brand-gold" />
                              {b}
                            </span>
                          ))
                        ) : (
                          <span className="text-[11px] text-brand-mutedGray">—</span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

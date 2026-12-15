import React, { useState, useEffect, useMemo } from 'react';
import {
  CheckSquare,
  ExternalLink,
  Send,
  Clock,
  CheckCircle2,
  AlertCircle,
  X,
  MessageSquare,
} from 'lucide-react';
import { Header } from '../../components/layout/Header';
import { useAuth } from '../../context/AuthContext';
import { InternshipService } from '../../lib/internshipStorage';
import { TASK_CATEGORY_META } from '../../lib/constants';
import { InternshipTask } from '../../types';

export const InterneeTasksPage: React.FC = () => {
  const { interneeProfile, activeBatch } = useAuth();
  const [, setSyncTick] = useState(0);
  const [filter, setFilter] = useState<'all' | 'todo' | 'submitted' | 'revision' | 'graded'>('all');

  // Submission Modal State
  const [activeTask, setActiveTask] = useState<InternshipTask | null>(null);
  const [proofUrl, setProofUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const handleSync = () => setSyncTick((v) => v + 1);
    window.addEventListener('mj_data_synced', handleSync);
    return () => window.removeEventListener('mj_data_synced', handleSync);
  }, []);

  const tasks = useMemo(
    () => (interneeProfile ? InternshipService.getTasksForInternee(interneeProfile) : []),
    [interneeProfile]
  );

  const subMap = useMemo(() => {
    if (!interneeProfile) return new Map();
    const subs = InternshipService.getSubmissions({ interneeId: interneeProfile.id });
    return new Map(subs.map((s) => [s.task_id, s]));
  }, [interneeProfile, tasks]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      const sub = subMap.get(t.id);
      if (filter === 'all') return true;
      if (filter === 'todo') return !sub || sub.status === 'pending';
      if (filter === 'submitted') return sub?.status === 'submitted';
      if (filter === 'revision') return sub?.status === 'revision_requested';
      if (filter === 'graded') return sub?.status === 'graded';
      return true;
    });
  }, [tasks, subMap, filter]);

  const openSubmitModal = (task: InternshipTask) => {
    const existing = subMap.get(task.id);
    setActiveTask(task);
    setProofUrl(existing?.proof_url || '');
    setNotes(existing?.submission_notes || '');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTask || !interneeProfile || !activeBatch) return;
    setIsSubmitting(true);
    try {
      await InternshipService.submitTaskDeliverable({
        task_id: activeTask.id,
        batch_id: activeBatch.id,
        internee_id: interneeProfile.id,
        internee_name: interneeProfile.full_name,
        proof_url: proofUrl,
        submission_notes: notes,
      });
      setActiveTask(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!interneeProfile || !activeBatch) {
    return (
      <div className="space-y-6">
        <Header title="My Internship Tasks" subtitle="Track milestones and submit deliverables" />
        <div className="bg-white rounded-xl p-8 text-center border border-gray-200 text-xs text-brand-mutedGray">
          No active batch enrollment found.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Header
        title="My Tasks & Deliverables"
        subtitle={`${activeBatch.name} • Complete tasks on time to maximize your progress score & ranking`}
      />

      {/* Filter Bar (Horizontally scrollable on mobile) */}
      <div className="bg-white p-2 rounded-xl border border-gray-200 shadow-2xs flex overflow-x-auto gap-1.5">
        {(
          [
            { id: 'all', label: `All Tasks (${tasks.length})` },
            { id: 'todo', label: 'To Do' },
            { id: 'revision', label: 'Revision Requested' },
            { id: 'submitted', label: 'Awaiting Review' },
            { id: 'graded', label: 'Graded' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilter(tab.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
              filter === tab.id
                ? 'bg-brand-navy text-white'
                : 'text-brand-mutedGray hover:bg-gray-100 hover:text-brand-navy'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tasks List */}
      {filteredTasks.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-10 text-center space-y-2">
          <CheckSquare className="w-10 h-10 text-brand-gold mx-auto opacity-80" />
          <p className="text-sm font-bold text-brand-navy">No tasks match this filter</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredTasks.map((task) => {
            const sub = subMap.get(task.id);
            const catMeta = TASK_CATEGORY_META[task.category] || TASK_CATEGORY_META.general;
            const status = sub?.status || 'pending';

            return (
              <div
                key={task.id}
                className="bg-white rounded-xl border border-gray-200 p-5 shadow-2xs space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${catMeta.bg} ${catMeta.text} ${catMeta.border}`}
                      >
                        {catMeta.label}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-brand-warmIvory text-brand-navy border border-brand-gold/30">
                        {task.max_points} pts
                      </span>
                      {task.is_bonus && (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                          Bonus Task
                        </span>
                      )}
                      {task.priority === 'urgent' && (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700">
                          Urgent
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-brand-navy">{task.title}</h3>
                    <p className="text-xs text-brand-charcoal leading-relaxed whitespace-pre-wrap">
                      {task.description}
                    </p>
                  </div>

                  {/* Status / Score Badge */}
                  <div className="shrink-0 text-left sm:text-right">
                    {status === 'graded' ? (
                      <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>
                          Scored: {sub.points_awarded}/{task.max_points} pts
                        </span>
                      </div>
                    ) : status === 'submitted' ? (
                      <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-xs font-bold">
                        <Clock className="w-4 h-4 text-blue-600" />
                        <span>Awaiting Review</span>
                      </div>
                    ) : status === 'revision_requested' ? (
                      <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
                        <AlertCircle className="w-4 h-4 text-amber-600" />
                        <span>Revision Needed</span>
                      </div>
                    ) : (
                      <span className="inline-block px-3 py-1.5 rounded-xl bg-gray-100 text-gray-700 text-xs font-semibold">
                        Pending
                      </span>
                    )}
                  </div>
                </div>

                {/* Mentor Feedback if present */}
                {sub?.feedback && (
                  <div className="p-3 rounded-xl bg-brand-warmIvory/40 border border-brand-gold/30 text-xs text-brand-navy flex items-start gap-2">
                    <MessageSquare className="w-4 h-4 text-brand-gold shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold block">Mentor Feedback:</span>
                      <p className="text-brand-charcoal mt-0.5">{sub.feedback}</p>
                    </div>
                  </div>
                )}

                <div className="pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-4 text-xs text-brand-mutedGray">
                    <span>Due Date: {task.due_date}</span>
                    {task.resource_url && (
                      <a
                        href={task.resource_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Task Brief / Resource</span>
                      </a>
                    )}
                  </div>

                  {task.requires_submission && status !== 'graded' && (
                    <button
                      onClick={() => openSubmitModal(task)}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 bg-brand-navy hover:bg-brand-darkNavy text-white text-xs font-semibold rounded-lg shadow-2xs cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5 text-brand-gold" />
                      <span>
                        {status === 'revision_requested'
                          ? 'Resubmit Deliverable'
                          : status === 'submitted'
                          ? 'Edit Submission'
                          : 'Submit Deliverable'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Submission Modal */}
      {activeTask && (
        <div
          className="fixed inset-0 z-[100] bg-black/60 flex items-center justify-center p-4"
          onClick={() => setActiveTask(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <h3 className="text-base font-bold text-brand-navy">Submit Deliverable</h3>
                <p className="text-xs text-brand-mutedGray">{activeTask.title}</p>
              </div>
              <button
                onClick={() => setActiveTask(null)}
                className="text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="text-xs font-semibold text-brand-navy block mb-1">
                  Proof / Work Link (Google Drive, Canva, Doc, Post URL)
                </label>
                <input
                  type="url"
                  placeholder="https://drive.google.com/..."
                  value={proofUrl}
                  onChange={(e) => setProofUrl(e.target.value)}
                  className="w-full p-2.5 text-xs sm:text-sm rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-gold focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-brand-navy block mb-1">
                  Work Summary / Completion Notes <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Summarize what you completed, key outcomes, donor/field count, or reflections..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full p-2.5 text-xs sm:text-sm rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-gold focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTask(null)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 text-xs font-bold bg-brand-navy hover:bg-brand-darkNavy text-white rounded-lg cursor-pointer"
                >
                  {isSubmitting ? 'Submitting...' : 'Submit for Mentor Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

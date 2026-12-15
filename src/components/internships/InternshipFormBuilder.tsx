import React, { useState, useEffect } from 'react';
import {
  Plus,
  Edit2,
  Trash2,
  ArrowUp,
  ArrowDown,
  Eye,
  Save,
  RotateCcw,
  Clock,
  CheckCircle2,
  ListChecks,
} from 'lucide-react';
import { InternshipBatch, FormField } from '../../types';
import { InternshipService } from '../../lib/internshipStorage';
import { DEFAULT_INTERNSHIP_FORM_FIELDS } from '../../lib/constants';
import { FieldEditorModal } from '../forms/FieldEditorModal';
import { DynamicFormRenderer } from '../forms/DynamicFormRenderer';
import { useAuth } from '../../context/AuthContext';
import { useConfirm } from '../../context/ConfirmationContext';

interface InternshipFormBuilderProps {
  batch: InternshipBatch;
}

function toDatetimeLocalValue(isoOrLocal?: string): string {
  if (!isoOrLocal) return '';
  const d = new Date(isoOrLocal);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export const InternshipFormBuilder: React.FC<InternshipFormBuilderProps> = ({ batch }) => {
  const { user: currentAdmin } = useAuth();
  const { confirm } = useConfirm();

  const initialFields =
    batch.form_customized && batch.form_fields && batch.form_fields.length > 0
      ? batch.form_fields
      : batch.form_fields?.some((f) => f.id === 'f_declarations')
      ? batch.form_fields
      : DEFAULT_INTERNSHIP_FORM_FIELDS;

  const [formTitle, setFormTitle] = useState(
    batch.form_title || `${batch.name} — 3-Month Digital Volunteer Internship`
  );
  const [formDesc, setFormDesc] = useState(
    batch.form_description || batch.description || ''
  );
  const [deadlineLocal, setDeadlineLocal] = useState(() =>
    toDatetimeLocalValue(batch.application_deadline)
  );
  const [fields, setFields] = useState<FormField[]>(
    [...initialFields].sort((a, b) => a.order - b.order)
  );
  const [previewMode, setPreviewMode] = useState(false);
  const [editingField, setEditingField] = useState<FormField | null>(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savedToast, setSavedToast] = useState('');

  useEffect(() => {
    setDeadlineLocal(toDatetimeLocalValue(batch.application_deadline));
  }, [batch.id, batch.application_deadline]);

  const applyPresetHours = (hours: number) => {
    const target = new Date(Date.now() + hours * 3600 * 1000);
    setDeadlineLocal(toDatetimeLocalValue(target.toISOString()));
  };

  const handleMove = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= fields.length) return;
    const next = [...fields];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    setFields(next.map((f, i) => ({ ...f, order: i + 1 })));
  };

  const handleSaveField = (saved: FormField) => {
    const exists = fields.some((f) => f.id === saved.id);
    if (exists) {
      setFields((prev) => prev.map((f) => (f.id === saved.id ? saved : f)));
    } else {
      setFields((prev) => [
        ...prev,
        { ...saved, order: prev.length + 1 },
      ]);
    }
    setEditingField(null);
    setIsEditorOpen(false);
  };

  const handleDeleteField = (id: string) => {
    setFields((prev) =>
      prev.filter((f) => f.id !== id).map((f, i) => ({ ...f, order: i + 1 }))
    );
  };

  const handleToggleRequired = (id: string) => {
    setFields((prev) =>
      prev.map((f) => (f.id === id ? { ...f, required: !f.required } : f))
    );
  };

  const handleResetTemplate = async () => {
    const ok = await confirm({
      title: 'Reset to Default Template',
      message:
        'Restore all 5 standard sections (Personal Info, Skills & Interests, Availability, Motivation, and Declarations)?',
      confirmText: 'Reset Form Fields',
      variant: 'warning',
    });
    if (!ok) return;
    setFields(DEFAULT_INTERNSHIP_FORM_FIELDS.map((f) => ({ ...f })));
  };

  const handleSaveAll = async () => {
    setIsSaving(true);
    setSavedToast('');
    try {
      const deadlineIso = deadlineLocal
        ? new Date(deadlineLocal).toISOString()
        : undefined;

      await InternshipService.updateBatch(
        batch.id,
        {
          form_title: formTitle.trim(),
          form_description: formDesc.trim(),
          form_fields: fields,
          form_customized: true,
          application_deadline: deadlineIso || '',
        },
        currentAdmin?.full_name || 'Foundation Administrator'
      );
      setSavedToast('Form fields & closing timer saved and published live!');
      setTimeout(() => setSavedToast(''), 3500);
    } finally {
      setIsSaving(false);
    }
  };

  const deadlineDate = deadlineLocal ? new Date(deadlineLocal) : null;
  const isExpired = Boolean(deadlineDate && deadlineDate.getTime() <= Date.now());

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-xl border border-gray-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-brand-navy">
            Internship Form Builder &amp; Active Timer
          </h3>
          <p className="text-xs text-brand-mutedGray">
            Customize application questions and set when the joining link automatically closes
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPreviewMode(!previewMode)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white hover:bg-gray-50 border border-gray-200 text-brand-navy rounded-lg cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 text-brand-gold" />
            <span>{previewMode ? 'Back to Editor' : 'Preview Form'}</span>
          </button>

          <button
            type="button"
            onClick={handleSaveAll}
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-brand-navy hover:bg-brand-darkNavy text-white rounded-lg shadow-sm cursor-pointer disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5 text-brand-gold" />
            <span>{isSaving ? 'Publishing...' : 'Save & Publish Form'}</span>
          </button>
        </div>
      </div>

      {savedToast && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{savedToast}</span>
        </div>
      )}

      {previewMode ? (
        <div className="max-w-2xl mx-auto bg-white rounded-3xl p-6 sm:p-8 shadow-md border border-gray-200">
          <DynamicFormRenderer
            formConfig={{
              title: formTitle,
              description: formDesc,
              submit_button_text: 'Submit Internship Application',
              fields,
            }}
            teamName={`Internship Cohort: ${batch.name}`}
            isPreview={true}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Left Column: Active Closing Timer & Form Header */}
          <div className="space-y-5">
            <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-2xs space-y-3.5">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-brand-navy flex items-center gap-2">
                  <Clock className="w-4 h-4 text-brand-gold" />
                  <span>Application Active Window</span>
                </h4>
                {deadlineLocal && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      isExpired
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    {isExpired ? 'Expired' : 'Countdown Active'}
                  </span>
                )}
              </div>

              <p className="text-xs text-brand-mutedGray leading-relaxed">
                Set a closing date &amp; time. A live countdown timer will run at the top of the public joining form and automatically close submissions when reached.
              </p>

              <div>
                <label className="text-xs font-semibold text-brand-navy block mb-1">
                  Closing Date &amp; Time
                </label>
                <input
                  type="datetime-local"
                  value={deadlineLocal}
                  onChange={(e) => setDeadlineLocal(e.target.value)}
                  className="w-full p-2.5 text-xs rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-gold focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => applyPresetHours(24)}
                  className="px-2.5 py-1 text-[11px] font-semibold bg-brand-warmIvory/60 hover:bg-brand-warmIvory border border-brand-gold/30 rounded-md text-brand-navy cursor-pointer"
                >
                  +24 Hours
                </button>
                <button
                  type="button"
                  onClick={() => applyPresetHours(72)}
                  className="px-2.5 py-1 text-[11px] font-semibold bg-brand-warmIvory/60 hover:bg-brand-warmIvory border border-brand-gold/30 rounded-md text-brand-navy cursor-pointer"
                >
                  +3 Days
                </button>
                <button
                  type="button"
                  onClick={() => applyPresetHours(168)}
                  className="px-2.5 py-1 text-[11px] font-semibold bg-brand-warmIvory/60 hover:bg-brand-warmIvory border border-brand-gold/30 rounded-md text-brand-navy cursor-pointer"
                >
                  +7 Days
                </button>
                <button
                  type="button"
                  onClick={() => applyPresetHours(336)}
                  className="px-2.5 py-1 text-[11px] font-semibold bg-brand-warmIvory/60 hover:bg-brand-warmIvory border border-brand-gold/30 rounded-md text-brand-navy cursor-pointer"
                >
                  +14 Days
                </button>
                {deadlineLocal && (
                  <button
                    type="button"
                    onClick={() => setDeadlineLocal('')}
                    className="px-2.5 py-1 text-[11px] font-semibold bg-gray-100 hover:bg-gray-200 rounded-md text-gray-700 cursor-pointer"
                  >
                    Clear Timer
                  </button>
                )}
              </div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-2xs space-y-3">
              <h4 className="text-sm font-bold text-brand-navy">Form Heading &amp; Intro</h4>
              <div>
                <label className="text-xs font-semibold text-brand-navy block mb-1">
                  Form Title
                </label>
                <input
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full p-2.5 text-xs rounded-lg border border-gray-300"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-brand-navy block mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  className="w-full p-2.5 text-xs rounded-lg border border-gray-300"
                />
              </div>
            </div>
          </div>

          {/* Right 2 Columns: Field Builder */}
          <div className="lg:col-span-2 bg-white p-5 rounded-xl border border-gray-200 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-100">
              <h4 className="text-sm font-bold text-brand-navy flex items-center gap-2">
                <ListChecks className="w-4 h-4 text-brand-gold" />
                <span>Form Questions ({fields.length})</span>
              </h4>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleResetTemplate}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-gray-600 hover:text-brand-navy bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-lg cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Default Template</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingField(null);
                    setIsEditorOpen(true);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold bg-brand-navy text-white rounded-lg cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-brand-gold" />
                  <span>Add Field</span>
                </button>
              </div>
            </div>

            <div className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1">
              {fields.map((f, idx) => (
                <div
                  key={f.id}
                  className="p-3 rounded-xl border border-gray-200 hover:border-brand-gold/50 bg-gray-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                      {f.section && (
                        <span className="px-2 py-0.5 rounded bg-brand-warmIvory text-brand-navy text-[10px] font-bold">
                          {f.section}
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded bg-white border border-gray-200 text-brand-mutedGray text-[10px] font-mono">
                        {f.type}
                      </span>
                      {f.required && (
                        <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 text-[10px] font-bold">
                          Required
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-bold text-brand-navy break-words">{f.label}</p>
                  </div>

                  <div className="flex items-center justify-end gap-1 shrink-0 pt-1 sm:pt-0 border-t sm:border-t-0 border-gray-200/70">
                    <button
                      type="button"
                      onClick={() => handleToggleRequired(f.id)}
                      className={`px-2 py-1 rounded text-[10px] font-semibold border cursor-pointer ${
                        f.required
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : 'bg-white text-gray-500 border-gray-200'
                      }`}
                      title="Toggle required"
                    >
                      {f.required ? 'Req' : 'Opt'}
                    </button>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMove(idx, -1)}
                      className="p-1 text-gray-500 hover:text-brand-navy disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === fields.length - 1}
                      onClick={() => handleMove(idx, 1)}
                      className="p-1 text-gray-500 hover:text-brand-navy disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingField(f);
                        setIsEditorOpen(true);
                      }}
                      className="p-1 text-brand-navy hover:bg-brand-warmIvory rounded cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteField(f.id)}
                      className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <FieldEditorModal
        isOpen={isEditorOpen}
        field={editingField}
        onClose={() => {
          setIsEditorOpen(false);
          setEditingField(null);
        }}
        onSave={handleSaveField}
      />
    </div>
  );
};

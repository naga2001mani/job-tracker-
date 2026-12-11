import { useState, useEffect } from 'react';
import { X, Briefcase, GitBranch, FolderOpen, Plus, Sparkles } from 'lucide-react';
import { APPLICATION_STATUSES, INTEREST_OPTIONS } from '../../constants/statuses';
import { StarRating } from '../../components/ui/Primitives';

const EMPTY_FORM = {
  company: '',
  role: '',
  status: 'applied',
  interest: 'considering',
  excitementLevel: 4,
  dateApplied: new Date().toISOString().slice(0, 10),
  interviewDate: '',
  location: '',
  salary: '',
  source: 'LinkedIn',
  employmentType: 'Full-time',
  jobLink: '',
  colorTag: '#4F46E5',
  tagsText: '',
  notes: '',
  userId: '',
  timeline: [],
  documents: {
    resumeName: '',
    resumeUrl: '',
    coverLetterNote: '',
  },
};

const COLOR_SWATCHES = ['#4F46E5', '#7C3AED', '#2563EB', '#059669', '#D97706', '#DC2626'];

function parseEmailSnippet(text) {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const urlMatch = text.match(/https?:\/\/[^\s)]+/i);
  const lower = text.toLowerCase();
  let status = 'applied';
  if (lower.includes('interview') || lower.includes('schedule')) status = 'interview';
  else if (lower.includes('offer')) status = 'offer';
  else if (lower.includes('assessment') || lower.includes('next step')) status = 'in-process';
  else if (lower.includes('unfortunately') || lower.includes('regret')) status = 'rejected';

  const knownSkills = ['React', 'TypeScript', 'Node.js', 'Python', 'MongoDB', 'Docker', 'AWS', 'Go', 'SQL'];
  const detectedTags = knownSkills.filter((s) => lower.includes(s.toLowerCase()));

  return {
    company: lines[0]?.slice(0, 60) || '',
    role: lines[1]?.slice(0, 80) || '',
    jobLink: urlMatch ? urlMatch[0] : '',
    status,
    tagsText: detectedTags.join(', '),
    notes: text.slice(0, 300),
  };
}

function buildInitialForm(initialData, defaultStatus, adminUsers) {
  if (initialData) {
    return {
      company: initialData.company || '',
      role: initialData.role || '',
      status: initialData.status || 'applied',
      interest: initialData.interest || 'considering',
      excitementLevel: initialData.excitementLevel || 4,
      dateApplied: initialData.dateApplied
        ? new Date(initialData.dateApplied).toISOString().slice(0, 10)
        : new Date().toISOString().slice(0, 10),
      interviewDate: initialData.interviewDate
        ? new Date(initialData.interviewDate).toISOString().slice(0, 10)
        : '',
      location: initialData.location || '',
      salary: initialData.salary || '',
      source: initialData.source || 'LinkedIn',
      employmentType: initialData.employmentType || 'Full-time',
      jobLink: initialData.jobLink || '',
      colorTag: initialData.colorTag || '#4F46E5',
      tagsText: Array.isArray(initialData.tags) ? initialData.tags.join(', ') : '',
      notes: initialData.notes || '',
      userId: initialData.userId?._id || initialData.userId || '',
      timeline: Array.isArray(initialData.timeline) ? initialData.timeline : [],
      documents: {
        resumeName: initialData.documents?.resumeName || '',
        resumeUrl: initialData.documents?.resumeUrl || '',
        coverLetterNote: initialData.documents?.coverLetterNote || '',
      },
    };
  }
  return {
    ...EMPTY_FORM,
    status: defaultStatus || 'applied',
    dateApplied: new Date().toISOString().slice(0, 10),
    userId: adminUsers?.[0]?._id || '',
  };
}

export default function JobDetailModal(props) {
  if (!props.open) return null;
  const modalKey = `${props.initialData?._id || 'new'}-${props.defaultStatus || 'applied'}`;
  return <JobDetailModalBody key={modalKey} {...props} />;
}

function JobDetailModalBody({
  initialData = null,
  defaultStatus = 'applied',
  adminUsers = null,
  onClose,
  onSave,
}) {
  const [activeTab, setActiveTab] = useState('general');
  const [form, setForm] = useState(() => buildInitialForm(initialData, defaultStatus, adminUsers));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [newMilestone, setNewMilestone] = useState({ label: '', date: '', note: '' });
  const [showSmartPaste, setShowSmartPaste] = useState(false);
  const [smartText, setSmartText] = useState('');

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleSmartExtract = () => {
    if (!smartText.trim()) return;
    const parsed = parseEmailSnippet(smartText);
    setForm((prev) => ({
      ...prev,
      company: parsed.company || prev.company,
      role: parsed.role || prev.role,
      jobLink: parsed.jobLink || prev.jobLink,
      status: parsed.status || prev.status,
      tagsText: parsed.tagsText || prev.tagsText,
      notes: parsed.notes || prev.notes,
    }));
    setShowSmartPaste(false);
  };

  const handleAddMilestone = () => {
    if (!newMilestone.label.trim()) return;
    setForm((prev) => ({
      ...prev,
      timeline: [
        ...prev.timeline,
        {
          label: newMilestone.label.trim(),
          date: newMilestone.date || new Date().toISOString().slice(0, 10),
          note: newMilestone.note.trim(),
        },
      ],
    }));
    setNewMilestone({ label: '', date: '', note: '' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.company.trim() || !form.role.trim()) {
      setActiveTab('general');
      setError('Company and Job Title are required.');
      return;
    }

    const payload = {
      company: form.company.trim(),
      role: form.role.trim(),
      status: form.status,
      interest: form.interest,
      excitementLevel: Number(form.excitementLevel) || 4,
      dateApplied: form.dateApplied || new Date().toISOString(),
      interviewDate: form.interviewDate || null,
      location: form.location.trim(),
      salary: form.salary.trim(),
      source: form.source.trim(),
      employmentType: form.employmentType.trim(),
      jobLink: form.jobLink.trim(),
      colorTag: form.colorTag,
      tags: form.tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      notes: form.notes,
      documents: form.documents,
    };

    if (initialData || form.timeline.length > 0) {
      payload.timeline = form.timeline;
    }
    if (adminUsers) {
      payload.userId = form.userId || null;
    }

    setSaving(true);
    setError('');
    try {
      await onSave(payload);
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not save application.');
    } finally {
      setSaving(false);
    }
  };

  const tabs = [
    { id: 'general', label: 'General', icon: Briefcase },
    { id: 'timeline', label: 'Timeline', icon: GitBranch },
    { id: 'documents', label: 'Documents', icon: FolderOpen },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-6">
      <div className="relative flex flex-col sm:flex-row gap-3 max-w-3xl w-full max-h-[92vh]">
        {/* Left vertical floating tabs inspired by Screen 3 */}
        <div className="flex sm:flex-col gap-2 bg-white/95 rounded-2xl p-2 shadow-lg border border-slate-200 self-start shrink-0">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex sm:flex-col items-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  active
                    ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Main modal surface with top color bar */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]"
        >
          <div className="h-2 w-full" style={{ backgroundColor: form.colorTag }} />

          <div className="px-6 py-4 border-b border-slate-100 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {form.role || (initialData ? 'Edit Application' : 'Add Job Application')}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {form.company || 'Fill in job details, timeline milestones, and documents'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {!initialData && (
                <button
                  type="button"
                  onClick={() => setShowSmartPaste(!showSmartPaste)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-50 text-violet-700 border border-violet-200 text-xs font-semibold hover:bg-violet-100"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Smart Paste</span>
                </button>
              )}
              <button
                type="button"
                aria-label="Close modal"
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="p-6 overflow-y-auto space-y-4">
            {error && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            {showSmartPaste && (
              <div className="rounded-xl bg-violet-50/70 border border-violet-200 p-3.5 space-y-2">
                <label htmlFor="smart-paste-box" className="block text-xs font-semibold text-violet-900">
                  Paste an email or job snippet (Line 1: Company, Line 2: Role + optional link)
                </label>
                <textarea
                  id="smart-paste-box"
                  rows={3}
                  value={smartText}
                  onChange={(e) => setSmartText(e.target.value)}
                  placeholder="Anthropic&#10;Software Engineer&#10;Interview scheduled for next week https://anthropic.com/careers"
                  className="w-full rounded-lg border border-violet-200 bg-white px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-violet-300"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowSmartPaste(false)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSmartExtract}
                    className="px-3 py-1.5 rounded-lg bg-violet-600 text-white text-xs font-semibold hover:bg-violet-700"
                  >
                    Auto-Fill Fields
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'general' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {adminUsers && (
                  <div className="sm:col-span-2">
                    <label htmlFor="job-owner" className="block text-xs font-semibold text-slate-600 mb-1">
                      Assign to User
                    </label>
                    <select
                      id="job-owner"
                      value={form.userId}
                      onChange={(e) => setForm({ ...form, userId: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-slate-50/60 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                    >
                      <option value="">Unassigned</option>
                      {adminUsers.map((u) => (
                        <option key={u._id} value={u._id}>
                          {u.name} (@{u.username})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label htmlFor="job-role" className="block text-xs font-semibold text-slate-600 mb-1">
                    Job Title *
                  </label>
                  <input
                    id="job-role"
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    placeholder="e.g. Software Engineer"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-slate-50/60 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  />
                </div>

                <div>
                  <label htmlFor="job-company" className="block text-xs font-semibold text-slate-600 mb-1">
                    Company *
                  </label>
                  <input
                    id="job-company"
                    value={form.company}
                    onChange={(e) => setForm({ ...form, company: e.target.value })}
                    placeholder="e.g. Anthropic"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-slate-50/60 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  />
                </div>

                <div>
                  <label htmlFor="job-status" className="block text-xs font-semibold text-slate-600 mb-1">
                    Status
                  </label>
                  <select
                    id="job-status"
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-slate-50/60 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  >
                    {APPLICATION_STATUSES.map((s) => (
                      <option key={s.key} value={s.key}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="job-interest" className="block text-xs font-semibold text-slate-600 mb-1">
                    Interest
                  </label>
                  <select
                    id="job-interest"
                    value={form.interest}
                    onChange={(e) => setForm({ ...form, interest: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-slate-50/60 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  >
                    {INTEREST_OPTIONS.map((opt) => (
                      <option key={opt.key} value={opt.key}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="job-date-applied" className="block text-xs font-semibold text-slate-600 mb-1">
                    Date Applied
                  </label>
                  <input
                    id="job-date-applied"
                    type="date"
                    value={form.dateApplied}
                    onChange={(e) => setForm({ ...form, dateApplied: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-slate-50/60 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  />
                </div>

                <div>
                  <label htmlFor="job-interview-date" className="block text-xs font-semibold text-slate-600 mb-1">
                    Interview Date (Optional)
                  </label>
                  <input
                    id="job-interview-date"
                    type="date"
                    value={form.interviewDate}
                    onChange={(e) => setForm({ ...form, interviewDate: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-slate-50/60 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  />
                </div>

                <div>
                  <label htmlFor="job-location" className="block text-xs font-semibold text-slate-600 mb-1">
                    Location
                  </label>
                  <input
                    id="job-location"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    placeholder="e.g. Bengaluru / Remote"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-slate-50/60 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  />
                </div>

                <div>
                  <label htmlFor="job-salary" className="block text-xs font-semibold text-slate-600 mb-1">
                    Compensation / Salary
                  </label>
                  <input
                    id="job-salary"
                    value={form.salary}
                    onChange={(e) => setForm({ ...form, salary: e.target.value })}
                    placeholder="e.g. ₹24–32 LPA or $180k"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-slate-50/60 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  />
                </div>

                <div>
                  <label htmlFor="job-source" className="block text-xs font-semibold text-slate-600 mb-1">
                    Source
                  </label>
                  <select
                    id="job-source"
                    value={form.source}
                    onChange={(e) => setForm({ ...form, source: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-slate-50/60 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  >
                    <option value="LinkedIn">LinkedIn</option>
                    <option value="Referral">Referral</option>
                    <option value="Company Site">Company Site</option>
                    <option value="Indeed">Indeed</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="job-type" className="block text-xs font-semibold text-slate-600 mb-1">
                    Employment Type
                  </label>
                  <select
                    id="job-type"
                    value={form.employmentType}
                    onChange={(e) => setForm({ ...form, employmentType: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-slate-50/60 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  >
                    <option value="Full-time">Full-time</option>
                    <option value="Internship">Internship</option>
                    <option value="Contract">Contract</option>
                    <option value="Part-time">Part-time</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="job-link" className="block text-xs font-semibold text-slate-600 mb-1">
                    Job Link
                  </label>
                  <input
                    id="job-link"
                    value={form.jobLink}
                    onChange={(e) => setForm({ ...form, jobLink: e.target.value })}
                    placeholder="https://company.com/careers/..."
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-slate-50/60 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  />
                </div>

                <div className="flex items-center justify-between gap-4 border border-slate-200 rounded-xl px-3 py-2 bg-slate-50/60">
                  <div>
                    <div className="text-xs font-semibold text-slate-600 mb-1">Excitement Level</div>
                    <StarRating
                      value={form.excitementLevel}
                      onChange={(val) => setForm({ ...form, excitementLevel: val })}
                    />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-600 mb-1">Color</div>
                    <div className="flex items-center gap-1.5">
                      {COLOR_SWATCHES.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          aria-label={`Color ${hex}`}
                          onClick={() => setForm({ ...form, colorTag: hex })}
                          className={`w-5 h-5 rounded-full transition-transform ${
                            form.colorTag === hex ? 'ring-2 ring-offset-1 ring-slate-900 scale-110' : ''
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="job-tags" className="block text-xs font-semibold text-slate-600 mb-1">
                    Skills / Tags (comma-separated)
                  </label>
                  <input
                    id="job-tags"
                    value={form.tagsText}
                    onChange={(e) => setForm({ ...form, tagsText: e.target.value })}
                    placeholder="React, TypeScript, Node.js, System Design"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-slate-50/60 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="job-notes" className="block text-xs font-semibold text-slate-600 mb-1">
                    Notes
                  </label>
                  <textarea
                    id="job-notes"
                    rows={3}
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    placeholder="Key requirements, referral details, or interview feedback..."
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-slate-50/60 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  />
                </div>
              </div>
            )}

            {activeTab === 'timeline' && (
              <div className="space-y-4">
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2.5">
                  <div className="text-xs font-semibold text-slate-700">Add Timeline Milestone</div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      placeholder="Milestone (e.g. Tech Screen)"
                      value={newMilestone.label}
                      onChange={(e) => setNewMilestone({ ...newMilestone, label: e.target.value })}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-300"
                    />
                    <input
                      type="date"
                      value={newMilestone.date}
                      onChange={(e) => setNewMilestone({ ...newMilestone, date: e.target.value })}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-300"
                    />
                    <button
                      type="button"
                      onClick={handleAddMilestone}
                      className="inline-flex items-center justify-center gap-1 rounded-lg bg-indigo-600 text-white px-3 py-1.5 text-xs font-semibold hover:bg-indigo-700"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Event</span>
                    </button>
                  </div>
                  <input
                    placeholder="Optional milestone note..."
                    value={newMilestone.note}
                    onChange={(e) => setNewMilestone({ ...newMilestone, note: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  />
                </div>

                {form.timeline.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6">
                    No timeline events yet. Status transitions are logged automatically on save.
                  </p>
                ) : (
                  <ol className="space-y-2.5 border-l-2 border-indigo-100 ml-2 pl-4">
                    {form.timeline.map((item, idx) => (
                      <li key={idx} className="relative bg-slate-50 rounded-xl p-3 border border-slate-100">
                        <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 absolute -left-[21px] top-4 ring-4 ring-white" />
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-800">{item.label}</span>
                          <span className="text-slate-400">
                            {new Date(item.date).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </span>
                        </div>
                        {item.note && <p className="text-xs text-slate-600 mt-1">{item.note}</p>}
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            )}

            {activeTab === 'documents' && (
              <div className="space-y-3.5">
                <div>
                  <label htmlFor="doc-resume-name" className="block text-xs font-semibold text-slate-600 mb-1">
                    Resume Version Used
                  </label>
                  <input
                    id="doc-resume-name"
                    value={form.documents.resumeName}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        documents: { ...form.documents, resumeName: e.target.value },
                      })
                    }
                    placeholder="e.g. FullStack_Resume_2026_v3.pdf"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-slate-50/60 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  />
                </div>
                <div>
                  <label htmlFor="doc-resume-url" className="block text-xs font-semibold text-slate-600 mb-1">
                    Document / Portfolio Link
                  </label>
                  <input
                    id="doc-resume-url"
                    value={form.documents.resumeUrl}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        documents: { ...form.documents, resumeUrl: e.target.value },
                      })
                    }
                    placeholder="https://drive.google.com/..."
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-slate-50/60 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  />
                </div>
                <div>
                  <label htmlFor="doc-cover" className="block text-xs font-semibold text-slate-600 mb-1">
                    Cover Letter / Pitch Summary
                  </label>
                  <textarea
                    id="doc-cover"
                    rows={4}
                    value={form.documents.coverLetterNote}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        documents: { ...form.documents, coverLetterNote: e.target.value },
                      })
                    }
                    placeholder="Key talking points tailored to this company..."
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-slate-50/60 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="px-6 py-3.5 border-t border-slate-100 bg-slate-50/70 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 shadow-xs disabled:opacity-60"
            >
              {saving ? 'Saving...' : initialData ? 'Save Changes' : 'Create Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

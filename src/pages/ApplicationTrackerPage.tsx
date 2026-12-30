import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  BookmarkCheck,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Edit3,
  Trash2,
  Plus,
  Bell,
  FileText,
  Filter,
  CheckSquare,
  Square,
  Sparkles
} from 'lucide-react';
import { TrackedApplication, ApplicationStage, ResultOutcome } from '../types/index';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { sanitizeOfficialUrl } from '../utils/safeLinks';

export const ApplicationTrackerPage: React.FC = () => {
  const { user } = useAuth();
  const { language } = useLanguage();
  const [applications, setApplications] = useState<TrackedApplication[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeFilter, setActiveFilter] = useState<string>('All');
  const [editingApp, setEditingApp] = useState<TrackedApplication | null>(null);
  const [notes, setNotes] = useState<string>('');
  const [stageName, setStageName] = useState<string>('');
  const [status, setStatus] = useState<ApplicationStage>('Planning to Apply');
  const [appliedDate, setAppliedDate] = useState<string>('');
  const [examDate, setExamDate] = useState<string>('');
  const [interviewDate, setInterviewDate] = useState<string>('');
  const [resultStatus, setResultStatus] = useState<ResultOutcome>('Pending');
  const [resultNotes, setResultNotes] = useState<string>('');
  const [reminderEnabled, setReminderEnabled] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);

  const fetchApplications = async () => {
    if (!user) {
      setLoading(false);
      setApplications([]);
      return;
    }
    try {
      setLoading(true);
      const res = await api.applications.getAll();
      if (res && res.success && res.applications) {
        setApplications(res.applications);
      } else {
        setApplications([]);
      }
    } catch (err: any) {
      console.warn('Could not fetch tracked applications:', err?.message || err);
      setApplications([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, [user]);

  const stages: ApplicationStage[] = [
    'Saved',
    'Planning to Apply',
    'In Progress',
    'Applied',
    'Exam/Interview',
    'Result'
  ];

  const handleEditOpen = (app: TrackedApplication) => {
    setEditingApp(app);
    setStatus(app.status);
    setStageName(app.stageName || '');
    setNotes(app.notes || '');
    setAppliedDate(app.appliedDate || '');
    setExamDate(app.examDate || '');
    setInterviewDate(app.interviewDate || '');
    setResultStatus(app.resultStatus || 'Pending');
    setResultNotes(app.resultNotes || '');
    setReminderEnabled(app.reminderEnabled !== undefined ? app.reminderEnabled : true);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingApp) return;
    try {
      setSaving(true);
      await api.applications.update(editingApp._id, {
        status,
        stageName,
        notes,
        appliedDate,
        examDate,
        interviewDate,
        resultStatus,
        resultNotes,
        reminderEnabled
      });
      await fetchApplications();
      setEditingApp(null);
    } catch (err) {
      console.error('Failed to update application:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to stop tracking this application?')) return;
    try {
      await api.applications.remove(id);
      setApplications(prev => prev.filter(a => a._id !== id));
    } catch (err) {
      console.error('Failed to delete application:', err);
    }
  };

  const filteredApps = applications.filter(a => {
    if (activeFilter === 'All') return true;
    return a.status === activeFilter;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200">
            <BookmarkCheck className="w-4 h-4 text-emerald-600" />
            <span>{language === 'ta' ? 'விண்ணப்ப கண்காணிப்பு மையம்' : 'Deadline & Application Tracker'}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {language === 'ta' ? 'எனது அரசு விண்ணப்பங்கள் & தேர்வுகள்' : 'Application Progress & Deadline Tracker'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">
            {language === 'ta'
              ? 'விண்ணப்பங்களை சேமித்து, நிலையை மாற்றி, காலக்கெடு நினைவூட்டல்கள் மற்றும் தேர்வு முடிவுகளை நிர்வகிக்கவும்.'
              : 'Track each milestone: Saved → Planning → In Progress → Applied → Exam/Interview → Result. Keep private notes and countdown deadlines.'}
          </p>
        </div>

        <Link
          to="/opportunities"
          className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-colors shadow-xs flex items-center gap-2 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>{language === 'ta' ? 'புதிய வாய்ப்பைச் சேர்' : 'Track New Opportunity'}</span>
        </Link>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-slate-200 text-xs">
        <button
          onClick={() => setActiveFilter('All')}
          className={`px-3.5 py-2 rounded-xl font-bold transition-colors shrink-0 ${
            activeFilter === 'All'
              ? 'bg-[#582C83] text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          All ({applications.length})
        </button>
        {stages.map(st => {
          const count = applications.filter(a => a.status === st).length;
          return (
            <button
              key={st}
              onClick={() => setActiveFilter(st)}
              className={`px-3 py-2 rounded-xl font-semibold transition-colors shrink-0 flex items-center gap-1.5 ${
                activeFilter === st
                  ? 'bg-[#582C83] text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <span>{st}</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                activeFilter === st ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
              }`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Application List */}
      {loading ? (
        <div className="py-16 text-center space-y-3">
          <div className="w-10 h-10 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs text-slate-500">Loading tracked applications...</p>
        </div>
      ) : filteredApps.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-4">
          <div className="w-14 h-14 bg-purple-50 text-[#582C83] rounded-2xl flex items-center justify-center mx-auto">
            <BookmarkCheck className="w-8 h-8" />
          </div>
          {!user ? (
            <>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-900">
                  {language === 'ta' ? 'விண்ணப்பங்களை கண்காணிக்க உள்நுழையவும்' : 'Sign In to Access Your Application Tracker'}
                </h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                  {language === 'ta'
                    ? 'உங்கள் அரசு விண்ணப்பங்கள், தேர்வுகள் மற்றும் காலக்கெடு நினைவூட்டல்களை ஒத்திசைக்க உள்நுழையவும்.'
                    : 'Track each milestone: Saved → Planning → In Progress → Applied → Exam/Interview → Result. Keep private notes and countdown deadlines across devices.'}
                </p>
              </div>
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 px-6 py-2.5 bg-slate-900 text-white text-xs font-bold rounded-xl hover:bg-slate-800 transition-colors shadow-xs"
              >
                <span>{language === 'ta' ? 'உள்நுழைக' : 'Sign In to Your Account'}</span>
              </Link>
            </>
          ) : (
            <>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-900">
                  {language === 'ta' ? 'இந்த நிலையில் எந்த விண்ணப்பமும் இல்லை' : 'No Applications In This Stage'}
                </h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                  {language === 'ta'
                    ? 'அரசுத் தேர்வுகள், உதவித்தொகைகள் அல்லது தொழில் மானியங்களை உங்கள் டிராக்கரில் சேர்த்து கண்காணிக்கத் தொடங்குங்கள்.'
                    : 'Browse verified schemes, exams, scholarships, and jobs. Click "Track" on any opportunity card to monitor its deadlines here.'}
                </p>
              </div>
              <Link
                to="/opportunities"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-slate-900 text-white text-xs font-bold rounded-xl hover:bg-slate-800 transition-colors"
              >
                <Sparkles className="w-4 h-4 text-emerald-400" />
                <span>Explore Opportunities</span>
              </Link>
            </>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredApps.map(app => {
            const opp = app.opportunity;
            const hasDeadline = Boolean(
              opp?.applicationDeadline &&
                opp.applicationDeadline.trim() !== '' &&
                !isNaN(new Date(opp.applicationDeadline).getTime())
            );

            return (
              <div
                key={app._id}
                className="bg-white rounded-2xl border border-slate-200 hover:border-slate-300 transition-all p-5 shadow-xs flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  {/* Status Pill & Actions */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-purple-50 text-[#582C83] border border-purple-200">
                      <span>{app.status}</span>
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleEditOpen(app)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                        title="Edit progress and notes"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(app._id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        title="Remove tracking"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Title */}
                  <Link
                    to={opp ? `/opportunities/${opp._id}` : '#'}
                    className="block text-base font-bold text-slate-900 hover:text-[#582C83] transition-colors line-clamp-2 leading-snug"
                  >
                    {opp ? opp.title : 'Opportunity Reference'}
                  </Link>

                  {/* Opportunity Metadata */}
                  {opp && (
                    <div className="flex items-center gap-2 text-xs text-slate-500 font-medium flex-wrap">
                      <span className="text-[#582C83]">{opp.type}</span>
                      <span>•</span>
                      <span>{opp.state}</span>
                      {opp.officialSourceName && (
                        <>
                          <span>•</span>
                          <span className="truncate max-w-[130px]">{opp.officialSourceName}</span>
                        </>
                      )}
                    </div>
                  )}

                  {/* Stage Snapshot */}
                  {app.stageName && (
                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 text-xs text-slate-700 space-y-0.5">
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                        Current Step
                      </span>
                      <p className="font-semibold text-slate-900">{app.stageName}</p>
                    </div>
                  )}

                  {/* Key Dates (Applied / Exam / Interview) */}
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {app.appliedDate && (
                      <div className="p-2 bg-slate-50 rounded-lg">
                        <span className="text-[10px] text-slate-400 block">Applied Date</span>
                        <span className="font-medium text-slate-800">{app.appliedDate}</span>
                      </div>
                    )}
                    {app.examDate && (
                      <div className="p-2 bg-purple-50 rounded-lg">
                        <span className="text-[10px] text-purple-600 block">Exam Date</span>
                        <span className="font-medium text-purple-900">{app.examDate}</span>
                      </div>
                    )}
                  </div>

                  {/* Private Notes */}
                  {app.notes && (
                    <div className="text-xs text-slate-600 bg-amber-50/50 p-2.5 rounded-xl border border-amber-100/80 leading-relaxed italic">
                      "{app.notes}"
                    </div>
                  )}
                </div>

                {/* Footer Controls */}
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>
                        {hasDeadline ? `Deadline: ${opp?.applicationDeadline}` : 'Ongoing Scheme'}
                      </span>
                    </span>
                    {app.reminderEnabled && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-medium">
                        <Bell className="w-3 h-3" />
                        <span>Alerts active</span>
                      </span>
                    )}
                  </div>

                  {opp && (
                    <div className="grid grid-cols-2 gap-1.5 pt-1">
                      <a
                        href={sanitizeOfficialUrl(opp.officialDetailsUrl || opp.officialSourceUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl text-center flex items-center justify-center gap-1 transition-colors"
                      >
                        <FileText className="w-3 h-3 text-slate-600" />
                        <span className="truncate">Circular</span>
                      </a>
                      <a
                        href={sanitizeOfficialUrl(opp.officialApplicationUrl || opp.officialSourceUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl text-center flex items-center justify-center gap-1 transition-colors"
                      >
                        <span>Portal</span>
                        <ExternalLink className="w-3 h-3 text-slate-400" />
                      </a>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit Application Modal */}
      {editingApp && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150"
        >
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Update Application Progress</h3>
              <button
                onClick={() => setEditingApp(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleUpdate} className="p-6 space-y-4 overflow-y-auto">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">Application Stage</label>
                <select
                  value={status}
                  onChange={e => setStatus(e.target.value as ApplicationStage)}
                  className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-300 bg-white font-medium text-slate-800"
                >
                  {stages.map(st => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">Current Step / Action Item</label>
                <input
                  type="text"
                  value={stageName}
                  onChange={e => setStageName(e.target.value)}
                  placeholder="e.g. Hall Ticket Downloaded / Fee Paid / Interview on 24th"
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 text-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">Applied Date</label>
                  <input
                    type="date"
                    value={appliedDate}
                    onChange={e => setAppliedDate(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 text-slate-800"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">Exam Date</label>
                  <input
                    type="date"
                    value={examDate}
                    onChange={e => setExamDate(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 text-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">Interview Date</label>
                  <input
                    type="date"
                    value={interviewDate}
                    onChange={e => setInterviewDate(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 text-slate-800"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">Result Outcome</label>
                  <select
                    value={resultStatus}
                    onChange={e => setResultStatus(e.target.value as ResultOutcome)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 text-slate-800"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Selected">Selected / Qualified</option>
                    <option value="Waitlisted">Waitlisted</option>
                    <option value="Not Selected">Not Selected</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">Private Notes & Registration Ref Number</label>
                <textarea
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  rows={3}
                  placeholder="Record application number, exam center, roll number, login credentials notes..."
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 text-slate-800 resize-none leading-relaxed"
                />
              </div>

              <div className="pt-2 flex items-center justify-between">
                <label className="flex items-center gap-2 text-xs text-slate-700 font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={reminderEnabled}
                    onChange={e => setReminderEnabled(e.target.checked)}
                    className="rounded text-[#582C83]"
                  />
                  <span>Enable deadline reminders</span>
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingApp(null)}
                    className="px-4 py-2 text-xs text-slate-600 hover:text-slate-900"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2 bg-[#582C83] text-white text-xs font-bold rounded-xl hover:bg-[#462368] transition-colors"
                  >
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

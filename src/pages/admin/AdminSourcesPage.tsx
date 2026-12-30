import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  PlusCircle, 
  Play, 
  ExternalLink, 
  ArrowLeft, 
  X, 
  Terminal, 
  Power 
} from 'lucide-react';
import { api } from '../../services/api';
import { OfficialSource, CollectionMethod } from '../../types/index';

export const AdminSourcesPage: React.FC = () => {
  const [sources, setSources] = useState<OfficialSource[]>([]);
  const [loading, setLoading] = useState(true);
  const [collectingId, setCollectingId] = useState<string | null>(null);
  const [logModal, setLogModal] = useState<{ open: boolean; title: string; logs: string[]; result?: any }>({
    open: false,
    title: '',
    logs: []
  });

  const [showAddForm, setShowAddForm] = useState(false);
  const [newSource, setNewSource] = useState({
    name: '',
    officialUrl: '',
    category: 'Scholarships',
    collectionMethod: 'API' as CollectionMethod,
    active: true,
    notes: ''
  });
  const [formError, setFormError] = useState<string | null>(null);

  const fetchSources = async () => {
    try {
      setLoading(true);
      const res = await api.admin.getSources();
      if (res.success && res.sources) {
        setSources(res.sources);
      }
    } catch (err) {
      console.warn('Sources load fallback triggered:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSources();
  }, []);

  const handleToggleActive = async (source: OfficialSource) => {
    try {
      await api.admin.updateSource(source._id, { active: !source.active });
      setSources(prev => prev.map(s => s._id === source._id ? { ...s, active: !s.active } : s));
    } catch (err: any) {
      alert(err.message || 'Failed to update status.');
    }
  };

  const handleTriggerCollect = async (source: OfficialSource) => {
    try {
      setCollectingId(source._id);
      const res = await api.admin.triggerCollection(source._id);
      if (res.success && res.result) {
        setLogModal({
          open: true,
          title: `Collection Log: ${source.name}`,
          logs: res.result.logs || [],
          result: res.result
        });
        fetchSources();
      }
    } catch (err: any) {
      alert(err.message || 'Collection failed.');
    } finally {
      setCollectingId(null);
    }
  };

  const handleCreateSource = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      new URL(newSource.officialUrl);
    } catch {
      setFormError('Please enter a valid URL.');
      return;
    }

    try {
      const res = await api.admin.createSource(newSource);
      if (res.success) {
        setShowAddForm(false);
        setNewSource({
          name: '',
          officialUrl: '',
          category: 'Scholarships',
          collectionMethod: 'API',
          active: true,
          notes: ''
        });
        fetchSources();
      } else {
        setFormError(res.message || 'Failed to create source.');
      }
    } catch (err: any) {
      setFormError(err.message || 'Network error.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            to="/admin"
            className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Admin Control Center</span>
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Official Source Connectors
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure APIs, RSS feeds, permitted bulletin extraction, and manual verified gateways.
          </p>
        </div>

        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors self-start sm:self-auto shadow-xs"
        >
          <PlusCircle className="w-4 h-4" />
          <span>{showAddForm ? 'Close Source Form' : 'Register Official Source'}</span>
        </button>
      </div>

      {/* Add Source Form Drawer */}
      {showAddForm && (
        <form onSubmit={handleCreateSource} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-sm animate-in fade-in duration-150">
          <h2 className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2">
            Register New Official Portal
          </h2>
          {formError && (
            <p className="text-xs text-rose-600 bg-rose-50 p-2 rounded-lg">{formError}</p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Official Authority / Portal Name *</label>
              <input
                type="text"
                required
                value={newSource.name}
                onChange={(e) => setNewSource({ ...newSource, name: e.target.value })}
                placeholder="e.g. Directorate of Industries and Commerce (IC & DIC Tamil Nadu)"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Official Portal URL *</label>
              <input
                type="url"
                required
                value={newSource.officialUrl}
                onChange={(e) => setNewSource({ ...newSource, officialUrl: e.target.value })}
                placeholder="https://msmeonline.tn.gov.in"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
              <select
                value={newSource.category}
                onChange={(e) => setNewSource({ ...newSource, category: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              >
                <option value="Scholarships">Scholarships</option>
                <option value="Competitive Exams">Competitive Exams</option>
                <option value="Government Schemes">Government Schemes</option>
                <option value="Government Jobs">Government Jobs</option>
                <option value="Entrepreneurship">Entrepreneurship</option>
                <option value="Welfare">Welfare</option>
                <option value="Agriculture">Agriculture</option>
                <option value="Housing">Housing</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Collection Channel</label>
              <select
                value={newSource.collectionMethod}
                onChange={(e) => setNewSource({ ...newSource, collectionMethod: e.target.value as any })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              >
                <option value="API">Official Open Data API</option>
                <option value="RSS">RSS / Atom Bulletin Feed</option>
                <option value="WEB">Permitted Public Bulletin Extraction</option>
                <option value="PDF">Public Official Gazette PDF Extraction</option>
                <option value="MANUAL">Manual Verified Entry</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Technical Notes / Policy</label>
            <input
              type="text"
              value={newSource.notes}
              onChange={(e) => setNewSource({ ...newSource, notes: e.target.value })}
              placeholder="e.g. Adheres to rate limits; no CAPTCHA bypass attempted."
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
            >
              Save Source
            </button>
          </div>
        </form>
      )}

      {/* Sources Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50 text-[11px] font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Portal Authority</th>
                <th className="py-3 px-4">Channel</th>
                <th className="py-3 px-4">Last Checked</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">State</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    Loading sources...
                  </td>
                </tr>
              ) : sources.length > 0 ? (
                sources.map((source) => (
                  <tr key={source._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 max-w-xs">
                      <p className="font-semibold text-slate-900">{source.name}</p>
                      <a
                        href={source.officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] text-slate-400 hover:text-emerald-700 font-mono inline-flex items-center gap-1 truncate max-w-full"
                      >
                        <span className="truncate">{source.officialUrl}</span>
                        <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                      </a>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="font-mono text-slate-700 bg-slate-100 px-2 py-0.5 rounded text-[11px]">
                        {source.collectionMethod}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap font-mono text-[11px] text-slate-500">
                      {source.lastChecked ? new Date(source.lastChecked).toLocaleString() : 'Never'}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                        source.lastStatus === 'Success'
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : source.lastStatus === 'Error'
                            ? 'bg-rose-50 text-rose-800 border border-rose-200'
                            : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}>
                        {source.lastStatus || 'Pending'}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <button
                        onClick={() => handleToggleActive(source)}
                        className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded transition-colors ${
                          source.active ? 'text-emerald-700 bg-emerald-50' : 'text-slate-400 bg-slate-100'
                        }`}
                      >
                        <Power className="w-3 h-3" />
                        <span>{source.active ? 'Active' : 'Disabled'}</span>
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        onClick={() => handleTriggerCollect(source)}
                        disabled={collectingId === source._id || !source.active}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors disabled:opacity-50"
                      >
                        <Play className={`w-3 h-3 ${collectingId === source._id ? 'animate-spin' : ''}`} />
                        <span>{collectingId === source._id ? 'Collecting...' : 'Run Collection'}</span>
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No sources configured.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Log Modal for Collection Runs */}
      {logModal.open && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-950 text-slate-200 border border-slate-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl space-y-3">
            <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-900/50">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-emerald-400" />
                <h3 className="text-xs font-mono font-semibold text-white">{logModal.title}</h3>
              </div>
              <button
                onClick={() => setLogModal({ ...logModal, open: false })}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {logModal.result && (
              <div className="px-4 grid grid-cols-4 gap-2 text-xs font-mono py-1 border-b border-slate-800/80">
                <div className="text-slate-400">Items: <span className="text-white font-bold">{logModal.result.collectedCount}</span></div>
                <div className="text-slate-400">New: <span className="text-emerald-400 font-bold">{logModal.result.newCount}</span></div>
                <div className="text-slate-400">Updated: <span className="text-blue-400 font-bold">{logModal.result.updatedCount}</span></div>
                <div className="text-slate-400">Duplicates: <span className="text-slate-300 font-bold">{logModal.result.duplicateCount}</span></div>
              </div>
            )}

            <div className="p-4 max-h-80 overflow-y-auto font-mono text-[11px] text-slate-300 space-y-1.5 bg-black/40 rounded-lg mx-4">
              {logModal.logs.map((log, i) => (
                <p key={i} className="leading-relaxed">{log}</p>
              ))}
            </div>

            <div className="p-4 border-t border-slate-800 flex justify-end">
              <button
                onClick={() => setLogModal({ ...logModal, open: false })}
                className="px-4 py-1.5 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors"
              >
                Dismiss Log
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

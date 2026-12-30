import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  PlusCircle,
  ExternalLink,
  Search,
  CheckCircle2,
  ArrowLeft,
  ShieldCheck,
  Eye,
  Trash2,
  Edit3,
  CopyCheck,
  AlertTriangle,
  Power
} from 'lucide-react';
import { api } from '../../services/api';
import { Opportunity } from '../../types/index';
import { BENEFICIARY_CATEGORIES, SCHEME_APPLICATION_STATUSES } from '../../utils/beneficiaryOptions';

export const AdminOpportunitiesPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [welfareOnly, setWelfareOnly] = useState(searchParams.get('welfare') === 'true');
  const [beneficiaryFilter, setBeneficiaryFilter] = useState('All');
  const [schemeStatusFilter, setSchemeStatusFilter] = useState('All');

  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmDeleteTarget, setConfirmDeleteTarget] = useState<{ id: string; title: string } | null>(null);
  const [dupResult, setDupResult] = useState<{ count: number; duplicates: any[] } | null>(null);
  const [checkingDups, setCheckingDups] = useState(false);

  const fetchOpportunities = async () => {
    try {
      setLoading(true);
      const res = await api.opportunities.getAll({
        sort: 'newest',
        includeArchived: 'true',
        includeInactive: 'true',
        includeIneligible: 'true'
      });
      if (res.success && res.opportunities) {
        setOpportunities(res.opportunities);
      }
    } catch (err) {
      console.warn('Opportunities load fallback triggered:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOpportunities();
  }, []);

  const showToast = (msg: string) => {
    setStatusMsg(msg);
    setErrorMsg(null);
    setTimeout(() => setStatusMsg(null), 4000);
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteTarget) return;
    try {
      const res = await api.admin.deleteOpportunity(confirmDeleteTarget.id);
      if (res.success) {
        setOpportunities((prev) => prev.filter((o) => o._id !== confirmDeleteTarget.id));
        showToast(`Deleted "${confirmDeleteTarget.title}".`);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to delete opportunity.');
    } finally {
      setConfirmDeleteTarget(null);
    }
  };

  const handleUpdateStatus = async (
    id: string,
    payload: {
      status?: string;
      verificationStatus?: string;
      schemeApplicationStatus?: string;
      isActive?: boolean;
    }
  ) => {
    try {
      const res = await api.admin.updateStatus(id, payload);
      if (res.success) {
        setOpportunities((prev) =>
          prev.map((o) =>
            o._id === id
              ? ({
                  ...o,
                  ...payload
                } as Opportunity)
              : o
          )
        );
        showToast('Scheme/opportunity status updated successfully.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update status.');
    }
  };

  const handleDetectDuplicates = async () => {
    try {
      setCheckingDups(true);
      const res = await api.admin.detectDuplicates();
      if (res.success) {
        setDupResult({ count: res.count, duplicates: res.duplicates || [] });
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to run duplicate check.');
    } finally {
      setCheckingDups(false);
    }
  };

  const filtered = opportunities.filter((o) => {
    const q = search.toLowerCase();
    const matchesSearch =
      o.title.toLowerCase().includes(q) ||
      (o.schemeId && o.schemeId.toLowerCase().includes(q)) ||
      o.type.toLowerCase().includes(q) ||
      o.state.toLowerCase().includes(q) ||
      (o.officialSourceName && o.officialSourceName.toLowerCase().includes(q));

    if (!matchesSearch) return false;
    if (welfareOnly && !o.isTNWelfareScheme) return false;
    if (typeFilter !== 'All' && o.type !== typeFilter) return false;
    if (statusFilter !== 'All' && o.status !== statusFilter) return false;
    if (
      beneficiaryFilter !== 'All' &&
      !(o.beneficiaryCategories || []).includes(beneficiaryFilter)
    ) {
      return false;
    }
    if (
      schemeStatusFilter !== 'All' &&
      (o.schemeApplicationStatus || 'Open') !== schemeStatusFilter
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Header */}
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
            Opportunity & TN Welfare Catalog Management
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Create, edit, verify, activate/deactivate schemes, manage TN beneficiary categories, and audit duplicates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleDetectDuplicates}
            disabled={checkingDups}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#582C83] bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-lg transition-colors"
          >
            <CopyCheck className="w-4 h-4" />
            <span>{checkingDups ? 'Checking...' : 'Check Duplicates'}</span>
          </button>
          <Link
            to="/admin/opportunities/new"
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors shadow-xs"
          >
            <PlusCircle className="w-4 h-4 text-emerald-400" />
            <span>Add New Scheme / Opportunity</span>
          </Link>
        </div>
      </div>

      {statusMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 bg-rose-50 border border-rose-300 text-rose-900 text-xs rounded-xl flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Duplicate Detection Results Panel */}
      {dupResult && (
        <div className="bg-white border border-purple-200 rounded-2xl p-4 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold text-slate-900">
              Duplicate Detection Result: {dupResult.count} potential duplicate(s) found
            </h2>
            <button
              type="button"
              onClick={() => setDupResult(null)}
              className="text-xs text-slate-500 hover:text-slate-800"
            >
              Dismiss
            </button>
          </div>
          {dupResult.count === 0 ? (
            <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg p-2.5">
              Zero duplicate Scheme IDs or titles detected across {opportunities.length} catalog records.
            </p>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {dupResult.duplicates.map((d, idx) => (
                <div key={idx} className="text-xs p-2.5 rounded-lg bg-amber-50 border border-amber-200">
                  <span className="font-bold text-amber-900">{d.matchType}:</span>{' '}
                  <span className="text-slate-800">
                    "{d.item1?.title}" ({d.item1?.schemeId || d.item1?._id}) vs "{d.item2?.title}" (
                    {d.item2?.schemeId || d.item2?._id})
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Inline Delete Confirmation */}
      {confirmDeleteTarget && (
        <div className="p-4 bg-rose-50 border border-rose-300 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs font-semibold text-rose-900">
            Permanently delete "{confirmDeleteTarget.title}" from the repository?
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmDeleteTarget(null)}
              className="px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 text-slate-700 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              className="px-3 py-1.5 text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700 rounded-lg"
            >
              Confirm Delete
            </button>
          </div>
        </div>
      )}

      {/* Filter and Search Bar Row */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-xs">
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Scheme ID, title, department, or state..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl outline-hidden focus:border-[#582C83]"
            />
          </div>

          <button
            type="button"
            onClick={() => setWelfareOnly((v) => !v)}
            className={`px-3 py-2 text-xs font-semibold rounded-xl border transition-colors shrink-0 ${
              welfareOnly
                ? 'bg-[#582C83] text-white border-[#582C83]'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {welfareOnly ? 'Showing TN Welfare Only' : 'Filter: TN Welfare Schemes'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-xl bg-white text-slate-700 outline-hidden"
          >
            <option value="All">All Types</option>
            <option value="Government Scheme">Government Scheme</option>
            <option value="Welfare">Welfare</option>
            <option value="Scholarship">Scholarship</option>
            <option value="Competitive Exam">Competitive Exam</option>
            <option value="Government Job">Government Job</option>
            <option value="Entrepreneurship">Entrepreneurship</option>
            <option value="Skill Development">Skill Development</option>
          </select>

          <select
            value={beneficiaryFilter}
            onChange={(e) => setBeneficiaryFilter(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-xl bg-white text-slate-700 outline-hidden"
          >
            <option value="All">All Beneficiary Categories</option>
            {BENEFICIARY_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>

          <select
            value={schemeStatusFilter}
            onChange={(e) => setSchemeStatusFilter(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-xl bg-white text-slate-700 outline-hidden"
          >
            <option value="All">All Scheme App Statuses</option>
            {SCHEME_APPLICATION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-xl bg-white text-slate-700 outline-hidden"
          >
            <option value="All">All Catalog Statuses</option>
            <option value="Active">Active (Published)</option>
            <option value="Closing Soon">Closing Soon</option>
            <option value="Closed">Closed / Expired</option>
            <option value="Archived">Archived (Unpublished)</option>
          </select>

          <span className="ml-auto text-[11px] font-mono text-slate-500">
            Showing {filtered.length} of {opportunities.length}
          </span>
        </div>
      </div>

      {/* Opportunities Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50 text-[11px] font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Title & Beneficiary Tags</th>
                <th className="py-3 px-4">State & Portal</th>
                <th className="py-3 px-4">Scheme / App Status</th>
                <th className="py-3 px-4">Catalog / Active</th>
                <th className="py-3 px-4 text-right">Administrative Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400">
                    Loading catalog...
                  </td>
                </tr>
              ) : filtered.length > 0 ? (
                filtered.map((opp) => {
                  const isActiveFlag = opp.isActive !== false;
                  return (
                    <tr key={opp._id} className={`hover:bg-slate-50/70 transition-colors ${!isActiveFlag ? 'opacity-65 bg-slate-50/40' : ''}`}>
                      <td className="py-3 px-4 max-w-sm">
                        <div className="flex items-center gap-1.5">
                          {opp.schemeId && (
                            <span className="px-1.5 py-0.5 rounded bg-purple-100 text-[#582C83] font-mono text-[10px] font-bold shrink-0">
                              {opp.schemeId}
                            </span>
                          )}
                          <p className="font-semibold text-slate-900 line-clamp-1">{opp.title}</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-1 text-[10px] text-slate-500 mt-1">
                          <span className="font-medium text-[#582C83]">{opp.type}</span>
                          {(opp.beneficiaryCategories || []).slice(0, 3).map((bc) => (
                            <span key={bc} className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                              {bc}
                            </span>
                          ))}
                          {(opp.beneficiaryCategories || []).length > 3 && (
                            <span className="text-slate-400">+{(opp.beneficiaryCategories || []).length - 3}</span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <p className="text-slate-800 font-medium">{opp.state}</p>
                        <a
                          href={opp.officialSourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] text-slate-500 hover:text-emerald-700 inline-flex items-center gap-1 max-w-[180px]"
                        >
                          <span className="truncate">{opp.officialSourceName}</span>
                          <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                        </a>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <select
                          aria-label={`Scheme application status for ${opp.title}`}
                          value={opp.schemeApplicationStatus || 'Open'}
                          onChange={(e) =>
                            handleUpdateStatus(opp._id, { schemeApplicationStatus: e.target.value })
                          }
                          className="px-2 py-1 text-[11px] font-semibold border border-slate-200 rounded-lg bg-white text-slate-800"
                        >
                          {SCHEME_APPLICATION_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                              opp.status === 'Active'
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : opp.status === 'Closed'
                                ? 'bg-rose-50 text-rose-800 border border-rose-200'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {opp.status}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                              isActiveFlag ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {isActiveFlag ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                        <Link
                          to={`/admin/opportunities/${opp._id}/edit`}
                          className="px-2 py-1 text-[11px] font-medium text-[#582C83] bg-purple-50 hover:bg-purple-100 rounded inline-flex items-center gap-1"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Edit</span>
                        </Link>

                        <button
                          type="button"
                          onClick={() => handleUpdateStatus(opp._id, { isActive: !isActiveFlag })}
                          className={`px-2 py-1 text-[11px] font-medium rounded inline-flex items-center gap-1 ${
                            isActiveFlag
                              ? 'text-amber-700 bg-amber-50 hover:bg-amber-100'
                              : 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                          }`}
                        >
                          <Power className="w-3 h-3" />
                          <span>{isActiveFlag ? 'Deactivate' : 'Activate'}</span>
                        </button>

                        <Link
                          to={`/opportunities/${opp._id}`}
                          className="px-2 py-1 text-[11px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded inline-flex items-center gap-1"
                        >
                          <Eye className="w-3 h-3" />
                          <span>View</span>
                        </Link>

                        <button
                          type="button"
                          onClick={() => setConfirmDeleteTarget({ id: opp._id, title: opp.title })}
                          className="p-1 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded"
                          title="Delete permanently"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400">
                    No matching schemes or opportunities found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

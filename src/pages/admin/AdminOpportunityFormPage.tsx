import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { ArrowLeft, Save, AlertCircle, ShieldCheck } from 'lucide-react';
import { api } from '../../services/api';
import {
  BENEFICIARY_CATEGORIES,
  MARITAL_STATUS_OPTIONS,
  SCHEME_APPLICATION_STATUSES,
  TN_WELFARE_MAIN_GROUPS
} from '../../utils/beneficiaryOptions';

export const AdminOpportunityFormPage: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);

  const [formData, setFormData] = useState({
    title: '',
    type: 'Government Scheme',
    description: '',
    purpose: '',
    fundingAmount: '',
    fundingType: 'Capital Subsidy',
    fundingCategory: 'Business Loans & Subsidies',
    implementingAgency: '',
    interestSubvention: '',
    promoterContribution: '',
    trainingRequirement: '',
    collateralRequirement: 'No Collateral Required',
    specialFeatures: '',
    state: 'Tamil Nadu',
    district: 'All Districts',
    eligibility: '',
    education: 'All',
    category: 'All',
    ageMin: 18,
    ageMax: 99,
    incomeCriteria: '',
    genderCriteria: 'All',
    disabilityCriteria: 'All',
    applicationStartDate: new Date().toISOString().split('T')[0],
    applicationDeadline: '',
    requiredDocuments: 'Aadhaar Card, Smart Ration Card, Bank Account Passbook',
    officialSourceName: 'Social Welfare and Women Empowerment Department, TN',
    officialSourceUrl: 'https://www.tnesevai.tn.gov.in/',
    officialDetailsUrl: 'https://www.tnesevai.tn.gov.in/',
    officialApplicationUrl: 'https://www.tnesevai.tn.gov.in/',
    lastVerified: new Date().toISOString().split('T')[0],
    status: 'Active',
    // TN Welfare Schema fields
    isTNWelfareScheme: true,
    schemeId: '',
    governmentType: 'State',
    implementingDepartment: 'Social Welfare and Women Empowerment Department, TN',
    mainBeneficiaryCategory: 'Women',
    beneficiaryCategories: ['Women'] as string[],
    targetBeneficiary: '',
    benefits: '',
    benefitType: 'Monthly Pension / Allowance',
    benefitAmount: '',
    maritalStatusCriteria: [] as string[],
    numberOfChildrenCriteria: '' as string | number,
    childrenGenderCriteria: 'Any',
    disabilityPercentageMin: '' as string | number,
    disabilityCertificateRequired: false,
    welfareBoardRequired: false,
    applicationMethod: 'Online / e-Sevai',
    schemeApplicationStatus: 'Open',
    verificationNotes: '',
    isActive: true
  });

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingRecord, setLoadingRecord] = useState(isEditing);

  useEffect(() => {
    if (!id) return;
    let active = true;
    const loadExisting = async () => {
      try {
        setLoadingRecord(true);
        const res = await api.opportunities.getById(id);
        if (active && res.success && res.opportunity) {
          const o = res.opportunity;
          setFormData({
            title: o.title || '',
            type: o.type || 'Government Scheme',
            description: o.description || '',
            purpose: o.purpose || '',
            fundingAmount: o.fundingAmount || '',
            fundingType: o.fundingType || 'Capital Subsidy',
            fundingCategory: o.fundingCategory || 'Business Loans & Subsidies',
            implementingAgency: o.implementingAgency || '',
            interestSubvention: o.interestSubvention || '',
            promoterContribution: o.promoterContribution || '',
            trainingRequirement: o.trainingRequirement || '',
            collateralRequirement: o.collateralRequirement || 'No Collateral Required',
            specialFeatures: o.specialFeatures || '',
            state: o.state || 'Tamil Nadu',
            district: o.district || 'All Districts',
            eligibility: o.eligibility || '',
            education: Array.isArray(o.education) ? o.education.join(', ') : o.education || 'All',
            category: Array.isArray(o.category) ? o.category.join(', ') : o.category || 'All',
            ageMin: o.ageMin ?? 0,
            ageMax: o.ageMax ?? 99,
            incomeCriteria: o.incomeCriteria || '',
            genderCriteria: o.genderCriteria || 'All',
            disabilityCriteria: o.disabilityCriteria || 'All',
            applicationStartDate: o.applicationStartDate || '',
            applicationDeadline: o.applicationDeadline || '',
            requiredDocuments: Array.isArray(o.requiredDocuments)
              ? o.requiredDocuments.join(', ')
              : o.requiredDocuments || '',
            officialSourceName: o.officialSourceName || '',
            officialSourceUrl: o.officialSourceUrl || '',
            officialDetailsUrl: o.officialDetailsUrl || o.officialSourceUrl || '',
            officialApplicationUrl: o.officialApplicationUrl || o.officialSourceUrl || '',
            lastVerified: o.lastVerified || new Date().toISOString().split('T')[0],
            status: o.status || 'Active',
            isTNWelfareScheme: Boolean(o.isTNWelfareScheme),
            schemeId: o.schemeId || '',
            governmentType: o.governmentType || 'State',
            implementingDepartment: o.implementingDepartment || o.officialSourceName || '',
            mainBeneficiaryCategory: o.mainBeneficiaryCategory || 'General Public',
            beneficiaryCategories: Array.isArray(o.beneficiaryCategories) ? o.beneficiaryCategories : [],
            targetBeneficiary: o.targetBeneficiary || '',
            benefits: o.benefits || '',
            benefitType: o.benefitType || 'Cash Grant',
            benefitAmount: o.benefitAmount || '',
            maritalStatusCriteria: Array.isArray(o.maritalStatusCriteria) ? o.maritalStatusCriteria : [],
            numberOfChildrenCriteria:
              o.numberOfChildrenCriteria !== undefined && o.numberOfChildrenCriteria !== null
                ? o.numberOfChildrenCriteria
                : '',
            childrenGenderCriteria: o.childrenGenderCriteria || 'Any',
            disabilityPercentageMin:
              o.disabilityPercentageMin !== undefined && o.disabilityPercentageMin !== null
                ? o.disabilityPercentageMin
                : '',
            disabilityCertificateRequired: Boolean(o.disabilityCertificateRequired),
            welfareBoardRequired: Boolean(o.welfareBoardRequired),
            applicationMethod: o.applicationMethod || 'Online / e-Sevai',
            schemeApplicationStatus: o.schemeApplicationStatus || 'Open',
            verificationNotes: o.verificationNotes || '',
            isActive: o.isActive !== false
          });
        }
      } catch (err: any) {
        if (active) setError(err.message || 'Unable to load opportunity record.');
      } finally {
        if (active) setLoadingRecord(false);
      }
    };
    loadExisting();
    return () => {
      active = false;
    };
  }, [id]);

  const isValidUrl = (str: string) => {
    try {
      const u = new URL(str);
      return u.protocol === 'http:' || u.protocol === 'https:';
    } catch {
      return false;
    }
  };

  const toggleBeneficiaryCategory = (cat: string) => {
    setFormData((prev) => ({
      ...prev,
      beneficiaryCategories: prev.beneficiaryCategories.includes(cat)
        ? prev.beneficiaryCategories.filter((c) => c !== cat)
        : [...prev.beneficiaryCategories, cat]
    }));
  };

  const toggleMaritalCriteria = (m: string) => {
    setFormData((prev) => ({
      ...prev,
      maritalStatusCriteria: prev.maritalStatusCriteria.includes(m)
        ? prev.maritalStatusCriteria.filter((x) => x !== m)
        : [...prev.maritalStatusCriteria, m]
    }));
  };

  const isDeadlineOptional =
    formData.isTNWelfareScheme ||
    ['Government Scheme', 'Welfare', 'Housing', 'Agriculture'].includes(formData.type) ||
    ['Continuing Service', 'Open', 'To Be Verified', 'Periodic', 'Not Accepting'].includes(
      formData.schemeApplicationStatus
    );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isValidUrl(formData.officialSourceUrl)) {
      setError('Official Source URL must be a valid http or https web URL.');
      return;
    }
    if (formData.officialApplicationUrl && !isValidUrl(formData.officialApplicationUrl)) {
      setError('Official Application URL must be a valid http or https web URL.');
      return;
    }
    if (!isDeadlineOptional && !formData.applicationDeadline) {
      setError('Please provide an application deadline or mark as a Tamil Nadu Welfare / Ongoing scheme.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        ...formData,
        education: formData.education.split(',').map((s) => s.trim()).filter(Boolean),
        category: formData.category.split(',').map((s) => s.trim()).filter(Boolean),
        requiredDocuments: formData.requiredDocuments.split(',').map((s) => s.trim()).filter(Boolean),
        ageMin: Number(formData.ageMin),
        ageMax: Number(formData.ageMax),
        numberOfChildrenCriteria:
          formData.numberOfChildrenCriteria === '' ? undefined : Number(formData.numberOfChildrenCriteria),
        disabilityPercentageMin:
          formData.disabilityPercentageMin === '' ? undefined : Number(formData.disabilityPercentageMin)
      };

      const res = isEditing && id
        ? await api.admin.updateOpportunity(id, payload)
        : await api.admin.createOpportunity(payload);

      if (res.success) {
        navigate('/admin/opportunities');
      } else {
        setError(res.message || 'Failed to save opportunity.');
      }
    } catch (err: any) {
      setError(err.message || 'Network error.');
    } finally {
      setLoading(false);
    }
  };

  if (loadingRecord) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center text-xs text-slate-500">
        Loading opportunity record...
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link
        to="/admin/opportunities"
        className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-900"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to Opportunity Catalog</span>
      </Link>

      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {isEditing ? 'Edit Opportunity & TN Welfare Scheme' : 'Verify & Publish Opportunity / TN Welfare Scheme'}
        </h1>
        <p className="text-xs text-slate-500">
          Administrative entry & maintenance for official government schemes, welfare entitlements, exams, and deadlines.
        </p>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-300 text-rose-800 text-xs rounded-xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs">
        {/* 1. Core Info */}
        <div className="space-y-4">
          <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-2">
            1. Core Scheme / Opportunity Details
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Opportunity / Scheme Title *</label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g. Destitute Widow Pension Scheme (DWPS)"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#582C83] focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Unique Scheme ID</label>
              <input
                type="text"
                value={formData.schemeId}
                onChange={(e) => setFormData({ ...formData, schemeId: e.target.value })}
                placeholder="e.g. TN-WID-01"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#582C83] focus:outline-hidden font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Type *</label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#582C83] focus:outline-hidden"
              >
                <option value="Government Scheme">Government Scheme</option>
                <option value="Welfare">Welfare</option>
                <option value="Scholarship">Scholarship</option>
                <option value="Competitive Exam">Competitive Exam</option>
                <option value="Government Job">Government Job</option>
                <option value="Entrepreneurship">Entrepreneurship & Funding</option>
                <option value="Agriculture">Agriculture</option>
                <option value="Housing">Housing</option>
                <option value="Skill Development">Skill Development</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">State Domicile *</label>
              <input
                type="text"
                required
                value={formData.state}
                onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                placeholder="Tamil Nadu or All India"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#582C83] focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">District Criteria</label>
              <input
                type="text"
                value={formData.district}
                onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                placeholder="All Districts"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#582C83] focus:outline-hidden"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Description *</label>
            <textarea
              required
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Explain the scheme purpose, exact benefits, and target beneficiaries..."
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#582C83] focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Eligibility Criteria Summary *</label>
            <textarea
              required
              rows={2}
              value={formData.eligibility}
              onChange={(e) => setFormData({ ...formData, eligibility: e.target.value })}
              placeholder="Clear summary of official eligibility rules..."
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#582C83] focus:outline-hidden"
            />
          </div>
        </div>

        {/* 2. Tamil Nadu Welfare & Beneficiary Classification */}
        <div className="space-y-4 bg-purple-50/40 border border-purple-200 rounded-xl p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-purple-100 pb-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#582C83]" />
              <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                2. Tamil Nadu Welfare & Beneficiary Matching Settings
              </h2>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <label className="inline-flex items-center gap-1.5 font-semibold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.isTNWelfareScheme}
                  onChange={(e) => setFormData({ ...formData, isTNWelfareScheme: e.target.checked })}
                  className="rounded border-slate-300 text-[#582C83]"
                />
                <span>Include in TN Welfare Portal</span>
              </label>
              <label className="inline-flex items-center gap-1.5 font-semibold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  className="rounded border-slate-300 text-emerald-600"
                />
                <span>Active Listing</span>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Government Level</label>
              <select
                value={formData.governmentType}
                onChange={(e) => setFormData({ ...formData, governmentType: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              >
                <option value="State">Tamil Nadu State</option>
                <option value="Central">Central Government</option>
                <option value="Central + State">Central + TN State Top-Up</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Main Beneficiary Group</label>
              <select
                value={formData.mainBeneficiaryCategory}
                onChange={(e) => setFormData({ ...formData, mainBeneficiaryCategory: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              >
                {TN_WELFARE_MAIN_GROUPS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Scheme Application Status</label>
              <select
                value={formData.schemeApplicationStatus}
                onChange={(e) => setFormData({ ...formData, schemeApplicationStatus: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              >
                {SCHEME_APPLICATION_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Benefit Type</label>
              <select
                value={formData.benefitType}
                onChange={(e) => setFormData({ ...formData, benefitType: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              >
                <option value="Monthly Pension / Allowance">Monthly Pension / Allowance</option>
                <option value="Fixed Deposit / Bond">Fixed Deposit / Bond</option>
                <option value="Scholarship / Fee Waiver">Scholarship / Fee Waiver</option>
                <option value="Cash Grant">Cash Grant</option>
                <option value="Marriage Assistance">Marriage Assistance</option>
                <option value="Assistive Device / Equipment">Assistive Device / Equipment</option>
                <option value="Travel / Transport Concession">Travel / Transport Concession</option>
                <option value="Health Insurance">Health Insurance</option>
                <option value="Loan / Business Subsidy">Loan / Business Subsidy</option>
                <option value="Skill Training / Employment">Skill Training / Employment</option>
                <option value="Residential Shelter / Hostel">Residential Shelter / Hostel</option>
                <option value="Reservation / Legal Entitlement">Reservation / Legal Entitlement</option>
                <option value="Legal / Statutory Protection">Legal / Statutory Protection</option>
                <option value="Non-Cash Welfare Service">Non-Cash Welfare Service</option>
                <option value="Housing Assistance">Housing Assistance</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Benefit Amount / Quantum</label>
              <input
                type="text"
                value={formData.benefitAmount}
                onChange={(e) => setFormData({ ...formData, benefitAmount: e.target.value })}
                placeholder="e.g. ₹1,200 / month"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Application Method</label>
              <select
                value={formData.applicationMethod}
                onChange={(e) => setFormData({ ...formData, applicationMethod: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              >
                <option value="Online / e-Sevai">Online / e-Sevai</option>
                <option value="Online">Online Portal</option>
                <option value="District Welfare Office">District Welfare Office</option>
                <option value="Offline">Offline</option>
                <option value="Check Official Source">Check Official Source</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Implementing Department</label>
              <input
                type="text"
                value={formData.implementingDepartment}
                onChange={(e) => setFormData({ ...formData, implementingDepartment: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Benefits Full Text</label>
              <input
                type="text"
                value={formData.benefits}
                onChange={(e) => setFormData({ ...formData, benefits: e.target.value })}
                placeholder="Concise summary of scheme benefits..."
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          {/* 11 Beneficiary Categories Multi-select */}
          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-2">
              Applicable Beneficiary Categories (multi-select — shared schemes use tags instead of duplicate records)
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {BENEFICIARY_CATEGORIES.map((cat) => {
                const checked = formData.beneficiaryCategories.includes(cat.id);
                return (
                  <label
                    key={cat.id}
                    className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                      checked
                        ? 'bg-[#582C83]/10 border-[#582C83] text-[#582C83] font-semibold'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleBeneficiaryCategory(cat.id)}
                      className="rounded border-slate-300 text-[#582C83]"
                    />
                    <span className="truncate">{cat.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Verification / Administrative Notes</label>
            <input
              type="text"
              value={formData.verificationNotes}
              onChange={(e) => setFormData({ ...formData, verificationNotes: e.target.value })}
              placeholder="e.g. Confirm current district release window or non-cash protection note..."
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        {/* 3. Eligibility Engine Criteria */}
        <div className="space-y-4">
          <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-2">
            3. Matching Engine Criteria (Age, Income, Disability & Family Rules)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Income Limit Criteria</label>
              <input
                type="text"
                value={formData.incomeCriteria}
                onChange={(e) => setFormData({ ...formData, incomeCriteria: e.target.value })}
                placeholder="e.g. Up to ₹72,000 per annum or No limit"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Education Level(s) (comma separated)</label>
              <input
                type="text"
                value={formData.education}
                onChange={(e) => setFormData({ ...formData, education: e.target.value })}
                placeholder="All, or Undergraduate, Diploma"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Social Categories (comma separated)</label>
              <input
                type="text"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                placeholder="All, or OBC, SC, ST, EWS"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Min Age</label>
              <input
                type="number"
                value={formData.ageMin}
                onChange={(e) => setFormData({ ...formData, ageMin: parseInt(e.target.value, 10) || 0 })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Max Age</label>
              <input
                type="number"
                value={formData.ageMax}
                onChange={(e) => setFormData({ ...formData, ageMax: parseInt(e.target.value, 10) || 0 })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Gender</label>
              <select
                value={formData.genderCriteria}
                onChange={(e) => setFormData({ ...formData, genderCriteria: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              >
                <option value="All">All Genders</option>
                <option value="Female">Female Only</option>
                <option value="Male">Male Only</option>
                <option value="Transgender">Transgender Only</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Min Disability % (Optional)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={formData.disabilityPercentageMin}
                onChange={(e) => setFormData({ ...formData, disabilityPercentageMin: e.target.value })}
                placeholder="e.g. 40 or 75"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Number of Children Criteria</label>
              <input
                type="number"
                min={0}
                max={10}
                value={formData.numberOfChildrenCriteria}
                onChange={(e) => setFormData({ ...formData, numberOfChildrenCriteria: e.target.value })}
                placeholder="Leave blank if not restricted"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Children Gender Criteria</label>
              <select
                value={formData.childrenGenderCriteria}
                onChange={(e) => setFormData({ ...formData, childrenGenderCriteria: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              >
                <option value="Any">Any / Not Restricted</option>
                <option value="Girl Child Only">Girl Child Only (1 Daughter)</option>
                <option value="Girl Children Only">Girl Children Only (2 Daughters)</option>
                <option value="Daughter Only">Daughter Only</option>
              </select>
            </div>
            <div className="flex flex-col gap-1.5 pt-2">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.disabilityCertificateRequired}
                  onChange={(e) => setFormData({ ...formData, disabilityCertificateRequired: e.target.checked })}
                  className="rounded border-slate-300"
                />
                <span>UDID / Disability Certificate Required</span>
              </label>
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.welfareBoardRequired}
                  onChange={(e) => setFormData({ ...formData, welfareBoardRequired: e.target.checked })}
                  className="rounded border-slate-300"
                />
                <span>TN Welfare Board Membership Required</span>
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Required Marital Status (leave unchecked if open to all)
            </label>
            <div className="flex flex-wrap gap-2">
              {MARITAL_STATUS_OPTIONS.map((m) => {
                const selected = formData.maritalStatusCriteria.includes(m);
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => toggleMaritalCriteria(m)}
                    className={`px-3 py-1 rounded-lg text-xs border transition-colors ${
                      selected
                        ? 'bg-purple-100 border-[#582C83] text-[#582C83] font-semibold'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {m}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 4. Schedule & Official Links */}
        <div className="space-y-4">
          <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-2">
            4. Schedule, Documentation & Official Portals
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Application Start Date</label>
              <input
                type="date"
                value={formData.applicationStartDate}
                onChange={(e) => setFormData({ ...formData, applicationStartDate: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Application Deadline {isDeadlineOptional ? '(Optional / Ongoing)' : '*'}
              </label>
              <input
                type="date"
                required={!isDeadlineOptional}
                value={formData.applicationDeadline}
                onChange={(e) => setFormData({ ...formData, applicationDeadline: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Catalog Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              >
                <option value="Active">Active</option>
                <option value="Closing Soon">Closing Soon</option>
                <option value="Upcoming">Upcoming</option>
                <option value="Closed">Closed</option>
                <option value="Archived">Archived</option>
                <option value="Flagged For Review">Flagged For Review</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Required Documents (comma separated)</label>
            <input
              type="text"
              value={formData.requiredDocuments}
              onChange={(e) => setFormData({ ...formData, requiredDocuments: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Official Department / Portal Name *</label>
            <input
              type="text"
              required
              value={formData.officialSourceName}
              onChange={(e) => setFormData({ ...formData, officialSourceName: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Official Portal URL *</label>
              <input
                type="url"
                required
                value={formData.officialSourceUrl}
                onChange={(e) => setFormData({ ...formData, officialSourceUrl: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Notice / Details URL</label>
              <input
                type="url"
                value={formData.officialDetailsUrl}
                onChange={(e) => setFormData({ ...formData, officialDetailsUrl: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Direct Application URL</label>
              <input
                type="url"
                value={formData.officialApplicationUrl}
                onChange={(e) => setFormData({ ...formData, officialApplicationUrl: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono"
              />
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center justify-between pt-6 border-t border-slate-100">
          <Link
            to="/admin/opportunities"
            className="px-4 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-slate-100 rounded-lg transition-colors"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-2 px-6 py-2.5 text-xs font-semibold text-white bg-[#582C83] hover:bg-purple-900 rounded-xl transition-colors shadow-xs disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>
              {loading
                ? 'Saving...'
                : isEditing
                ? 'Save Scheme Changes'
                : 'Publish Official Opportunity'}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
};

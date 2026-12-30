import React, { useState } from 'react';

const calculateAge = (dob: string): number => {
  if (!dob) return 0;
  const birth = new Date(`${dob}T00:00:00`);
  if (Number.isNaN(birth.getTime())) return 0;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  if (today.getMonth() < birth.getMonth() || (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate())) age--;
  return age >= 0 && age <= 120 ? age : 0;
};
import { useAuth } from '../context/AuthContext';
import { CheckCircle, AlertCircle, Save, Check } from 'lucide-react';
import { getDistrictOptions, COURSE_OPTIONS } from '../utils/profileOptions';
import {
  PREFERRED_CATEGORY_META,
  COMPETITIVE_EXAMS_META,
  getEffectiveSelectedCategories
} from '../utils/subscriptionOptions';
import {
  BENEFICIARY_CATEGORIES,
  CHILDREN_GENDER_OPTIONS,
  DISABILITY_CATEGORIES,
  MARITAL_STATUS_OPTIONS,
  PARENT_STATUS_OPTIONS,
  shouldShowChildrenFields,
  shouldShowDisabilityFields,
  shouldShowMaritalParentFields
} from '../utils/beneficiaryOptions';

export const ProfilePage: React.FC = () => {
  const { user, updateUserProfile } = useAuth();
  const [formData, setFormData] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    dateOfBirth: user?.dateOfBirth || '',
    age: user?.dateOfBirth ? calculateAge(user.dateOfBirth) : (user?.age || 0),
    gender: user?.gender || 'Male',
    state: user?.state || 'Tamil Nadu',
    district: user?.district || 'Tiruchirappalli',
    educationLevel: user?.educationLevel || 'Undergraduate',
    course: user?.course || 'B.Tech',
    department: user?.department || '',
    college: user?.college || '',
    currentYear: user?.currentYear || '3rd Year',
    passingYear: user?.passingYear || '2026',
    degreeCertificateObtained:
      typeof user?.degreeCertificateObtained === 'boolean'
        ? user.degreeCertificateObtained
        : user?.currentYear === 'Completed / Graduated',
    category: user?.category || 'BC',
    incomeRange: user?.incomeRange || '₹1,00,000 - ₹2,50,000',
    employmentStatus: user?.employmentStatus || 'Unemployed',
    studentStatus: user?.studentStatus || 'Full-time Student',
    disabilityStatus: user?.disabilityStatus || 'None',
    disabilityCategory: user?.disabilityCategory || '',
    disabilityPercentage:
      typeof user?.disabilityPercentage === 'number' ? String(user.disabilityPercentage) : '',
    disabilityCertificateAvailable: user?.disabilityCertificateAvailable,
    welfareBoardMember: user?.welfareBoardMember,
    maritalStatus: user?.maritalStatus || '',
    parentStatus: user?.parentStatus || '',
    numberOfChildren:
      typeof user?.numberOfChildren === 'number' ? String(user.numberOfChildren) : '',
    childrenGender: user?.childrenGender || '',
    beneficiaryCategories: Array.isArray(user?.beneficiaryCategories) ? user.beneficiaryCategories : ([] as string[]),
    nationality: user?.nationality || 'Indian',
    fieldOfStudy: user?.fieldOfStudy || 'AI & Data Science',
    deadlinePreference: user?.deadlinePreference || 'All',
    selectedCategories: getEffectiveSelectedCategories(user) as string[],
    selectedExams: Array.isArray(user?.selectedExams) ? user.selectedExams : ([] as string[]),
    interests: user?.interests || []
  });

  React.useEffect(() => {
    if (user) {
      const resolvedCats = getEffectiveSelectedCategories(user);
      setFormData({
        name: user.name || '',
        phone: user.phone || '',
        dateOfBirth: user.dateOfBirth || '',
        age: user.dateOfBirth ? calculateAge(user.dateOfBirth) : (user.age || 0),
        gender: user.gender || 'Male',
        state: user.state || 'Tamil Nadu',
        district: user.district || 'Tiruchirappalli',
        educationLevel: user.educationLevel || 'Undergraduate',
        course: user.course || 'B.Tech',
        department: user.department || '',
        college: user.college || '',
        currentYear: user.currentYear || '3rd Year',
        passingYear: user.passingYear || '2026',
        degreeCertificateObtained:
          typeof user.degreeCertificateObtained === 'boolean'
            ? user.degreeCertificateObtained
            : user.currentYear === 'Completed / Graduated',
        category: user.category || 'BC',
        incomeRange: user.incomeRange || '₹1,00,000 - ₹2,50,000',
        employmentStatus: user.employmentStatus || 'Unemployed',
        studentStatus: user.studentStatus || 'Full-time Student',
        disabilityStatus: user.disabilityStatus || 'None',
        disabilityCategory: user.disabilityCategory || '',
        disabilityPercentage:
          typeof user.disabilityPercentage === 'number' ? String(user.disabilityPercentage) : '',
        disabilityCertificateAvailable: user.disabilityCertificateAvailable,
        welfareBoardMember: user.welfareBoardMember,
        maritalStatus: user.maritalStatus || '',
        parentStatus: user.parentStatus || '',
        numberOfChildren:
          typeof user.numberOfChildren === 'number' ? String(user.numberOfChildren) : '',
        childrenGender: user.childrenGender || '',
        beneficiaryCategories: Array.isArray(user.beneficiaryCategories) ? user.beneficiaryCategories : [],
        nationality: user.nationality || 'Indian',
        fieldOfStudy: user.fieldOfStudy || 'AI & Data Science',
        deadlinePreference: user.deadlinePreference || 'All',
        selectedCategories: resolvedCats,
        selectedExams: Array.isArray(user.selectedExams) ? user.selectedExams : [],
        interests: resolvedCats.length > 0 ? resolvedCats : (user.interests || [])
      });
    }
  }, [user]);

  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const statesList = [
    'All India',
    'Tamil Nadu',
    'Kerala',
    'Karnataka',
    'Andhra Pradesh',
    'Telangana',
    'Maharashtra',
    'Delhi',
    'Uttar Pradesh',
    'West Bengal',
    'Gujarat',
    'Rajasthan'
  ];

  const handleInterestToggle = (categoryId: string) => {
    setFormData(prev => {
      const exists = prev.selectedCategories.includes(categoryId);
      const nextCategories = exists
        ? prev.selectedCategories.filter(i => i !== categoryId)
        : [...prev.selectedCategories, categoryId];
      const nextExams =
        exists && categoryId === 'Government Exams' ? [] : prev.selectedExams;
      return {
        ...prev,
        selectedCategories: nextCategories,
        interests: nextCategories,
        selectedExams: nextExams
      };
    });
  };

  const handleExamToggle = (examId: string) => {
    setFormData(prev => {
      const exists = prev.selectedExams.includes(examId);
      const nextExams = exists
        ? prev.selectedExams.filter(e => e !== examId)
        : [...prev.selectedExams, examId];
      return { ...prev, selectedExams: nextExams };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg(null);
    setErrorMsg(null);

    const phoneDigits = (formData.phone || '').replace(/\D/g, '');
    if (!formData.phone.trim() || phoneDigits.length < 10 || phoneDigits.length > 15) {
      setErrorMsg('Please enter a valid mobile number (at least 10 digits).');
      return;
    }

    setSaving(true);
    try {
      const success = await updateUserProfile({
        ...formData,
        disabilityPercentage:
          formData.disabilityPercentage !== ''
            ? Number(formData.disabilityPercentage)
            : undefined,
        numberOfChildren:
          formData.numberOfChildren !== '' ? Number(formData.numberOfChildren) : undefined,
        selectedCategories: formData.selectedCategories,
        selectedExams: formData.selectedCategories.includes('Government Exams') ? formData.selectedExams : [],
        interests: formData.selectedCategories,
        isProfileComplete: true,
        profileCompleted: true
      });
      if (success) {
        setSuccessMsg('Profile updated successfully! Recommendation engine scores and alert subscriptions refreshed.');
        setTimeout(() => setSuccessMsg(null), 4000);
      } else {
        setErrorMsg('Failed to update profile. Server returned an error.');
      }
    } catch (err: any) {
      console.error('Error updating profile:', err);
      setErrorMsg(err.message || 'Network error updating profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Citizen Profile & Matching Criteria
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Updating your details automatically adjusts match scores across government schemes, scholarships, and DIC business subsidies.
          </p>
        </div>
      </div>

      {successMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 bg-rose-50 border border-rose-300 text-rose-800 text-xs rounded-xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-8 shadow-xs">
        {/* Section 1: Personal Details */}
        <div className="space-y-4">
          <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-2">
            1. Personal Information
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Mobile Phone <span className="text-rose-500">*</span>
              </label>
              <input
                type="tel"
                required
                inputMode="tel"
                minLength={10}
                maxLength={15}
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="e.g. 9876543210"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Date of Birth</label>
              <input
                type="date"
                value={formData.dateOfBirth}
                onChange={(e) => { const dateOfBirth = e.target.value; setFormData(prev => ({ ...prev, dateOfBirth, age: calculateAge(dateOfBirth) })); }}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Age</label>
              <input
                type="number"
                value={formData.age}
                readOnly
                title="Age is calculated automatically from Date of Birth"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Gender</label>
              <select
                value={formData.gender}
                onChange={(e) => setFormData({ ...formData, gender: e.target.value as any })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Transgender">Transgender</option>
                <option value="Other">Other</option>
                <option value="Prefer not to say">Prefer not to say</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">State</label>
              <select
                value={formData.state}
                onChange={(e) => { const state = e.target.value; const districts = getDistrictOptions(state); setFormData({ ...formData, state, district: districts.includes(formData.district) ? formData.district : (districts[0] || '') }); }}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              >
                {statesList.map(st => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">District</label>
              <select
                value={formData.district}
                onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              >
                <option value="">Select district</option>
                {getDistrictOptions(formData.state).map(district => <option key={district} value={district}>{district}</option>)}
                {!getDistrictOptions(formData.state).length && <option value="All India">All India / Not applicable</option>}
              </select>
            </div>
          </div>
        </div>

        {/* Section 2: Education */}
        <div className="space-y-4">
          <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-2">
            2. Education Details
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Education Level</label>
              <select
                value={formData.educationLevel}
                onChange={(e) => setFormData({ ...formData, educationLevel: e.target.value as any })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              >
                <option value="SSLC">SSLC (10th Standard)</option>
                <option value="HSC">HSC (12th Standard)</option>
                <option value="Diploma">Diploma / Polytechnic</option>
                <option value="Undergraduate">Undergraduate (Degree / B.Tech / B.Sc / B.Com)</option>
                <option value="Postgraduate">Postgraduate (Master / M.Tech / MBA / M.Sc)</option>
                <option value="PhD">PhD / Doctoral</option>
                <option value="ITI">ITI (Industrial Training Institute)</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Course / Major</label>
              <select
                value={formData.course}
                onChange={(e) => setFormData({ ...formData, course: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              >
                <option value="">Select course / degree</option>
                {(COURSE_OPTIONS[formData.educationLevel] || []).map(course => <option key={course} value={course}>{course}</option>)}
                {formData.course && !(COURSE_OPTIONS[formData.educationLevel] || []).includes(formData.course) && formData.course !== 'Other' && <option value={formData.course}>{formData.course}</option>}
                <option value="Other">Other</option>
              </select>
              {formData.course === 'Other' && <input type="text" onChange={(e) => setFormData({ ...formData, course: e.target.value ? `Other: ${e.target.value}` : 'Other' })} placeholder="Enter course / major" className="mt-2 w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden" />}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Field of Study (Choice Matching)</label>
              <select
                value={formData.fieldOfStudy}
                onChange={(e) => setFormData({ ...formData, fieldOfStudy: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              >
                <option value="AI & Data Science">AI & Data Science</option>
                <option value="Computer Science">Computer Science</option>
                <option value="Engineering">Engineering</option>
                <option value="Medicine">Medicine & Health Sciences</option>
                <option value="Arts">Arts & Humanities</option>
                <option value="Science">Pure Sciences</option>
                <option value="Commerce">Commerce & Business Management</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Deadline Notification Preference</label>
              <select
                value={formData.deadlinePreference}
                onChange={(e) => setFormData({ ...formData, deadlinePreference: e.target.value as any })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              >
                <option value="All">All Opportunities (Open & Upcoming)</option>
                <option value="Open Applications">Open Applications Only</option>
                <option value="Closing Soon">Closing Soon (Urgent Within 14 Days)</option>
                <option value="Upcoming Opportunities">Upcoming Only</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Current Academic Year</label>
              <input
                type="text"
                value={formData.currentYear}
                onChange={(e) => setFormData({ ...formData, currentYear: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Passing Year</label>
              <input
                type="text"
                value={formData.passingYear}
                onChange={(e) => setFormData({ ...formData, passingYear: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-2">
              Degree Certificate Obtained?
            </label>
            <div className="flex flex-wrap items-center gap-4">
              <label
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                  formData.degreeCertificateObtained === true
                    ? 'bg-emerald-50 border-emerald-600 text-emerald-800'
                    : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="profileDegreeCertificateObtained"
                  value="yes"
                  checked={formData.degreeCertificateObtained === true}
                  onChange={() => setFormData({ ...formData, degreeCertificateObtained: true })}
                  className="accent-emerald-600"
                />
                Yes
              </label>
              <label
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                  formData.degreeCertificateObtained === false
                    ? 'bg-emerald-50 border-emerald-600 text-emerald-800'
                    : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="profileDegreeCertificateObtained"
                  value="no"
                  checked={formData.degreeCertificateObtained === false}
                  onChange={() => setFormData({ ...formData, degreeCertificateObtained: false })}
                  className="accent-emerald-600"
                />
                No
              </label>
            </div>
            <p className="text-[11px] text-slate-500 mt-1.5">
              If your status is Student / Pursuing and you select No, 12th Standard (HSC) is used as your highest completed qualification for recommendations and eligibility checks.
            </p>
          </div>
        </div>

        {/* Section 3: Eligibility Details */}
        <div className="space-y-4">
          <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-2">
            3. Social & Economic Eligibility
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              >
                <option value="General">General / Open Category (OC)</option>
                <option value="BC">BC (Backward Class)</option>
                <option value="BCM">BCM (Backward Class Muslim)</option>
                <option value="MBC / DNC">MBC / DNC (Most Backward Class / Denotified Community)</option>
                <option value="SC">SC (Scheduled Caste)</option>
                <option value="SCA">SCA (Scheduled Caste Arunthathiyar)</option>
                <option value="ST">ST (Scheduled Tribe)</option>
                <option value="Other / Prefer not to disclose">Other / Prefer not to disclose</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Annual Family Income</label>
              <select
                value={formData.incomeRange}
                onChange={(e) => setFormData({ ...formData, incomeRange: e.target.value as any })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              >
                <option value="< ₹1,00,000">Less than ₹1,00,000</option>
                <option value="₹1,00,000 - ₹2,50,000">₹1,00,000 - ₹2,50,000</option>
                <option value="₹2,50,000 - ₹5,00,000">₹2,50,000 - ₹5,00,000</option>
                <option value="₹5,00,000 - ₹8,00,000">₹5,00,000 - ₹8,00,000</option>
                <option value="> ₹8,00,000">Greater than ₹8,00,000</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Student Status</label>
              <select
                value={formData.studentStatus}
                onChange={(e) => setFormData({ ...formData, studentStatus: e.target.value as any })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              >
                <option value="Full-time Student">Full-time Student</option>
                <option value="Part-time Student">Part-time Student</option>
                <option value="Not a Student">Not a Student</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Disability Status</label>
              <select
                value={formData.disabilityStatus}
                onChange={(e) => setFormData({ ...formData, disabilityStatus: e.target.value as any })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              >
                <option value="None">None</option>
                <option value="Locomotor">Locomotor</option>
                <option value="Visual">Visual</option>
                <option value="Hearing">Hearing</option>
                <option value="Speech">Speech</option>
                <option value="Multiple">Multiple</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          {/* TN Welfare Beneficiary Categories */}
          <div className="pt-2 space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-medium text-slate-700">
                Tamil Nadu Welfare Beneficiary Categories
              </label>
              <span className="text-[11px] text-slate-400">Select all that apply</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {BENEFICIARY_CATEGORIES.map((cat) => {
                const active = formData.beneficiaryCategories.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() =>
                      setFormData((prev) => ({
                        ...prev,
                        beneficiaryCategories: active
                          ? prev.beneficiaryCategories.filter((c) => c !== cat.id)
                          : [...prev.beneficiaryCategories, cat.id]
                      }))
                    }
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors ${
                      active
                        ? 'bg-[#582C83] text-white border-[#582C83]'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-purple-300'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Conditional Disability Verification Fields */}
          {shouldShowDisabilityFields(formData.beneficiaryCategories, formData.disabilityStatus) && (
            <div className="p-4 bg-purple-50/50 border border-purple-200/80 rounded-xl space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-[#582C83]">
                  Differently Abled Verification Details (TN Welfare Schemes)
                </h3>
                <span className="text-[10px] text-slate-500">Optional · Confidential</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Disability Category
                  </label>
                  <select
                    value={formData.disabilityCategory}
                    onChange={(e) => setFormData({ ...formData, disabilityCategory: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-[#582C83] focus:outline-hidden"
                  >
                    <option value="">Select disability category</option>
                    {DISABILITY_CATEGORIES.map((dc) => (
                      <option key={dc} value={dc}>{dc}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Disability Percentage (0–100%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={formData.disabilityPercentage}
                    onChange={(e) => setFormData({ ...formData, disabilityPercentage: e.target.value })}
                    placeholder="e.g. 40, 60, 75"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-[#582C83] focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    UDID / Disability Certificate Available?
                  </label>
                  <div className="flex items-center gap-4">
                    {[true, false].map((val) => (
                      <label key={String(val)} className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="radio"
                          name="profileDisabilityCert"
                          checked={formData.disabilityCertificateAvailable === val}
                          onChange={() => setFormData({ ...formData, disabilityCertificateAvailable: val })}
                          className="accent-[#582C83]"
                        />
                        <span>{val ? 'Yes' : 'No'}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    TN Differently Abled Welfare Board Member?
                  </label>
                  <div className="flex items-center gap-4">
                    {[true, false].map((val) => (
                      <label key={String(val)} className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="radio"
                          name="profileWelfareBoard"
                          checked={formData.welfareBoardMember === val}
                          onChange={() => setFormData({ ...formData, welfareBoardMember: val })}
                          className="accent-[#582C83]"
                        />
                        <span>{val ? 'Yes' : 'No'}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Conditional Marital, Parent & Children Details */}
          {shouldShowMaritalParentFields(
            formData.beneficiaryCategories,
            formData.maritalStatus,
            formData.parentStatus
          ) && (
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-800">
                  Family, Marital &amp; Girl Child Scheme Criteria
                </h3>
                <span className="text-[10px] text-slate-500">Optional · Confidential</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Marital Status
                  </label>
                  <select
                    value={formData.maritalStatus}
                    onChange={(e) => setFormData({ ...formData, maritalStatus: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-[#582C83] focus:outline-hidden"
                  >
                    <option value="">Select marital status</option>
                    {MARITAL_STATUS_OPTIONS.map((ms) => (
                      <option key={ms} value={ms}>{ms}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Parent / Guardian Status
                  </label>
                  <select
                    value={formData.parentStatus}
                    onChange={(e) => setFormData({ ...formData, parentStatus: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-[#582C83] focus:outline-hidden"
                  >
                    <option value="">Select parent status</option>
                    {PARENT_STATUS_OPTIONS.map((ps) => (
                      <option key={ps} value={ps}>{ps}</option>
                    ))}
                  </select>
                </div>
              </div>

              {shouldShowChildrenFields(
                formData.beneficiaryCategories,
                formData.maritalStatus,
                formData.parentStatus
              ) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Number of Children
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={formData.numberOfChildren}
                      onChange={(e) => setFormData({ ...formData, numberOfChildren: e.target.value })}
                      placeholder="e.g. 1 or 2"
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-[#582C83] focus:outline-hidden"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Children Gender Profile
                    </label>
                    <select
                      value={formData.childrenGender}
                      onChange={(e) => setFormData({ ...formData, childrenGender: e.target.value })}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-[#582C83] focus:outline-hidden"
                    >
                      <option value="">Select children gender</option>
                      {CHILDREN_GENDER_OPTIONS.map((cg) => (
                        <option key={cg} value={cg}>{cg}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Section 4: Preferred Categories & Competitive Exams */}
        <div className="space-y-4">
          <div className="border-b border-slate-100 pb-2 flex items-center justify-between">
            <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              4. Preferred Opportunity Categories & Exam Subscriptions
            </h2>
            <span className="text-[11px] font-semibold text-[#582C83]">
              {formData.selectedCategories.length} categories selected
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {PREFERRED_CATEGORY_META.map((cat) => {
              const isChecked = formData.selectedCategories.includes(cat.id);
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleInterestToggle(cat.id)}
                  className={`flex items-start gap-2.5 p-3 rounded-xl border text-left text-xs transition-all ${
                    isChecked
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold'
                      : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 mt-0.5 ${
                      isChecked
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {isChecked && <Check className="w-3 h-3" />}
                  </div>
                  <div>
                    <div className="font-semibold text-slate-900">{cat.title}</div>
                    <div className="text-[11px] text-slate-500 font-normal line-clamp-1 mt-0.5">{cat.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>

          {formData.selectedCategories.includes('Government Exams') && (
            <div className="pt-3 border-t border-slate-100 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800">Target Competitive Exams</span>
                <span className="text-[11px] text-slate-500">{formData.selectedExams.length} selected</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {COMPETITIVE_EXAMS_META.map((exam) => {
                  const isChecked = formData.selectedExams.includes(exam.id);
                  return (
                    <button
                      key={exam.id}
                      type="button"
                      onClick={() => handleExamToggle(exam.id)}
                      className={`flex items-center gap-2 p-2.5 rounded-lg border text-left text-xs transition-all ${
                        isChecked
                          ? 'bg-purple-50 border-[#582C83] text-purple-950 font-semibold'
                          : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <div
                        className={`w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 ${
                          isChecked
                            ? 'bg-[#582C83] border-[#582C83] text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {isChecked && <Check className="w-2.5 h-2.5" />}
                      </div>
                      <span className="truncate">{exam.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Save CTA */}
        <div className="flex items-center justify-end pt-4 border-t border-slate-100">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-6 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors shadow-xs disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Updating...' : 'Save & Refresh Recommendations'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

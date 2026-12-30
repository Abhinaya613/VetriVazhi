import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Check, 
  ArrowRight, 
  ArrowLeft, 
  Sparkles, 
  User, 
  GraduationCap, 
  ShieldCheck, 
  Layers, 
  FileCheck2, 
  AlertCircle, 
  Lock, 
  Edit3,
  Building,
  HelpCircle,
  Briefcase
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { getDistrictOptions, COURSE_OPTIONS } from '../utils/profileOptions';
import {
  PREFERRED_CATEGORY_META,
  getEffectiveSelectedCategories
} from '../utils/subscriptionOptions';
import {
  BENEFICIARY_CATEGORIES,
  CHILDREN_GENDER_OPTIONS,
  DISABILITY_CATEGORIES,
  MARITAL_STATUS_OPTIONS,
  PARENT_STATUS_OPTIONS,
  getGuestBeneficiarySelection,
  shouldShowChildrenFields,
  shouldShowDisabilityFields,
  shouldShowMaritalParentFields
} from '../utils/beneficiaryOptions';

const calculateAge = (dob: string): number => {
  if (!dob) return 0;
  const birth = new Date(`${dob}T00:00:00`);
  if (Number.isNaN(birth.getTime())) return 0;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  if (
    today.getMonth() < birth.getMonth() ||
    (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate())
  ) {
    age--;
  }
  return age >= 0 && age <= 120 ? age : 0;
};

const EDUCATION_LEVELS = [
  { value: 'SSLC', label: 'SSLC (Secondary School Leaving Certificate / 10th)' },
  { value: 'HSC', label: 'HSC (Higher Secondary Certificate / 12th)' },
  { value: 'Diploma', label: 'Diploma / Polytechnic' },
  { value: 'Undergraduate', label: 'Undergraduate (B.Tech, B.E., B.Sc, B.Com, B.A, MBBS)' },
  { value: 'Postgraduate', label: 'Postgraduate (M.Tech, M.Sc, M.Com, M.A, MBA)' },
  { value: 'PhD', label: 'PhD / Doctoral Research' },
  { value: 'ITI', label: 'ITI (Industrial Training Institute / NTC)' },
  { value: 'Other', label: 'Other Educational Qualification' }
];

const COMMUNITY_CATEGORIES = [
  { value: 'General', label: 'General / Open Category (OC)' },
  { value: 'BC', label: 'BC (Backward Class)' },
  { value: 'BCM', label: 'BCM (Backward Class Muslim)' },
  { value: 'MBC / DNC', label: 'MBC / DNC (Most Backward Class / Denotified Community)' },
  { value: 'SC', label: 'SC (Scheduled Caste)' },
  { value: 'SCA', label: 'SCA (Scheduled Caste Arunthathiyar)' },
  { value: 'ST', label: 'ST (Scheduled Tribe)' },
  { value: 'Other / Prefer not to disclose', label: 'Other / Prefer not to disclose' }
];

const INCOME_RANGES = [
  { value: '< ₹1,00,000', label: 'Less than ₹1,00,000 per annum (BPL / Priority)' },
  { value: '₹1,00,000 - ₹2,50,000', label: '₹1,00,000 to ₹2,50,000 per annum' },
  { value: '₹2,50,000 - ₹5,00,000', label: '₹2,50,000 to ₹5,00,000 per annum' },
  { value: '₹5,00,000 - ₹8,00,000', label: '₹5,00,000 to ₹8,00,000 per annum' },
  { value: '> ₹8,00,000', label: 'Greater than ₹8,00,000 per annum' }
];

const DISABILITY_OPTIONS = [
  { value: 'None', label: 'None / No Benchmark Disability' },
  { value: 'Locomotor', label: 'Locomotor Disability / Orthopedic' },
  { value: 'Visual', label: 'Visual Impairment / Blindness / Low Vision' },
  { value: 'Hearing', label: 'Hearing Impairment / Deaf / Hard of Hearing' },
  { value: 'Speech', label: 'Speech and Language Disability' },
  { value: 'Multiple', label: 'Multiple Disabilities' },
  { value: 'Other', label: 'Other Benchmark Disability (40%+ certified)' }
];

const OPPORTUNITY_PREFERENCES = [
  { id: 'Government Jobs', title: 'Government Jobs', desc: 'PSC, SSC, UPSC, Bank, Railways, and Public Sector Undertakings' },
  { id: 'Competitive Exams', title: 'Competitive Exams', desc: 'Civil Services, Engineering Services, NEET, JEE, NET, SET' },
  { id: 'Scholarships', title: 'Scholarships', desc: 'Post-matric, merit, means-based, minority, and state higher education grants' },
  { id: 'Government Schemes', title: 'Government Schemes', desc: 'Public welfare entitlements, citizen financial aids, welfare incentives' },
  { id: 'Internships', title: 'Internships', desc: 'Public sector, scientific bodies (ISRO/DRDO), and government department internships' },
  { id: 'Fellowships', title: 'Fellowships', desc: 'Research grants, young leadership, doctoral, and policy fellowships' },
  { id: 'Entrepreneurship', title: 'Entrepreneurship', desc: 'Startup seed funding, MSME business loans, incubator subsidies' },
  { id: 'Skill Development Programs', title: 'Skill Development Programs', desc: 'Free vocational certifications, PMKVY, Tamil Nadu Naan Mudhalvan' }
];

const STATES_LIST = [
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
  'Rajasthan',
  'All India'
];

export const ProfileSetupPage: React.FC = () => {
  const { user, updateUserProfile } = useAuth();
  const { language } = useLanguage();
  const navigate = useNavigate();

  const [step, setStep] = useState<number>(1);
  const [saving, setSaving] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Form State initialized with user profile details
  const initialCategories = (() => {
    const resolved = getEffectiveSelectedCategories(user);
    return resolved.length > 0 ? resolved : ['Scholarships', 'Government Jobs', 'Government Exams'];
  })();

  const [formData, setFormData] = useState({
    name: user?.name || '',
    dateOfBirth: user?.dateOfBirth || '',
    age: user?.dateOfBirth ? calculateAge(user.dateOfBirth) : (user?.age || 0),
    gender: user?.gender || 'Male',
    state: user?.state || 'Tamil Nadu',
    district: user?.district || 'Tiruchirappalli',
    educationLevel: user?.educationLevel || 'Undergraduate',
    course: user?.course || '',
    department: user?.department || '',
    currentYear: user?.currentYear || '3rd Year',
    college: user?.college || '',
    passingYear: user?.passingYear || '2026',
    degreeCertificateObtained:
      typeof user?.degreeCertificateObtained === 'boolean'
        ? user.degreeCertificateObtained
        : user?.currentYear === 'Completed / Graduated',
    category: user?.category || 'BC',
    incomeRange: user?.incomeRange || '₹1,00,000 - ₹2,50,000',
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
    beneficiaryCategories:
      user?.beneficiaryCategories && user.beneficiaryCategories.length > 0
        ? user.beneficiaryCategories
        : getGuestBeneficiarySelection(),
    nationality: user?.nationality || 'Indian',
    selectedCategories: initialCategories as string[],
    selectedExams: Array.isArray(user?.selectedExams) ? user.selectedExams : ([] as string[]),
    interests: initialCategories as string[],
    confirmedAccuracy: false
  });

  // Keep state in sync with updated user context
  useEffect(() => {
    if (user) {
      const resolvedCats = getEffectiveSelectedCategories(user);
      setFormData(prev => ({
        ...prev,
        name: user.name || prev.name,
        dateOfBirth: user.dateOfBirth || prev.dateOfBirth,
        age: user.dateOfBirth ? calculateAge(user.dateOfBirth) : (user.age || prev.age),
        gender: user.gender || prev.gender,
        state: user.state || prev.state,
        district: user.district || prev.district,
        educationLevel: user.educationLevel || prev.educationLevel,
        course: user.course || prev.course,
        department: user.department || prev.department,
        currentYear: user.currentYear || prev.currentYear,
        college: user.college || prev.college,
        passingYear: user.passingYear || prev.passingYear,
        degreeCertificateObtained:
          typeof user.degreeCertificateObtained === 'boolean'
            ? user.degreeCertificateObtained
            : prev.degreeCertificateObtained,
        category: user.category || prev.category,
        incomeRange: user.incomeRange || prev.incomeRange,
        disabilityStatus: user.disabilityStatus || prev.disabilityStatus,
        disabilityCategory: user.disabilityCategory ?? prev.disabilityCategory,
        disabilityPercentage:
          typeof user.disabilityPercentage === 'number'
            ? String(user.disabilityPercentage)
            : prev.disabilityPercentage,
        disabilityCertificateAvailable:
          typeof user.disabilityCertificateAvailable === 'boolean'
            ? user.disabilityCertificateAvailable
            : prev.disabilityCertificateAvailable,
        welfareBoardMember:
          typeof user.welfareBoardMember === 'boolean'
            ? user.welfareBoardMember
            : prev.welfareBoardMember,
        maritalStatus: user.maritalStatus ?? prev.maritalStatus,
        parentStatus: user.parentStatus ?? prev.parentStatus,
        numberOfChildren:
          typeof user.numberOfChildren === 'number'
            ? String(user.numberOfChildren)
            : prev.numberOfChildren,
        childrenGender: user.childrenGender ?? prev.childrenGender,
        beneficiaryCategories:
          Array.isArray(user.beneficiaryCategories) && user.beneficiaryCategories.length > 0
            ? user.beneficiaryCategories
            : prev.beneficiaryCategories,
        nationality: user.nationality || prev.nationality,
        selectedCategories: resolvedCats.length > 0 ? resolvedCats : prev.selectedCategories,
        selectedExams: Array.isArray(user.selectedExams) ? user.selectedExams : prev.selectedExams,
        interests: resolvedCats.length > 0 ? resolvedCats : prev.interests
      }));
    }
  }, [user]);

  // District options based on chosen state
  const districtOptions = getDistrictOptions(formData.state);

  const handleBeneficiaryToggle = (catId: string) => {
    setFormData(prev => {
      const exists = prev.beneficiaryCategories.includes(catId);
      const next = exists
        ? prev.beneficiaryCategories.filter(c => c !== catId)
        : [...prev.beneficiaryCategories, catId];
      return { ...prev, beneficiaryCategories: next };
    });
  };

  const handleInterestToggle = (id: string) => {
    setFormData(prev => {
      const exists = prev.selectedCategories.includes(id);
      const nextCategories = exists
        ? prev.selectedCategories.filter(i => i !== id)
        : [...prev.selectedCategories, id];
      return {
        ...prev,
        selectedCategories: nextCategories,
        interests: nextCategories
      };
    });
  };

  const validateStep = (currentStep: number): boolean => {
    setErrorMsg(null);

    if (currentStep === 1) {
      if (!formData.name.trim() || formData.name.trim().length < 2) {
        setErrorMsg('Please enter your full name (at least 2 characters).');
        return false;
      }
      if (!formData.dateOfBirth) {
        setErrorMsg('Please select your Date of Birth.');
        return false;
      }
      if (formData.age < 10 || formData.age > 100) {
        setErrorMsg('Please ensure your Date of Birth reflects a valid age (between 10 and 100 years).');
        return false;
      }
      if (!formData.gender) {
        setErrorMsg('Please select your gender.');
        return false;
      }
      if (!formData.state) {
        setErrorMsg('Please select your State.');
        return false;
      }
      if (!formData.district) {
        setErrorMsg('Please select your District.');
        return false;
      }
    }

    if (currentStep === 2) {
      if (!formData.educationLevel) {
        setErrorMsg('Please select your current education level.');
        return false;
      }
      if (!formData.course.trim()) {
        setErrorMsg('Please enter or select your Course / Degree.');
        return false;
      }
      if (!formData.currentYear) {
        setErrorMsg('Please select your current academic year or study status.');
        return false;
      }
      if (!formData.passingYear || formData.passingYear.length !== 4) {
        setErrorMsg('Please enter a valid 4-digit completion/passing year (e.g. 2026).');
        return false;
      }
    }

    if (currentStep === 3) {
      if (!formData.category) {
        setErrorMsg('Please select your community reservation category.');
        return false;
      }
      if (!formData.incomeRange) {
        setErrorMsg('Please select your annual family income range.');
        return false;
      }
      if (!formData.nationality) {
        setErrorMsg('Please specify your nationality.');
        return false;
      }
    }

    if (currentStep === 4) {
      if (!formData.selectedCategories || formData.selectedCategories.length === 0) {
        setErrorMsg('Please select at least one preferred opportunity category.');
        return false;
      }
    }

    return true;
  };

  const handleNext = () => {
    if (validateStep(step)) {
      setStep(prev => Math.min(prev + 1, 5));
    }
  };

  const handleBack = () => {
    setErrorMsg(null);
    setStep(prev => Math.max(prev - 1, 1));
  };

  const handleFinish = async () => {
    if (!validateStep(1) || !validateStep(2) || !validateStep(3) || !validateStep(4)) {
      return;
    }

    setSaving(true);
    setErrorMsg(null);

    try {
      const payload = {
        name: formData.name.trim(),
        dateOfBirth: formData.dateOfBirth,
        age: formData.age,
        gender: formData.gender as any,
        state: formData.state,
        district: formData.district,
        educationLevel: formData.educationLevel,
        course: formData.course.trim(),
        department: formData.department.trim(),
        currentYear: formData.currentYear,
        college: formData.college.trim(),
        passingYear: formData.passingYear.trim(),
        degreeCertificateObtained: formData.degreeCertificateObtained,
        category: formData.category,
        incomeRange: formData.incomeRange,
        disabilityStatus: formData.disabilityStatus,
        disabilityCategory: formData.disabilityCategory || undefined,
        disabilityPercentage:
          formData.disabilityPercentage !== ''
            ? Number(formData.disabilityPercentage)
            : undefined,
        disabilityCertificateAvailable: formData.disabilityCertificateAvailable,
        welfareBoardMember: formData.welfareBoardMember,
        maritalStatus: formData.maritalStatus || undefined,
        parentStatus: formData.parentStatus || undefined,
        numberOfChildren:
          formData.numberOfChildren !== '' ? Number(formData.numberOfChildren) : undefined,
        childrenGender: formData.childrenGender || undefined,
        beneficiaryCategories: formData.beneficiaryCategories,
        nationality: formData.nationality,
        selectedCategories: formData.selectedCategories,
        selectedExams: formData.selectedCategories.includes('Government Exams') ? formData.selectedExams : [],
        interests: formData.selectedCategories,
        fieldOfStudy: formData.department.trim() || formData.course.trim(),
        isProfileComplete: true,
        profileCompleted: true
      };

      const success = await updateUserProfile(payload);
      if (success) {
        navigate('/opportunities', { replace: true });
      } else {
        setErrorMsg('Failed to save profile. Please check your network connection and retry.');
      }
    } catch (err: any) {
      console.error('[ProfileSetup] Save error:', err);
      setErrorMsg(err.message || 'Error occurred while saving profile.');
    } finally {
      setSaving(false);
    }
  };

  const stepList = [
    { num: 1, title: 'Personal', icon: User },
    { num: 2, title: 'Education', icon: GraduationCap },
    { num: 3, title: 'Eligibility', icon: ShieldCheck },
    { num: 4, title: 'Preferences', icon: Layers },
    { num: 5, title: 'Review', icon: FileCheck2 }
  ];

  const progressPercent = Math.round(((step - 1) / 4) * 100);

  return (
    <div className="min-h-[85vh] bg-slate-50/70 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-6">
        
        {/* Top Header Card */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-7 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#582C83] bg-purple-50 px-2.5 py-0.5 rounded-full border border-purple-200/60">
                  {language === 'ta' ? 'முதல் முறை பதிவு அமைவு' : 'First-Time Setup'}
                </span>
                <span className="text-xs text-slate-400">·</span>
                <span className="text-xs font-medium text-slate-500">
                  {step === 5 ? 'Final Step' : `Step ${step} of 5`}
                </span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                {language === 'ta' ? 'உங்கள் தகுதி விவரக்குறிப்பை அமைக்கவும்' : 'Set Up Your Eligibility Profile'}
              </h1>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed max-w-xl">
                {language === 'ta'
                  ? 'துல்லியமான அரசு வேலைகள், உதவித்தொகைகள், திட்டங்கள் மற்றும் தேர்வுகள் ஆகியவற்றைப் பெற உங்கள் கல்வி மற்றும் தகுதி விவரங்களை வழங்கவும்.'
                  : 'VetriVazhi matches official government schemes, scholarships, jobs, and exams tailored to your verified eligibility criteria.'}
              </p>
            </div>
            <div className="shrink-0 flex sm:flex-col items-center sm:items-end justify-between sm:justify-center border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100">
              <span className="text-xs font-semibold text-slate-600">Completion</span>
              <span className="text-xl font-bold text-emerald-600 font-mono">{progressPercent}%</span>
            </div>
          </div>

          {/* Stepper Bar */}
          <div className="mt-6 pt-5 border-t border-slate-100">
            <div className="grid grid-cols-5 gap-2">
              {stepList.map(s => {
                const Icon = s.icon;
                const isActive = step === s.num;
                const isDone = step > s.num;
                return (
                  <button
                    key={s.num}
                    type="button"
                    onClick={() => {
                      if (s.num < step) setStep(s.num);
                    }}
                    className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 p-2 rounded-xl text-center transition-all ${
                      isActive
                        ? 'bg-purple-50 text-[#582C83] font-semibold border border-purple-200 shadow-xs'
                        : isDone
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100/60 cursor-pointer'
                        : 'bg-slate-50 text-slate-400 border border-slate-200/60'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold ${
                        isActive
                          ? 'bg-[#582C83] text-white'
                          : isDone
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {isDone ? <Check className="w-3 h-3" /> : s.num}
                    </div>
                    <span className="text-xs hidden md:inline truncate">{s.title}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Global Error Banner */}
        {errorMsg && (
          <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-start gap-2.5 animate-fadeIn">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-semibold">Incomplete Required Fields</p>
              <p className="text-rose-700 leading-relaxed">{errorMsg}</p>
            </div>
          </div>
        )}

        {/* Main Step Form Card */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6">

          {/* ======================================================== */}
          {/* STEP 1: PERSONAL DETAILS */}
          {/* ======================================================== */}
          {step === 1 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-[#582C83]" />
                  <h2 className="text-sm font-semibold text-slate-900">
                    Step 1: Personal & Domicile Information
                  </h2>
                </div>
                <span className="text-[11px] text-slate-400">All fields required</span>
              </div>

              <div className="space-y-4">
                {/* Full Name */}
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Enter your legal full name as per Aadhaar / SSLC"
                    className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#582C83] focus:border-[#582C83] focus:outline-hidden transition-colors"
                  />
                </div>

                {/* DOB & Age Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Date of Birth <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="date"
                      required
                      value={formData.dateOfBirth}
                      onChange={e => {
                        const dob = e.target.value;
                        setFormData(prev => ({
                          ...prev,
                          dateOfBirth: dob,
                          age: calculateAge(dob)
                        }));
                      }}
                      className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#582C83] focus:border-[#582C83] focus:outline-hidden transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Age (Calculated Automatically)
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        readOnly
                        aria-readonly="true"
                        value={formData.age || ''}
                        placeholder="Calculated from DOB"
                        className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl text-slate-700 font-mono font-medium focus:outline-hidden cursor-not-allowed"
                      />
                      <span className="absolute right-3 top-2.5 text-xs text-slate-400 font-medium">years</span>
                    </div>
                  </div>
                </div>

                {/* Gender */}
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Gender <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formData.gender}
                    onChange={e => setFormData({ ...formData, gender: e.target.value as any })}
                    className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#582C83] focus:border-[#582C83] focus:outline-hidden transition-colors bg-white"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Transgender">Transgender</option>
                    <option value="Other">Other</option>
                    <option value="Prefer not to say">Prefer not to say</option>
                  </select>
                </div>

                {/* State & District */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      State of Domicile <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={formData.state}
                      onChange={e => {
                        const nextState = e.target.value;
                        const districts = getDistrictOptions(nextState);
                        setFormData(prev => ({
                          ...prev,
                          state: nextState,
                          district: districts.includes(prev.district) ? prev.district : (districts[0] || '')
                        }));
                      }}
                      className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#582C83] focus:border-[#582C83] focus:outline-hidden transition-colors bg-white"
                    >
                      {STATES_LIST.map(st => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      District <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={formData.district}
                      onChange={e => setFormData({ ...formData, district: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#582C83] focus:border-[#582C83] focus:outline-hidden transition-colors bg-white"
                    >
                      <option value="">Select your district</option>
                      {districtOptions.map(dist => (
                        <option key={dist} value={dist}>{dist}</option>
                      ))}
                      {districtOptions.length === 0 && (
                        <option value="All India">All India / Outside Listed Districts</option>
                      )}
                    </select>
                  </div>
                </div>

                {/* Beneficiary Categories (Optional Multi-Select for TN Welfare Schemes) */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-medium text-slate-700">
                      Beneficiary Categories (for Welfare Scheme Matching)
                    </label>
                    <span className="text-[11px] text-slate-400 font-medium">Optional</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {BENEFICIARY_CATEGORIES.map(cat => {
                      const active = formData.beneficiaryCategories.includes(cat.id);
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => handleBeneficiaryToggle(cat.id)}
                          className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold border transition-colors ${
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

                {/* Privacy & Trust Badge */}
                <div className="p-3 bg-slate-50 border border-slate-200/70 rounded-xl flex items-start gap-2.5 text-xs text-slate-600">
                  <Lock className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    <strong>Why we ask for personal details:</strong> Date of Birth determines age cutoffs for TNPSC, UPSC, and defense exams. State and District confirm native domicile reservation for state-sponsored welfare programs.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* STEP 2: EDUCATIONAL DETAILS */}
          {/* ======================================================== */}
          {step === 2 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-[#582C83]" />
                  <h2 className="text-sm font-semibold text-slate-900">
                    Step 2: Educational Qualifications & Study Status
                  </h2>
                </div>
                <span className="text-[11px] text-slate-400">Essential for scholarship matching</span>
              </div>

              <div className="space-y-4">
                {/* Current Education Level */}
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Current Education Level <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formData.educationLevel}
                    onChange={e => {
                      const lvl = e.target.value;
                      const options = COURSE_OPTIONS[lvl] || [];
                      setFormData(prev => ({
                        ...prev,
                        educationLevel: lvl,
                        course: options[0] || '',
                        department: ''
                      }));
                    }}
                    className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#582C83] focus:border-[#582C83] focus:outline-hidden transition-colors bg-white"
                  >
                    {EDUCATION_LEVELS.map(lvl => (
                      <option key={lvl.value} value={lvl.value}>{lvl.label}</option>
                    ))}
                  </select>
                </div>

                {/* Course / Degree */}
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Course / Degree Name <span className="text-rose-500">*</span>
                  </label>
                  {COURSE_OPTIONS[formData.educationLevel] && COURSE_OPTIONS[formData.educationLevel].length > 0 ? (
                    <div className="space-y-2">
                      <select
                        value={formData.course}
                        onChange={e => setFormData({ ...formData, course: e.target.value })}
                        className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#582C83] focus:border-[#582C83] focus:outline-hidden transition-colors bg-white"
                      >
                        <option value="">Select course / degree</option>
                        {COURSE_OPTIONS[formData.educationLevel].map(c => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                        <option value="Other">Other (Custom Degree / Qualification)</option>
                      </select>
                      {formData.course === 'Other' && (
                        <input
                          type="text"
                          required
                          placeholder="Type your course name (e.g. B.Voc Medical Lab Technology)"
                          onChange={e => setFormData({ ...formData, course: e.target.value })}
                          className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#582C83] focus:outline-hidden"
                        />
                      )}
                    </div>
                  ) : (
                    <input
                      type="text"
                      required
                      value={formData.course}
                      onChange={e => setFormData({ ...formData, course: e.target.value })}
                      placeholder="e.g. 10th Standard / Matriculation / B.Tech"
                      className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#582C83] focus:outline-hidden"
                    />
                  )}
                </div>

                {/* Academic Year & Passing Year */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Current Year of Study <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={formData.currentYear}
                      onChange={e => setFormData({ ...formData, currentYear: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#582C83] focus:border-[#582C83] focus:outline-hidden transition-colors bg-white"
                    >
                      <option value="1st Year">1st Year</option>
                      <option value="2nd Year">2nd Year</option>
                      <option value="3rd Year">3rd Year</option>
                      <option value="Final Year">Final Year</option>
                      <option value="Completed / Graduated">Completed / Graduated</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Expected Passing / Completion Year <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      required
                      min="1970"
                      max="2035"
                      value={formData.passingYear}
                      onChange={e => setFormData({ ...formData, passingYear: e.target.value })}
                      placeholder="e.g. 2026"
                      className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#582C83] focus:outline-hidden transition-colors font-mono"
                    />
                  </div>
                </div>

                {/* Degree Certificate Obtained? */}
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-2">
                    Degree Certificate Obtained? <span className="text-rose-500">*</span>
                  </label>
                  <div className="flex flex-wrap items-center gap-4">
                    <label
                      className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
                        formData.degreeCertificateObtained === true
                          ? 'bg-purple-50 border-[#582C83] text-[#582C83]'
                          : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="setupDegreeCertificateObtained"
                        value="yes"
                        checked={formData.degreeCertificateObtained === true}
                        onChange={() => setFormData(prev => ({ ...prev, degreeCertificateObtained: true }))}
                        className="accent-[#582C83]"
                      />
                      Yes
                    </label>
                    <label
                      className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
                        formData.degreeCertificateObtained === false
                          ? 'bg-purple-50 border-[#582C83] text-[#582C83]'
                          : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="setupDegreeCertificateObtained"
                        value="no"
                        checked={formData.degreeCertificateObtained === false}
                        onChange={() => setFormData(prev => ({ ...prev, degreeCertificateObtained: false }))}
                        className="accent-[#582C83]"
                      />
                      No
                    </label>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1.5">
                    If you are currently pursuing a degree and select No, 12th Standard (HSC) is treated as your highest completed qualification for eligibility matching.
                  </p>
                </div>

                {/* College / Institution (Optional) */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-medium text-slate-700">
                      College / Institution Name
                    </label>
                    <span className="text-[11px] text-slate-400 font-medium">Optional</span>
                  </div>
                  <div className="relative">
                    <Building className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      value={formData.college}
                      onChange={e => setFormData({ ...formData, college: e.target.value })}
                      placeholder="e.g. College of Engineering, Guindy / Government Arts College"
                      className="w-full pl-10 pr-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#582C83] focus:outline-hidden transition-colors"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* STEP 3: ELIGIBILITY DETAILS */}
          {/* ======================================================== */}
          {step === 3 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#582C83]" />
                  <h2 className="text-sm font-semibold text-slate-900">
                    Step 3: Welfare, Reservation & Eligibility Criteria
                  </h2>
                </div>
                <span className="text-[11px] text-slate-400">Strictly confidential</span>
              </div>

              <div className="space-y-4">
                {/* Community Category */}
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Community Category <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formData.category}
                    onChange={e => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#582C83] focus:border-[#582C83] focus:outline-hidden transition-colors bg-white"
                  >
                    {COMMUNITY_CATEGORIES.map(cat => (
                      <option key={cat.value} value={cat.value}>{cat.label}</option>
                    ))}
                  </select>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Used to filter Post-Matric Scholarships, Central Sector schemes, and fee waiver allowances.
                  </p>
                </div>

                {/* Annual Family Income */}
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Annual Family Income <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formData.incomeRange}
                    onChange={e => setFormData({ ...formData, incomeRange: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#582C83] focus:border-[#582C83] focus:outline-hidden transition-colors bg-white"
                  >
                    {INCOME_RANGES.map(inc => (
                      <option key={inc.value} value={inc.value}>{inc.label}</option>
                    ))}
                  </select>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Many government scholarships enforce strict family income ceilings (e.g. ₹2.5 Lakhs for NSP schemes).
                  </p>
                </div>

                {/* Disability Status */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-medium text-slate-700">
                      Disability Status (Divyangjan)
                    </label>
                    <span className="text-[11px] text-slate-400 font-medium">Optional</span>
                  </div>
                  <select
                    value={formData.disabilityStatus}
                    onChange={e => setFormData({ ...formData, disabilityStatus: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#582C83] focus:border-[#582C83] focus:outline-hidden transition-colors bg-white"
                  >
                    {DISABILITY_OPTIONS.map(dis => (
                      <option key={dis.value} value={dis.value}>{dis.label}</option>
                    ))}
                  </select>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Enables special reservation quotas, motorized vehicle aids, and dedicated Divyangjan fellowships.
                  </p>
                </div>

                {/* Dynamic Conditional Disability Verification Details */}
                {shouldShowDisabilityFields(formData.beneficiaryCategories, formData.disabilityStatus) && (
                  <div className="p-4 bg-purple-50/50 border border-purple-200/80 rounded-xl space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold text-[#582C83]">
                        Differently Abled Verification Details (TN Welfare Schemes)
                      </h3>
                      <span className="text-[10px] text-slate-500 font-medium">Optional · Confidential</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Specific Disability Category
                        </label>
                        <select
                          value={formData.disabilityCategory}
                          onChange={e => setFormData({ ...formData, disabilityCategory: e.target.value })}
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-[#582C83] focus:outline-hidden"
                        >
                          <option value="">Select category (if applicable)</option>
                          {DISABILITY_CATEGORIES.map(dc => (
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
                          onChange={e => setFormData({ ...formData, disabilityPercentage: e.target.value })}
                          placeholder="e.g. 40, 60, 75"
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-[#582C83] focus:outline-hidden"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          UDID / Disability Certificate Available?
                        </label>
                        <div className="flex items-center gap-3">
                          {[true, false].map(val => (
                            <label key={String(val)} className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                              <input
                                type="radio"
                                name="setupDisabilityCert"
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
                        <div className="flex items-center gap-3">
                          {[true, false].map(val => (
                            <label key={String(val)} className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                              <input
                                type="radio"
                                name="setupWelfareBoard"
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

                {/* Nationality */}
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nationality <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formData.nationality}
                    onChange={e => setFormData({ ...formData, nationality: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#582C83] focus:border-[#582C83] focus:outline-hidden transition-colors bg-white"
                  >
                    <option value="Indian">Indian Citizen</option>
                    <option value="OCI">Overseas Citizen of India (OCI / PIO)</option>
                    <option value="Other">Other Nationality</option>
                  </select>
                </div>

                {/* Dynamic Conditional Marital Status, Parent Status & Girl Child Details */}
                {shouldShowMaritalParentFields(
                  formData.beneficiaryCategories,
                  formData.maritalStatus,
                  formData.parentStatus
                ) && (
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold text-slate-800">
                        Family, Marital &amp; Girl Child Scheme Criteria
                      </h3>
                      <span className="text-[10px] text-slate-500 font-medium">Optional · Confidential</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Marital Status
                        </label>
                        <select
                          value={formData.maritalStatus}
                          onChange={e => setFormData({ ...formData, maritalStatus: e.target.value })}
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-[#582C83] focus:outline-hidden"
                        >
                          <option value="">Select marital status</option>
                          {MARITAL_STATUS_OPTIONS.map(ms => (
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
                          onChange={e => setFormData({ ...formData, parentStatus: e.target.value })}
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-[#582C83] focus:outline-hidden"
                        >
                          <option value="">Select parent status</option>
                          {PARENT_STATUS_OPTIONS.map(ps => (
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
                            onChange={e => setFormData({ ...formData, numberOfChildren: e.target.value })}
                            placeholder="e.g. 1 or 2"
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-[#582C83] focus:outline-hidden"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Children Gender Profile
                          </label>
                          <select
                            value={formData.childrenGender}
                            onChange={e => setFormData({ ...formData, childrenGender: e.target.value })}
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-[#582C83] focus:outline-hidden"
                          >
                            <option value="">Select children gender</option>
                            {CHILDREN_GENDER_OPTIONS.map(cg => (
                              <option key={cg} value={cg}>{cg}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Privacy & Safeguard Note */}
                <div className="p-3 bg-slate-50 border border-slate-200/70 rounded-xl flex items-start gap-2.5 text-xs text-slate-600">
                  <ShieldCheck className="w-4 h-4 text-purple-700 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    <strong>Zero-Data-Leakage Guarantee:</strong> Your social category and income data are never displayed publicly, never sold to marketers, and only used client-side and server-side to calculate matched government circulars.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* STEP 4: OPPORTUNITY PREFERENCES & EXAM SUBSCRIPTIONS */}
          {/* ======================================================== */}
          {step === 4 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#582C83]" />
                  <h2 className="text-sm font-semibold text-slate-900">
                    Step 4: Preferred Opportunity Categories & Exam Subscriptions
                  </h2>
                </div>
                <span className="text-[11px] text-slate-400">Select at least one</span>
              </div>

              <div>
                <p className="text-xs text-slate-500 mb-4 leading-relaxed">
                  Select the categories you want VetriVazhi to personalize and send official notifications for. Only matching eligible opportunities will trigger alerts.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {PREFERRED_CATEGORY_META.map(pref => {
                    const isSelected = formData.selectedCategories.includes(pref.id);
                    return (
                      <button
                        key={pref.id}
                        type="button"
                        onClick={() => handleInterestToggle(pref.id)}
                        className={`flex items-start gap-3 p-3.5 rounded-xl border text-left transition-all ${
                          isSelected
                            ? 'border-[#582C83] bg-purple-50/70 text-slate-900 shadow-xs ring-1 ring-[#582C83]'
                            : 'border-slate-200/90 hover:border-slate-300 bg-white text-slate-700'
                        }`}
                      >
                        <div
                          className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                            isSelected
                              ? 'bg-[#582C83] border-[#582C83] text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3" />}
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-slate-900">{pref.title}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2 leading-relaxed">
                            {pref.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* STEP 5: REVIEW & FINAL CONFIRMATION */}
          {/* ======================================================== */}
          {step === 5 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <FileCheck2 className="w-4 h-4 text-[#582C83]" />
                  <h2 className="text-sm font-semibold text-slate-900">
                    Step 5: Review & Confirm Profile
                  </h2>
                </div>
                <span className="text-[11px] text-emerald-700 font-semibold bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-200">
                  Ready to Save
                </span>
              </div>

              <p className="text-xs text-slate-500 leading-relaxed">
                Review your profile information before submitting. You can click <strong>Edit</strong> on any section to make quick corrections.
              </p>

              <div className="grid grid-cols-1 gap-4">
                {/* 1. Personal Details Card */}
                <div className="bg-slate-50/80 border border-slate-200/80 rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between border-b border-slate-200/60 pb-2">
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-[#582C83]" />
                      Personal & Domicile Details
                    </span>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="text-xs font-semibold text-[#582C83] hover:underline flex items-center gap-1"
                    >
                      <Edit3 className="w-3 h-3" />
                      Edit
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1 text-xs">
                    <div>
                      <span className="text-[11px] text-slate-400 block">Full Name</span>
                      <span className="font-semibold text-slate-900">{formData.name}</span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400 block">Date of Birth & Age</span>
                      <span className="font-semibold text-slate-900">{formData.dateOfBirth} ({formData.age} yrs)</span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400 block">Gender</span>
                      <span className="font-semibold text-slate-900">{formData.gender}</span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400 block">State</span>
                      <span className="font-semibold text-slate-900">{formData.state}</span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400 block">District</span>
                      <span className="font-semibold text-slate-900">{formData.district}</span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400 block">Nationality</span>
                      <span className="font-semibold text-slate-900">{formData.nationality}</span>
                    </div>
                  </div>
                </div>

                {/* 2. Educational Details Card */}
                <div className="bg-slate-50/80 border border-slate-200/80 rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between border-b border-slate-200/60 pb-2">
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <GraduationCap className="w-3.5 h-3.5 text-[#582C83]" />
                      Educational Qualification
                    </span>
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="text-xs font-semibold text-[#582C83] hover:underline flex items-center gap-1"
                    >
                      <Edit3 className="w-3 h-3" />
                      Edit
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1 text-xs">
                    <div>
                      <span className="text-[11px] text-slate-400 block">Education Level</span>
                      <span className="font-semibold text-slate-900">{formData.educationLevel}</span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400 block">Course / Degree</span>
                      <span className="font-semibold text-slate-900 truncate block">{formData.course}</span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400 block">Current Status</span>
                      <span className="font-semibold text-slate-900">{formData.currentYear}</span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400 block">Completion Year</span>
                      <span className="font-semibold text-slate-900">{formData.passingYear}</span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400 block">College / Institution</span>
                      <span className="font-semibold text-slate-900">{formData.college || 'Not specified'}</span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400 block">Degree Certificate Obtained?</span>
                      <span className="font-semibold text-slate-900">
                        {formData.degreeCertificateObtained ? 'Yes' : 'No'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 3. Eligibility Criteria Card */}
                <div className="bg-slate-50/80 border border-slate-200/80 rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between border-b border-slate-200/60 pb-2">
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#582C83]" />
                      Reservation & Welfare Details
                    </span>
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      className="text-xs font-semibold text-[#582C83] hover:underline flex items-center gap-1"
                    >
                      <Edit3 className="w-3 h-3" />
                      Edit
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1 text-xs">
                    <div>
                      <span className="text-[11px] text-slate-400 block">Community Category</span>
                      <span className="font-semibold text-slate-900">{formData.category}</span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400 block">Annual Family Income</span>
                      <span className="font-semibold text-slate-900">{formData.incomeRange}</span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400 block">Disability Status</span>
                      <span className="font-semibold text-slate-900">
                        {formData.disabilityStatus}
                        {formData.disabilityPercentage ? ` (${formData.disabilityPercentage}%)` : ''}
                      </span>
                    </div>
                    {formData.beneficiaryCategories.length > 0 && (
                      <div className="col-span-2 sm:col-span-3">
                        <span className="text-[11px] text-slate-400 block">Beneficiary Categories</span>
                        <span className="font-semibold text-[#582C83]">
                          {formData.beneficiaryCategories.join(', ')}
                        </span>
                      </div>
                    )}
                    {formData.maritalStatus && (
                      <div>
                        <span className="text-[11px] text-slate-400 block">Marital Status</span>
                        <span className="font-semibold text-slate-900">{formData.maritalStatus}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* 4. Selected Preferences Card */}
                <div className="bg-slate-50/80 border border-slate-200/80 rounded-xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between border-b border-slate-200/60 pb-2">
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-[#582C83]" />
                      Opportunity Categories ({formData.selectedCategories.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setStep(4)}
                      className="text-xs font-semibold text-[#582C83] hover:underline flex items-center gap-1"
                    >
                      <Edit3 className="w-3 h-3" />
                      Edit
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {formData.selectedCategories.map(i => (
                      <span
                        key={i}
                        className="text-[11px] font-semibold text-[#582C83] bg-purple-50 px-2.5 py-1 rounded-md border border-purple-200/60"
                      >
                        {i}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Citizen Accuracy Declaration */}
              <div className="p-4 bg-purple-50/50 border border-purple-200/70 rounded-xl space-y-2">
                <label className="flex items-start gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={formData.confirmedAccuracy}
                    onChange={e => setFormData({ ...formData, confirmedAccuracy: e.target.checked })}
                    className="w-4 h-4 mt-0.5 rounded border-slate-300 text-[#582C83] focus:ring-[#582C83]"
                  />
                  <span className="text-xs text-slate-700 leading-relaxed">
                    I confirm that the educational, personal, and welfare information provided above is accurate to the best of my knowledge. I understand that VetriVazhi provides algorithmic suitability matches and that official conducting bodies determine final selection and certificate verification.
                  </span>
                </label>
              </div>
            </div>
          )}

          {/* Navigation Controls Bar */}
          <div className="flex items-center justify-between pt-6 border-t border-slate-100">
            {step > 1 ? (
              <button
                type="button"
                onClick={handleBack}
                className="flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Previous Step</span>
              </button>
            ) : (
              <div />
            )}

            {step < 5 ? (
              <button
                type="button"
                onClick={handleNext}
                className="flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors shadow-xs cursor-pointer"
              >
                <span>Continue</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                disabled={saving || !formData.confirmedAccuracy}
                onClick={handleFinish}
                className="flex items-center gap-2 px-6 py-2.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 rounded-xl transition-colors shadow-sm disabled:cursor-not-allowed cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-emerald-200" />
                <span>{saving ? 'Saving Profile to Database...' : 'Complete & Explore Opportunities'}</span>
              </button>
            )}
          </div>

        </div>

      </div>
    </div>
  );
};

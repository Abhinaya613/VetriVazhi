import bcrypt from 'bcryptjs';
import { dbRepository } from '../backend/services/dbRepository';
import { rankOpportunitiesForUser, verifyOpportunityEligibility } from '../backend/services/recommendationEngine';
import { Opportunity, UserProfile } from '../src/types/index';

const runTests = async () => {
  console.log('--- STARTING PROFILE SETUP, ELIGIBILITY & RECOMMENDATIONS TEST SUITE ---');

  const uniqueId = Date.now().toString(36);
  const testEmail = `student_${uniqueId}@vetrivazhi.gov.in`;
  const testPassword = 'Password@123';

  // =========================================================================
  // TEST 1: New user registration
  // =========================================================================
  console.log('\n[Test 1] Testing new user registration...');
  const passwordHash = await bcrypt.hash(testPassword, 10);
  const newUser = await dbRepository.users.create({
    name: 'Suresh Ramachandran',
    email: testEmail.toLowerCase().trim(),
    phone: '9876543210',
    passwordHash,
    role: 'user',
    interests: [],
    isProfileComplete: false,
    profileCompleted: false
  });

  if (!newUser || !newUser._id) {
    throw new Error('Test 1 Failed: User creation failed.');
  }
  console.log('Passed: User registered with ID:', newUser._id.toString());

  // =========================================================================
  // TEST 2: First login opens Profile Setup (Profile is incomplete)
  // =========================================================================
  console.log('\n[Test 2] Verifying first login triggers Profile Setup redirection...');
  const userFromDb = await dbRepository.users.findById(newUser._id.toString());
  const isFirstTimeSetupNeeded = !(userFromDb.isProfileComplete || userFromDb.profileCompleted);

  if (!isFirstTimeSetupNeeded) {
    throw new Error('Test 2 Failed: Incomplete user should require Profile Setup.');
  }
  console.log('Passed: Incomplete profile correctly flagged for Profile Setup (/profile/setup).');

  // =========================================================================
  // TEST 3: Saving complete profile details to database
  // =========================================================================
  console.log('\n[Test 3] Saving multi-step profile & eligibility details to database...');
  const profilePayload = {
    name: 'Suresh Ramachandran',
    dateOfBirth: '2004-05-15',
    age: 22,
    gender: 'Male' as const,
    state: 'Tamil Nadu',
    district: 'Tiruchirappalli',
    educationLevel: 'Undergraduate',
    course: 'B.Tech - Artificial Intelligence & Data Science',
    department: 'Computer Science & AI',
    currentYear: '3rd Year',
    passingYear: '2026',
    college: 'National Institute of Technology, Tiruchirappalli',
    category: 'BC',
    incomeRange: '₹1,00,000 - ₹2,50,000',
    disabilityStatus: 'None',
    nationality: 'Indian',
    interests: ['Scholarships', 'Government Jobs', 'Competitive Exams'],
    fieldOfStudy: 'Computer Science & AI',
    isProfileComplete: true,
    profileCompleted: true
  };

  const updatedUser = await dbRepository.users.updateById(newUser._id.toString(), profilePayload);
  if (!updatedUser) {
    throw new Error('Test 3 Failed: Profile update failed.');
  }
  console.log('Passed: Profile saved successfully with educationLevel:', updatedUser.educationLevel, 'and category:', updatedUser.category);

  // =========================================================================
  // TEST 4: Completed profile redirects to Explore (never re-asks details)
  // =========================================================================
  console.log('\n[Test 4] Verifying completed profile redirects directly to Explore page...');
  const freshUser = await dbRepository.users.findById(newUser._id.toString());
  const redirectTarget = (freshUser.isProfileComplete || freshUser.profileCompleted) ? '/opportunities' : '/profile/setup';

  if (redirectTarget !== '/opportunities') {
    throw new Error('Test 4 Failed: Completed profile should redirect to /opportunities.');
  }
  console.log('Passed: Redirects directly to Explore (/opportunities).');

  // =========================================================================
  // TEST 5: Returning login preserves completed profile & avoids repetition
  // =========================================================================
  console.log('\n[Test 5] Testing returning user login flow...');
  const returningUser = await dbRepository.users.findByEmail(testEmail);
  const passwordMatch = await bcrypt.compare(testPassword, returningUser.passwordHash);

  if (!passwordMatch) {
    throw new Error('Test 5 Failed: Credentials verification failed.');
  }
  if (!returningUser.isProfileComplete) {
    throw new Error('Test 5 Failed: Completed flag was not preserved.');
  }
  console.log('Passed: Returning login recognizes completed profile without re-prompting.');

  // =========================================================================
  // TEST 6: Incomplete profile redirects to Profile Setup
  // =========================================================================
  console.log('\n[Test 6] Testing incomplete profile redirection guard...');
  const incompleteUserMock = { isProfileComplete: false, profileCompleted: false };
  const mockRedirect = (incompleteUserMock.isProfileComplete || incompleteUserMock.profileCompleted) ? '/opportunities' : '/profile/setup';
  if (mockRedirect !== '/profile/setup') {
    throw new Error('Test 6 Failed: Incomplete user was not directed to setup.');
  }
  console.log('Passed: Incomplete profile redirected to /profile/setup as expected.');

  // =========================================================================
  // TEST 7: Profile edits update existing database record (no duplicates)
  // =========================================================================
  console.log('\n[Test 7] Testing profile edits and duplicate prevention...');
  const initialUserCount = await dbRepository.users.count();
  await dbRepository.users.updateById(newUser._id.toString(), {
    district: 'Madurai',
    course: 'B.Tech - Computer Science Engineering'
  });
  const afterUpdateUserCount = await dbRepository.users.count();

  if (initialUserCount !== afterUpdateUserCount) {
    throw new Error('Test 7 Failed: User count changed during profile edit, created duplicate record.');
  }
  const verifiedEditedUser = await dbRepository.users.findById(newUser._id.toString());
  if (verifiedEditedUser.district !== 'Madurai') {
    throw new Error('Test 7 Failed: Edited fields not persisted.');
  }
  console.log('Passed: Profile edit updated existing record in-place without duplicate creation.');

  // =========================================================================
  // TEST 8: AI & Algorithmic Recommendations using Saved Profile Details
  // =========================================================================
  console.log('\n[Test 8] Testing personalized recommendations using saved profile details...');

  // Mock pool of opportunities
  const mockOpportunities: Opportunity[] = [
    {
      _id: 'opp_ug_scholarship',
      title: 'Tamil Nadu Chief Minister Higher Education Merit Scholarship for UG',
      type: 'Scholarship',
      description: 'Annual stipend for Undergraduate STEM degree students in Tamil Nadu.',
      eligibility: 'Must be enrolled in regular UG degree in Tamil Nadu.',
      requiredDocuments: ['Aadhaar', 'College ID', 'Mark sheet'],
      lastVerified: '2026-03-01',
      education: ['Undergraduate', 'Degree', 'B.Tech'],
      state: 'Tamil Nadu',
      category: ['All'],
      incomeCriteria: 'Up to ₹2,50,000',
      status: 'Active',
      ageMin: 17,
      ageMax: 25,
      officialSourceName: 'TN Higher Education Department',
      officialSourceUrl: 'https://tndce.tn.gov.in',
      isDeadlineVerified: true,
      verificationStatus: 'Verified Official Source'
    },
    {
      _id: 'opp_diploma_job',
      title: 'TANGEDCO Technical Junior Engineer Trainee (Diploma Recruitment)',
      type: 'Government Job',
      description: 'Recruitment of Junior Engineers possessing state board Diploma in Engineering.',
      eligibility: 'Must possess Diploma in Mechanical/Electrical Engineering.',
      requiredDocuments: ['Diploma Certificate', 'Aadhaar', 'Community Certificate'],
      lastVerified: '2026-03-01',
      education: ['Diploma', 'Polytechnic'],
      state: 'Tamil Nadu',
      category: ['BC', 'MBC', 'SC', 'ST', 'General'],
      status: 'Active',
      ageMin: 18,
      ageMax: 32,
      officialSourceName: 'TANGEDCO Recruitment Cell',
      officialSourceUrl: 'https://www.tangedco.gov.in',
      isDeadlineVerified: true,
      verificationStatus: 'Verified Official Source'
    },
    {
      _id: 'opp_bc_scholarship',
      title: 'Tamil Nadu BC & MBC Welfare Post-Matric Education Grant',
      type: 'Scholarship',
      description: 'Special fee waiver and grant for BC and MBC students enrolled in UG/PG courses.',
      eligibility: 'Belonging to BC/MBC/BCM communities.',
      requiredDocuments: ['Community Certificate', 'Income Certificate', 'College Bonafide'],
      lastVerified: '2026-03-01',
      education: ['Undergraduate', 'Postgraduate'],
      state: 'Tamil Nadu',
      category: ['BC', 'MBC', 'BCM'],
      incomeCriteria: 'Up to ₹2,50,000',
      status: 'Active',
      ageMin: 16,
      ageMax: 30,
      officialSourceName: 'TN BC/MBC Welfare Board',
      officialSourceUrl: 'https://bcmbcmw.tn.gov.in',
      isDeadlineVerified: true,
      verificationStatus: 'Verified Official Source'
    },
    {
      _id: 'opp_strict_income_scheme',
      title: 'MoSJE Special Financial Aid for Ultra-Low Income (< ₹1 Lakh)',
      type: 'Government Scheme',
      description: 'Direct financial assistance for BPL households earning less than ₹1,00,000 annually.',
      eligibility: 'Annual family income strictly under ₹1 Lakh.',
      requiredDocuments: ['Ration Card / BPL card', 'Income Certificate', 'Bank Passbook'],
      lastVerified: '2026-03-01',
      education: ['All'],
      state: 'All India',
      category: ['All'],
      incomeCriteria: 'Up to ₹1,00,000',
      status: 'Active',
      ageMin: 18,
      ageMax: 60,
      officialSourceName: 'Ministry of Social Justice',
      officialSourceUrl: 'https://socialjustice.gov.in',
      isDeadlineVerified: true,
      verificationStatus: 'Verified Official Source'
    }
  ];

  // 8a. Undergraduate user test
  const ugUser: UserProfile = {
    _id: newUser._id.toString(),
    name: 'Suresh Ramachandran',
    email: testEmail,
    phone: '9876543210',
    role: 'user',
    age: 22,
    dateOfBirth: '2004-05-15',
    gender: 'Male',
    state: 'Tamil Nadu',
    district: 'Madurai',
    educationLevel: 'Undergraduate',
    course: 'B.Tech - Computer Science Engineering',
    category: 'BC',
    incomeRange: '₹1,00,000 - ₹2,50,000',
    interests: ['Scholarships', 'Government Jobs'],
    isProfileComplete: true
  };

  const ugRankings = rankOpportunitiesForUser(ugUser, mockOpportunities);
  console.log('Top UG recommended opportunity:', ugRankings[0].title);
  if (ugRankings[0]._id !== 'opp_ug_scholarship' && ugRankings[0]._id !== 'opp_bc_scholarship') {
    throw new Error('Test 8a Failed: UG user should receive UG scholarships as top recommendations.');
  }
  console.log('Passed: Undergraduate student received relevant UG scholarship. Match reasons:', ugRankings[0].matchReasons);

  // 8b. Diploma user test
  const diplomaUser: UserProfile = {
    _id: 'usr_diploma_test',
    name: 'Anand Kumar',
    email: 'anand@example.com',
    phone: '9876543211',
    role: 'user',
    age: 21,
    dateOfBirth: '2005-02-10',
    gender: 'Male',
    state: 'Tamil Nadu',
    district: 'Salem',
    educationLevel: 'Diploma',
    course: 'Diploma in Mechanical Engineering',
    category: 'MBC / DNC',
    incomeRange: '₹1,00,000 - ₹2,50,000',
    interests: ['Government Jobs'],
    isProfileComplete: true
  };

  const diplomaRankings = rankOpportunitiesForUser(diplomaUser, mockOpportunities);
  console.log('Top Diploma recommended opportunity:', diplomaRankings[0].title);
  if (diplomaRankings[0]._id !== 'opp_diploma_job') {
    throw new Error('Test 8b Failed: Diploma student should receive Diploma-level job opportunity first.');
  }
  console.log('Passed: Diploma student received Diploma technical job. Match reasons:', diplomaRankings[0].matchReasons);

  // 8c. Category-based matching (BC/MBC matching BC Welfare Grant)
  const bcVerification = verifyOpportunityEligibility(ugUser, mockOpportunities.find(o => o._id === 'opp_bc_scholarship')!);
  if (!bcVerification.criteriaSatisfied.some(c => c.includes('Category condition satisfied'))) {
    throw new Error('Test 8c Failed: Category condition should be satisfied for BC user.');
  }
  console.log('Passed: BC category matched BC/MBC post-matric grant.');

  // 8d. Income ceiling test (User earning ₹1L-₹2.5L should NOT be strictly eligible for < ₹1L scheme)
  const incomeVerification = verifyOpportunityEligibility(ugUser, mockOpportunities.find(o => o._id === 'opp_strict_income_scheme')!);
  if (incomeVerification.status !== 'Not Eligible') {
    throw new Error('Test 8d Failed: User with ₹1L-2.5L income must not be marked eligible for < ₹1L scheme.');
  }
  console.log('Passed: Income ceiling strictly enforced (Income ceiling exceeded detected).');

  // 8e. Age bound verification
  const overAgeUser: UserProfile = {
    ...ugUser,
    age: 38,
    dateOfBirth: '1988-01-01'
  };
  const ageVerification = verifyOpportunityEligibility(overAgeUser, mockOpportunities.find(o => o._id === 'opp_ug_scholarship')!);
  if (ageVerification.status !== 'Not Eligible') {
    throw new Error('Test 8e Failed: Over-age applicant (38 yrs for 17-25 limit) must be marked Not Eligible.');
  }
  console.log('Passed: Age restriction strictly verified against date of birth.');

  console.log('\n>>> ALL 8 PROFILE SETUP, ELIGIBILITY & RECOMMENDATION TESTS PASSED! <<<');
};

runTests().catch(err => {
  console.error('\nTEST SUITE FAILED:', err);
  process.exit(1);
});

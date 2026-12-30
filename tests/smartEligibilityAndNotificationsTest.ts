import express from 'express';
import cookieParser from 'cookie-parser';
import assert from 'assert';
import http from 'http';
import { connectDB } from '../backend/config/db';
import { dbRepository } from '../backend/services/dbRepository';
import {
  verifyOpportunityEligibility,
  rankOpportunitiesForUser,
  computeMissingProfileFieldsSummary
} from '../backend/services/recommendationEngine';
import {
  syncOpportunityStatuses,
  checkAndSendDeadlineReminders,
  dispatchOfficialNotificationEvent
} from '../backend/services/deadlineNotifier';
import authRoutes from '../backend/routes/authRoutes';
import profileRoutes from '../backend/routes/profileRoutes';
import opportunityRoutes from '../backend/routes/opportunityRoutes';
import notificationRoutes from '../backend/routes/notificationRoutes';
import adminRoutes from '../backend/routes/adminRoutes';
import entrepreneurshipRoutes from '../backend/routes/entrepreneurshipRoutes';
import { errorHandler } from '../backend/middleware/errorHandler';

const daysFromNowIso = (days: number): string => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
};

const apiCall = async (
  baseUrl: string,
  path: string,
  options: { method?: string; token?: string; cookie?: string; body?: any } = {}
) => {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.token) {
    headers['Authorization'] = `Bearer ${options.token}`;
  }
  if (options.cookie) {
    headers['Cookie'] = options.cookie;
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined
  });

  const setCookieHeader = res.headers.get('set-cookie');
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data, setCookie: setCookieHeader };
};

const extractCookiePair = (setCookie: string | null): string | undefined => {
  if (!setCookie) return undefined;
  const part = setCookie.split(';')[0];
  return part && part.includes('=') ? part : undefined;
};

async function runSmartEligibilityAndNotificationTests() {
  console.log('==================================================================');
  console.log(' SMART ELIGIBILITY FILTERING & PERSONALIZED NOTIFICATION TEST SUITE');
  console.log('==================================================================');

  await connectDB();

  // Create isolated Express app with real API routers
  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use('/api/auth', authRoutes);
  app.use('/api/profile', profileRoutes);
  app.use('/api/opportunities', opportunityRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/entrepreneurship', entrepreneurshipRoutes);
  app.use(errorHandler);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address() as any;
  const baseUrl = `http://127.0.0.1:${address.port}`;

  const createdUserIds: string[] = [];
  const createdOppIds: string[] = [];

  try {
    const suffix = Date.now().toString(36);
    const future3Days = daysFromNowIso(3);
    const future5Days = daysFromNowIso(5);
    const future6Days = daysFromNowIso(6);
    const pastDate = '2024-01-15';

    // Seed controlled test opportunities covering exact edge cases
    const oppGroup4 = await dbRepository.opportunities.create({
      title: `TNPSC Group 4 Official Combined Civil Services Notification ${suffix}`,
      type: 'Competitive Exam',
      subcategory: 'TNPSC Group 4',
      examName: 'TNPSC Group 4',
      description: 'Official TNPSC Combined Civil Services Examination-IV (Group IV & VAO) notification.',
      state: 'Tamil Nadu',
      eligibility: 'SSLC / 10th Standard pass and above, Tamil Nadu resident, Age 18-32',
      education: ['SSLC', '10th', 'HSC', 'Diploma', 'Undergraduate', 'Postgraduate'],
      category: ['All'],
      ageMin: 18,
      ageMax: 32,
      publishedDate: daysFromNowIso(-2),
      applicationStartDate: daysFromNowIso(-2),
      applicationDeadline: future3Days,
      requiredDocuments: ['SSLC Marksheet', 'Aadhaar Card'],
      officialSourceName: 'Tamil Nadu Public Service Commission (TNPSC)',
      officialSourceUrl: 'https://www.tnpsc.gov.in/',
      officialApplicationUrl: 'https://apply.tnpscexams.in/',
      lastVerified: daysFromNowIso(0),
      verificationStatus: 'Verified Official Source',
      isDeadlineVerified: true,
      status: 'Closing Soon'
    });
    createdOppIds.push(oppGroup4._id.toString());

    const oppGroup1 = await dbRepository.opportunities.create({
      title: `TNPSC Group 1 Official Civil Services Recruitment ${suffix}`,
      type: 'Competitive Exam',
      subcategory: 'TNPSC Group 1',
      examName: 'TNPSC Group 1',
      description: 'TNPSC Combined Civil Services-I (Group I Services) Deputy Collector & DSP notification.',
      state: 'Tamil Nadu',
      eligibility: 'Any Undergraduate Degree required, Age 21-34',
      education: ['Undergraduate', 'Postgraduate'],
      category: ['All'],
      ageMin: 21,
      ageMax: 34,
      publishedDate: daysFromNowIso(-2),
      applicationStartDate: daysFromNowIso(-2),
      applicationDeadline: future3Days,
      requiredDocuments: ['Degree Certificate', 'Aadhaar Card'],
      officialSourceName: 'Tamil Nadu Public Service Commission (TNPSC)',
      officialSourceUrl: 'https://www.tnpsc.gov.in/',
      officialApplicationUrl: 'https://apply.tnpscexams.in/',
      lastVerified: daysFromNowIso(0),
      verificationStatus: 'Verified Official Source',
      isDeadlineVerified: true,
      status: 'Closing Soon'
    });
    createdOppIds.push(oppGroup1._id.toString());

    const oppUpsc = await dbRepository.opportunities.create({
      title: `UPSC Civil Services (IAS/IPS/IFS) Examination ${suffix}`,
      type: 'Competitive Exam',
      subcategory: 'UPSC Civil Services',
      examName: 'UPSC Civil Services',
      description: 'Union Public Service Commission Civil Services Preliminary & Mains Examination.',
      state: 'All India',
      eligibility: 'Bachelor Degree (Undergraduate) or higher required, Age 21-32',
      education: ['Undergraduate', 'Postgraduate'],
      category: ['All'],
      ageMin: 21,
      ageMax: 32,
      publishedDate: daysFromNowIso(-2),
      applicationStartDate: daysFromNowIso(-2),
      applicationDeadline: future3Days,
      requiredDocuments: ['Degree Certificate', 'Photo ID'],
      officialSourceName: 'Union Public Service Commission (UPSC)',
      officialSourceUrl: 'https://upsconline.nic.in/',
      officialApplicationUrl: 'https://upsconline.nic.in/',
      lastVerified: daysFromNowIso(0),
      verificationStatus: 'Verified Official Source',
      isDeadlineVerified: true,
      status: 'Closing Soon'
    });
    createdOppIds.push(oppUpsc._id.toString());

    const oppBanking = await dbRepository.opportunities.create({
      title: `IBPS Probationary Officer (PO) Banking Recruitment ${suffix}`,
      type: 'Competitive Exam',
      subcategory: 'Banking Exams',
      examName: 'Banking Exams',
      description: 'Institute of Banking Personnel Selection CRP PO/MT Common Recruitment Process.',
      state: 'All India',
      eligibility: 'Undergraduate degree required, Age 20-30',
      education: ['Undergraduate', 'Postgraduate'],
      category: ['All'],
      ageMin: 20,
      ageMax: 30,
      publishedDate: daysFromNowIso(-1),
      applicationStartDate: daysFromNowIso(-1),
      applicationDeadline: future5Days,
      requiredDocuments: ['Degree Certificate', 'Aadhaar Card'],
      officialSourceName: 'Institute of Banking Personnel Selection (IBPS)',
      officialSourceUrl: 'https://www.ibps.in/',
      officialApplicationUrl: 'https://www.ibps.in/',
      lastVerified: daysFromNowIso(0),
      verificationStatus: 'Verified Official Source',
      isDeadlineVerified: true,
      status: 'Applications Open'
    });
    createdOppIds.push(oppBanking._id.toString());

    const oppScholarship = await dbRepository.opportunities.create({
      title: `Tamil Nadu Post-Matric Merit Scholarship ${suffix}`,
      type: 'Scholarship',
      subcategory: 'Scholarships',
      description: 'Official Tamil Nadu higher education tuition & stipend scholarship for UG/PG students.',
      state: 'Tamil Nadu',
      eligibility: 'Undergraduate or Postgraduate students in Tamil Nadu, family income <= 5 Lakhs',
      education: ['Undergraduate', 'Postgraduate'],
      category: ['All'],
      ageMin: 17,
      ageMax: 30,
      incomeCriteria: 'Annual family income up to ₹5,00,000',
      publishedDate: daysFromNowIso(-1),
      applicationStartDate: daysFromNowIso(-1),
      applicationDeadline: future3Days,
      requiredDocuments: ['Bonafide Certificate', 'Income Certificate'],
      officialSourceName: 'Directorate of Collegiate Education, TN',
      officialSourceUrl: 'https://scholarships.gov.in/',
      officialApplicationUrl: 'https://scholarships.gov.in/',
      lastVerified: daysFromNowIso(0),
      verificationStatus: 'Verified Official Source',
      isDeadlineVerified: true,
      status: 'Closing Soon'
    });
    createdOppIds.push(oppScholarship._id.toString());

    const oppExpired = await dbRepository.opportunities.create({
      title: `Expired TNPSC Old Recruitment Cycle ${suffix}`,
      type: 'Competitive Exam',
      subcategory: 'TNPSC Group 4',
      examName: 'TNPSC Group 4',
      description: 'Expired recruitment cycle whose deadline already passed.',
      state: 'Tamil Nadu',
      eligibility: '10th / SSLC pass, Age 18-35',
      education: ['SSLC', 'Undergraduate'],
      category: ['All'],
      ageMin: 18,
      ageMax: 35,
      applicationDeadline: pastDate,
      requiredDocuments: ['Aadhaar Card'],
      officialSourceName: 'TNPSC Archive',
      officialSourceUrl: 'https://www.tnpsc.gov.in/',
      lastVerified: pastDate,
      verificationStatus: 'Verified Official Source',
      isDeadlineVerified: true,
      status: 'Active' // Intentionally stale status to test syncOpportunityStatuses()
    });
    createdOppIds.push(oppExpired._id.toString());

    // Helper to register & configure a user via real HTTP endpoints
    const registerUser = async (emailPrefix: string, profile: any) => {
      const email = `${emailPrefix}_${suffix}@test.vetrivazhi.gov.in`;
      const password = 'TestPassword@2026';
      const reg = await apiCall(baseUrl, '/api/auth/register', {
        method: 'POST',
        body: {
          name: profile.name || 'Test Citizen',
          email,
          phone: '9876543210',
          password,
          confirmPassword: password
        }
      });
      assert.strictEqual(reg.status, 201, `Registration failed for ${email}: ${JSON.stringify(reg.data)}`);
      const token = reg.data.token as string;
      const userId = reg.data.user._id as string;
      createdUserIds.push(userId);

      const upd = await apiCall(baseUrl, '/api/profile', {
        method: 'PUT',
        token,
        body: {
          ...profile,
          isProfileComplete: true,
          profileCompleted: true
        }
      });
      assert.strictEqual(upd.status, 200, `Profile update failed: ${JSON.stringify(upd.data)}`);
      return { email, password, token, userId, user: upd.data.user };
    };

    // =========================================================================
    // TEST 1: User subscribes ONLY to TNPSC Group 4 -> receives ONLY Group 4
    // =========================================================================
    console.log('\n[Test 1] Subscribing ONLY to TNPSC Group 4...');
    const userGroup4 = await registerUser('tnpsc_g4_only', {
      name: 'Aravind TNPSC',
      dateOfBirth: '2001-04-10',
      age: 25,
      gender: 'Male',
      state: 'Tamil Nadu',
      district: 'Madurai',
      educationLevel: 'Undergraduate',
      course: 'B.Sc Computer Science',
      category: 'BC',
      incomeRange: '₹1,00,000 - ₹2,50,000',
      selectedCategories: ['Government Exams'],
      selectedExams: ['TNPSC Group 4'],
      interests: ['Government Exams']
    });

    const eval1 = await checkAndSendDeadlineReminders();
    assert(eval1.dispatched >= 0);

    const notifRes1 = await apiCall(baseUrl, '/api/notifications', { token: userGroup4.token });
    assert.strictEqual(notifRes1.status, 200);
    const titles1 = (notifRes1.data.notifications || []).map((n: any) => n.opportunityTitle || n.title);
    assert(
      titles1.some((t: string) => t.includes(oppGroup4.title)),
      `Expected TNPSC Group 4 alert for User 1, got: ${JSON.stringify(titles1)}`
    );
    assert(
      !titles1.some((t: string) => t.includes(oppGroup1.title) || t.includes(oppUpsc.title) || t.includes(oppScholarship.title) || t.includes(oppBanking.title)),
      `User 1 leaked non-Group 4 alerts: ${JSON.stringify(titles1)}`
    );
    console.log(`PASSED Test 1: Received ${titles1.length} alert(s), strictly TNPSC Group 4 only.`);

    // =========================================================================
    // TEST 2: User subscribes to TNPSC Group 4 AND UPSC Civil Services
    // =========================================================================
    console.log('\n[Test 2] Subscribing to TNPSC Group 4 AND UPSC Civil Services...');
    const userDualExam = await registerUser('tnpsc_upsc_dual', {
      name: 'Priya Aspirant',
      dateOfBirth: '2000-06-15',
      age: 26,
      gender: 'Female',
      state: 'Tamil Nadu',
      district: 'Chennai',
      educationLevel: 'Undergraduate',
      course: 'B.A Public Administration',
      category: 'General',
      incomeRange: '₹2,50,000 - ₹5,00,000',
      selectedCategories: ['Government Exams'],
      selectedExams: ['TNPSC Group 4', 'UPSC Civil Services'],
      interests: ['Government Exams']
    });

    const notifRes2 = await apiCall(baseUrl, '/api/notifications', { token: userDualExam.token });
    const titles2 = (notifRes2.data.notifications || []).map((n: any) => n.opportunityTitle || n.title);
    assert(titles2.some((t: string) => t.includes(oppGroup4.title)), 'Missing TNPSC Group 4 alert');
    assert(titles2.some((t: string) => t.includes(oppUpsc.title)), 'Missing UPSC Civil Services alert');
    assert(
      !titles2.some((t: string) => t.includes(oppGroup1.title) || t.includes(oppBanking.title) || t.includes(oppScholarship.title)),
      `Unexpected unrelated exam/scholarship alerts in Test 2: ${JSON.stringify(titles2)}`
    );
    console.log(`PASSED Test 2: Received strictly Group 4 + UPSC alerts (${titles2.length} total alerts).`);

    // =========================================================================
    // TEST 3: User subscribes ONLY to Scholarships
    // =========================================================================
    console.log('\n[Test 3] Subscribing ONLY to Scholarships...');
    const userScholar = await registerUser('scholar_only', {
      name: 'Kavya Student',
      dateOfBirth: '2004-02-12',
      age: 22,
      gender: 'Female',
      state: 'Tamil Nadu',
      district: 'Coimbatore',
      educationLevel: 'Undergraduate',
      course: 'B.Tech',
      category: 'MBC / DNC',
      incomeRange: '₹1,00,000 - ₹2,50,000',
      selectedCategories: ['Scholarships'],
      selectedExams: [],
      interests: ['Scholarships']
    });

    const notifRes3 = await apiCall(baseUrl, '/api/notifications', { token: userScholar.token });
    const notifs3 = notifRes3.data.notifications || [];
    assert(
      notifs3.some((n: any) => (n.opportunityTitle || n.title).includes(oppScholarship.title)),
      'Expected eligible Scholarship notification'
    );
    assert(
      notifs3.every((n: any) => {
        const oppType = (n.opportunityType || n.category || '').toLowerCase();
        return !oppType.includes('exam') && !oppType.includes('job') && !oppType.includes('entrepreneur');
      }),
      `Scholarships-only user received non-scholarship alert: ${JSON.stringify(notifs3.map((n: any) => n.title))}`
    );
    console.log(`PASSED Test 3: Scholarships-only user received ${notifs3.length} scholarship alert(s) and zero exam/job alerts.`);

    // =========================================================================
    // TEST 4: Dashboard / Directory / Search exclude "Not Eligible" & Closed items
    // =========================================================================
    console.log('\n[Test 4] Verifying complete exclusion of "Not Eligible" and Closed items across discovery endpoints...');
    const userYoungSslc = await registerUser('sslc_19yr', {
      name: 'Bala School Student',
      dateOfBirth: '2007-01-15',
      age: 19,
      gender: 'Male',
      state: 'Tamil Nadu',
      district: 'Salem',
      educationLevel: 'SSLC',
      course: 'SSLC',
      category: 'General',
      incomeRange: '₹1,00,000 - ₹2,50,000',
      selectedCategories: ['Government Exams', 'Scholarships', 'Government Jobs'],
      selectedExams: ['TNPSC Group 4', 'TNPSC Group 1', 'UPSC Civil Services'],
      interests: ['Government Exams', 'Scholarships', 'Government Jobs']
    });

    const [dirRes, recRes, searchRes, entRes] = await Promise.all([
      apiCall(baseUrl, '/api/opportunities', { token: userYoungSslc.token }),
      apiCall(baseUrl, '/api/opportunities/recommended', { token: userYoungSslc.token }),
      apiCall(baseUrl, `/api/opportunities?search=${encodeURIComponent(suffix)}`, { token: userYoungSslc.token }),
      apiCall(baseUrl, '/api/entrepreneurship', { token: userYoungSslc.token })
    ]);

    assert.strictEqual(dirRes.data.count, dirRes.data.opportunities.length, 'Directory count mismatch');
    assert.strictEqual(recRes.data.count, recRes.data.recommendations.length, 'Recommended count mismatch');
    assert.strictEqual(searchRes.data.count, searchRes.data.opportunities.length, 'Search count mismatch');

    const checkNoNotEligible = (list: any[], label: string) => {
      for (const item of list) {
        assert.notStrictEqual(
          item.strictEligibilityStatus,
          'Not Eligible',
          `${label} contained a "Not Eligible" item: ${item.title}`
        );
        assert.notStrictEqual(item.effectiveStatus, 'Closed', `${label} contained a Closed item: ${item.title}`);
        assert.notStrictEqual(item.status, 'Closed', `${label} contained a Closed item: ${item.title}`);
      }
    };

    checkNoNotEligible(dirRes.data.opportunities, 'Directory');
    checkNoNotEligible(recRes.data.recommendations, 'Recommended');
    checkNoNotEligible(searchRes.data.opportunities, 'Search');
    checkNoNotEligible(entRes.data.opportunities || [], 'Entrepreneurship');

    // SSLC 19-year-old must NOT see Graduate-required TNPSC Group 1 or UPSC
    const dirIds = new Set(dirRes.data.opportunities.map((o: any) => o._id));
    assert(!dirIds.has(oppGroup1._id.toString()), '19yo SSLC user should not see Graduate-only TNPSC Group 1');
    assert(!dirIds.has(oppUpsc._id.toString()), '19yo SSLC user should not see Graduate-only UPSC');
    assert(dirIds.has(oppGroup4._id.toString()), '19yo SSLC user SHOULD see SSLC-eligible TNPSC Group 4');
    console.log(
      `PASSED Test 4: Excluded Not Eligible/Closed across Directory (${dirRes.data.count}), Recommended (${recRes.data.count}), Search (${searchRes.data.count}), Entrepreneurship (${entRes.data.opportunities?.length || 0}).`
    );

    // =========================================================================
    // TEST 5: Incomplete profile handling (missing age/education/state, optional skipped)
    // =========================================================================
    console.log('\n[Test 5] Testing incomplete profile detection without optional field over-prompting...');
    const incompleteReg = await apiCall(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Incomplete Citizen',
        email: `incomplete_${suffix}@test.vetrivazhi.gov.in`,
        phone: '9876543211',
        password: 'TestPassword@2026',
        confirmPassword: 'TestPassword@2026'
      }
    });
    createdUserIds.push(incompleteReg.data.user._id);
    const incToken = incompleteReg.data.token;

    // Subscribe to TNPSC Group 4 WITHOUT filling DOB/age/education/state/disabilityStatus
    await apiCall(baseUrl, '/api/notifications/preferences', {
      method: 'PUT',
      token: incToken,
      body: {
        selectedCategories: ['Government Exams'],
        selectedExams: ['TNPSC Group 4']
      }
    });

    const incOppRes = await apiCall(baseUrl, '/api/opportunities', { token: incToken });
    const missingFields: string[] = incOppRes.data.missingProfileFields || [];
    assert(missingFields.includes('Age / Date of Birth'), `Expected Age missing, got ${JSON.stringify(missingFields)}`);
    assert(missingFields.includes('Education Level'), `Expected Education missing, got ${JSON.stringify(missingFields)}`);
    assert(missingFields.includes('State / Domicile'), `Expected State missing, got ${JSON.stringify(missingFields)}`);
    assert(!missingFields.includes('Disability Status'), 'Optional Disability Status must NOT be flagged mandatory globally');

    const group4ForIncomplete = incOppRes.data.opportunities.find((o: any) => o._id === oppGroup4._id.toString());
    assert(group4ForIncomplete, 'Group 4 should still be visible as Possibly Eligible when unverified');
    assert.notStrictEqual(group4ForIncomplete.strictEligibilityStatus, 'Eligible', 'Unverified incomplete profile must NEVER be marked Eligible');

    // Notifications must NOT fire Eligible alerts for incomplete profile
    const incNotifs = await apiCall(baseUrl, '/api/notifications', { token: incToken });
    const incMatchingGroup4Alerts = (incNotifs.data.notifications || []).filter((n: any) =>
      (n.opportunityId || '').toString() === oppGroup4._id.toString()
    );
    assert.strictEqual(
      incMatchingGroup4Alerts.length,
      0,
      'Incomplete unverified user must NOT receive Eligible alerts for age/edu/state-gated exam'
    );
    console.log(`PASSED Test 5: Flagged missing fields (${missingFields.join(', ')}), skipped optional disabilityStatus, prevented false Eligible alerts.`);

    // =========================================================================
    // TEST 6: Unsubscribing immediately stops notifications
    // =========================================================================
    console.log('\n[Test 6] Testing unsubscribe immediately stops alerts for TNPSC Group 4...');
    const unsubRes = await apiCall(baseUrl, '/api/notifications/preferences', {
      method: 'PUT',
      token: userGroup4.token,
      body: {
        selectedCategories: [],
        selectedExams: []
      }
    });
    assert.strictEqual(unsubRes.status, 200);

    // Create a brand new TNPSC Group 4 notification opportunity and verify userGroup4 does NOT receive it
    const oppGroup4Second = await dbRepository.opportunities.create({
      title: `TNPSC Group 4 Revised Addendum Notification ${suffix}`,
      type: 'Competitive Exam',
      subcategory: 'TNPSC Group 4',
      examName: 'TNPSC Group 4',
      description: 'Official TNPSC Group 4 supplementary vacancies.',
      state: 'Tamil Nadu',
      eligibility: 'SSLC / 10th pass, Age 18-32',
      education: ['SSLC', 'Undergraduate'],
      category: ['All'],
      ageMin: 18,
      ageMax: 32,
      applicationDeadline: future6Days,
      requiredDocuments: ['SSLC Marksheet'],
      officialSourceName: 'TNPSC',
      officialSourceUrl: 'https://www.tnpsc.gov.in/',
      lastVerified: daysFromNowIso(0),
      verificationStatus: 'Verified Official Source',
      isDeadlineVerified: true,
      status: 'Applications Open'
    });
    createdOppIds.push(oppGroup4Second._id.toString());

    await dispatchOfficialNotificationEvent({
      opportunity: oppGroup4Second,
      type: 'NEW_OPPORTUNITY',
      milestone: 'OPENED'
    });

    const notifAfterUnsub = await apiCall(baseUrl, '/api/notifications', { token: userGroup4.token });
    const gotSecondGroup4 = (notifAfterUnsub.data.notifications || []).some(
      (n: any) => (n.opportunityId || '').toString() === oppGroup4Second._id.toString()
    );
    assert.strictEqual(gotSecondGroup4, false, 'Unsubscribed user erroneously received new TNPSC Group 4 alert!');
    console.log('PASSED Test 6: Unsubscribed user received 0 alerts for newly issued TNPSC Group 4 announcement.');

    // =========================================================================
    // TEST 7: Preferences persist across logout / login
    // =========================================================================
    console.log('\n[Test 7] Testing persistence of subscription preferences across logout & login...');
    await apiCall(baseUrl, '/api/notifications/preferences', {
      method: 'PUT',
      token: userDualExam.token,
      body: {
        selectedCategories: ['Government Exams', 'Scholarships'],
        selectedExams: ['UPSC Civil Services'],
        notificationPreferences: {
          subscriptionActive: true,
          inApp: true,
          email: false,
          deadlineAlerts: true,
          reminderDays: { sevenDays: true, threeDays: false, oneDay: true }
        }
      }
    });

    const logoutRes = await apiCall(baseUrl, '/api/auth/logout', { method: 'POST', token: userDualExam.token });
    assert.strictEqual(logoutRes.status, 200);

    const loginRes = await apiCall(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: userDualExam.email, password: userDualExam.password }
    });
    assert.strictEqual(loginRes.status, 200);
    const freshCookie = extractCookiePair(loginRes.setCookie);
    const freshToken = loginRes.data.token;

    const prefsAfterLogin = await apiCall(baseUrl, '/api/notifications/preferences', {
      token: freshToken,
      cookie: freshCookie
    });
    assert.strictEqual(prefsAfterLogin.status, 200);
    assert.deepStrictEqual(prefsAfterLogin.data.selectedExams, ['UPSC Civil Services']);
    assert(prefsAfterLogin.data.selectedCategories.includes('Scholarships'));
    assert.strictEqual(prefsAfterLogin.data.notificationPreferences.email, false);
    assert.strictEqual(prefsAfterLogin.data.notificationPreferences.reminderDays.threeDays, false);
    console.log('PASSED Test 7: Subscriptions & granular reminder schedules persisted cleanly across logout/login.');

    // =========================================================================
    // TEST 8: Expired deadline sync marks Closed & stops reminders/discovery
    // =========================================================================
    console.log('\n[Test 8] Verifying expired deadline sync -> Closed & excluded from reminders/recommendations...');
    // Test 1's checkAndSendDeadlineReminders already synced oppExpired -> confirm, and also test fresh sync transition
    assert(eval1.closedSynced >= 1, 'Expected checkAndSendDeadlineReminders to auto-sync expired opp');
    const freshExpired = await dbRepository.opportunities.create({
      title: `Expired SSC Notice Sync Check ${suffix}`,
      type: 'Competitive Exam',
      subcategory: 'SSC CGL',
      examName: 'SSC CGL',
      description: 'Expired SSC notice to verify syncOpportunityStatuses transition.',
      state: 'All India',
      eligibility: 'Graduate, 18-30',
      education: ['Undergraduate'],
      category: ['All'],
      ageMin: 18,
      ageMax: 30,
      applicationDeadline: pastDate,
      requiredDocuments: ['Degree Certificate'],
      officialSourceName: 'SSC Official',
      officialSourceUrl: 'https://ssc.gov.in/',
      lastVerified: daysFromNowIso(-5),
      verificationStatus: 'Verified Official Source',
      isDeadlineVerified: true,
      status: 'Applications Open'
    });
    createdOppIds.push(freshExpired._id.toString());

    const syncResult = await syncOpportunityStatuses();
    assert(syncResult.closedCount >= 1, 'Expected expired opportunity status to sync to Closed');

    const refreshedExpired = await dbRepository.opportunities.findById(oppExpired._id.toString());
    const refreshedFreshExpired = await dbRepository.opportunities.findById(freshExpired._id.toString());
    assert.strictEqual(refreshedExpired.status, 'Closed', 'Expired opportunity status was not updated to Closed');
    assert.strictEqual(refreshedFreshExpired.status, 'Closed', 'Fresh expired opportunity was not updated to Closed');

    const evalExpired = await dispatchOfficialNotificationEvent({
      opportunity: refreshedExpired,
      type: 'DEADLINE_REMINDER',
      milestone: '1_DAY'
    });
    assert.strictEqual(evalExpired.dispatched, 0, 'Closed/Expired opportunity must never emit deadline reminders');

    const dirCheckExpired = await apiCall(baseUrl, '/api/opportunities', { token: userDualExam.token });
    assert(
      !dirCheckExpired.data.opportunities.some((o: any) => o._id === oppExpired._id.toString() || o._id === freshExpired._id.toString()),
      'Closed opportunity appeared in active directory!'
    );
    console.log('PASSED Test 8: Expired listings synced to Closed, emitted 0 reminders, and excluded from discovery.');

    // =========================================================================
    // TEST 9: Multi-user isolation (User A vs User B disjoint notification feeds)
    // =========================================================================
    console.log('\n[Test 9] Testing multi-user notification & subscription isolation...');
    const userBankOnly = await registerUser('bank_user_b', {
      name: 'Deepak Banking',
      dateOfBirth: '2001-09-20',
      age: 24,
      gender: 'Male',
      state: 'Tamil Nadu',
      district: 'Tiruchirappalli',
      educationLevel: 'Undergraduate',
      course: 'B.Com',
      category: 'General',
      incomeRange: '₹2,50,000 - ₹5,00,000',
      selectedCategories: ['Government Exams'],
      selectedExams: ['Banking Exams'],
      interests: ['Government Exams']
    });

    await dispatchOfficialNotificationEvent({
      opportunity: oppBanking,
      type: 'NEW_OPPORTUNITY',
      milestone: 'OPENED'
    });

    const [feedBank, feedDual] = await Promise.all([
      apiCall(baseUrl, '/api/notifications', { token: userBankOnly.token }),
      apiCall(baseUrl, '/api/notifications', { token: freshToken })
    ]);

    const bankTitles = (feedBank.data.notifications || []).map((n: any) => n.opportunityTitle || n.title);
    const dualTitles = (feedDual.data.notifications || []).map((n: any) => n.opportunityTitle || n.title);

    assert(bankTitles.some((t: string) => t.includes(oppBanking.title)), 'Banking user missing Banking alert');
    assert(!bankTitles.some((t: string) => t.includes(oppUpsc.title)), 'Banking user received UPSC alert');
    assert(!dualTitles.some((t: string) => t.includes(oppBanking.title)), 'UPSC+Scholarship user leaked Banking alert');
    console.log('PASSED Test 9: Strict per-user isolation confirmed between Banking user and UPSC+Scholarship user.');

    // =========================================================================
    // TEST 10: Admin verified official opportunity creation triggers dispatch
    // =========================================================================
    console.log('\n[Test 10] Verifying new verified official opportunity creation auto-dispatches alerts...');
    const adminUser = await dbRepository.users.findByEmail('admin@vetrivazhi.gov.in');
    assert(adminUser, 'Seeded admin user not found');
    const adminLogin = await apiCall(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@vetrivazhi.gov.in', password: 'Admin@12345' }
    });
    const adminToken = adminLogin.data.token;

    const adminCreateRes = await apiCall(baseUrl, '/api/admin/opportunities', {
      method: 'POST',
      token: adminToken,
      body: {
        title: `UPSC Civil Services Prelims Revised Notice ${suffix}`,
        type: 'Competitive Exam',
        subcategory: 'UPSC Civil Services',
        examName: 'UPSC Civil Services',
        description: 'Official UPSC Civil Services notification verified via Admin.',
        state: 'All India',
        eligibility: 'Undergraduate Degree required, Age 21-32',
        education: ['Undergraduate', 'Postgraduate'],
        category: ['All'],
        ageMin: 21,
        ageMax: 32,
        applicationDeadline: future5Days,
        requiredDocuments: ['Degree Certificate'],
        officialSourceName: 'UPSC Official',
        officialSourceUrl: 'https://upsconline.nic.in/',
        officialApplicationUrl: 'https://upsconline.nic.in/',
        verificationStatus: 'Verified Official Source',
        status: 'Applications Open'
      }
    });
    assert.strictEqual(adminCreateRes.status, 201, `Admin opportunity create failed: ${JSON.stringify(adminCreateRes.data)}`);
    const newUpscId = adminCreateRes.data.opportunity._id.toString();
    createdOppIds.push(newUpscId);

    assert(
      (adminCreateRes.data.notificationDispatch?.dispatched || 0) >= 1,
      `Expected >= 1 notification dispatched on new official UPSC creation, got ${JSON.stringify(adminCreateRes.data.notificationDispatch)}`
    );

    const feedDualAfterCreate = await apiCall(baseUrl, '/api/notifications', { token: freshToken });
    assert(
      (feedDualAfterCreate.data.notifications || []).some((n: any) => (n.opportunityId || '').toString() === newUpscId),
      'Subscribed UPSC user did not receive newly created UPSC notification'
    );
    const feedBankAfterCreate = await apiCall(baseUrl, '/api/notifications', { token: userBankOnly.token });
    assert(
      !(feedBankAfterCreate.data.notifications || []).some((n: any) => (n.opportunityId || '').toString() === newUpscId),
      'Non-UPSC Banking user erroneously received UPSC notification'
    );
    console.log(`PASSED Test 10: Admin official opportunity creation dispatched ${adminCreateRes.data.notificationDispatch.dispatched} targeted alert(s).`);

    // =========================================================================
    // TEST 11: Duplicate notification prevention
    // =========================================================================
    console.log('\n[Test 11] Verifying duplicate notification deduplication...');
    const beforeDedupCount = (await dbRepository.notifications.findByUserId(userDualExam.userId)).length;

    const dupEventRes = await dispatchOfficialNotificationEvent({
      opportunity: adminCreateRes.data.opportunity,
      type: 'NEW_OPPORTUNITY',
      milestone: 'OPENED'
    });
    await checkAndSendDeadlineReminders();
    await checkAndSendDeadlineReminders();

    const afterDedupCount = (await dbRepository.notifications.findByUserId(userDualExam.userId)).length;
    assert.strictEqual(
      afterDedupCount,
      beforeDedupCount,
      `Duplicate notifications created! Before: ${beforeDedupCount}, After: ${afterDedupCount}`
    );
    assert(dupEventRes.skippedDuplicates >= 1, 'Expected skippedDuplicates >= 1 on duplicate dispatch');
    console.log(`PASSED Test 11: Zero duplicate alerts created (count held steady at ${afterDedupCount}, skippedDuplicates=${dupEventRes.skippedDuplicates}).`);

    // =========================================================================
    // TEST 12: Dynamic profile education upgrade recalculates eligibility & alerts
    // =========================================================================
    console.log('\n[Test 12] Verifying dynamic profile education change (SSLC -> Undergraduate)...');
    // Update 23-year-old profile starting at SSLC -> ineligible for Undergraduate UPSC/Group 1 -> upgrade to Undergraduate -> eligible
    const dynUser = await registerUser('dynamic_edu', {
      name: 'Karthik Dynamic',
      dateOfBirth: '2003-03-10',
      age: 23,
      gender: 'Male',
      state: 'Tamil Nadu',
      district: 'Trichy',
      educationLevel: 'SSLC',
      course: 'SSLC',
      category: 'BC',
      incomeRange: '₹1,00,000 - ₹2,50,000',
      selectedCategories: ['Government Exams', 'Scholarships'],
      selectedExams: ['TNPSC Group 1'],
      interests: ['Government Exams', 'Scholarships']
    });

    const recBefore = await apiCall(baseUrl, '/api/opportunities/recommended', { token: dynUser.token });
    const recIdsBefore = new Set((recBefore.data.recommendations || []).map((o: any) => o._id));
    assert(!recIdsBefore.has(oppGroup1._id.toString()), 'SSLC user should NOT see Graduate TNPSC Group 1 in recommendations');
    assert(!recIdsBefore.has(oppScholarship._id.toString()), 'SSLC user should NOT see UG-only Scholarship in recommendations');

    // Upgrade educationLevel to Undergraduate
    const upgradeRes = await apiCall(baseUrl, '/api/profile', {
      method: 'PUT',
      token: dynUser.token,
      body: {
        educationLevel: 'Undergraduate',
        course: 'B.Tech'
      }
    });
    assert.strictEqual(upgradeRes.status, 200);

    const recAfter = await apiCall(baseUrl, '/api/opportunities/recommended', { token: dynUser.token });
    const recIdsAfter = new Set((recAfter.data.recommendations || []).map((o: any) => o._id));
    assert(recIdsAfter.has(oppGroup1._id.toString()), 'Upgraded Undergraduate user SHOULD now see TNPSC Group 1');
    assert(recIdsAfter.has(oppScholarship._id.toString()), 'Upgraded Undergraduate user SHOULD now see UG Scholarship');

    const notifAfterEduUpgrade = await apiCall(baseUrl, '/api/notifications', { token: dynUser.token });
    const upgradedTitles = (notifAfterEduUpgrade.data.notifications || []).map((n: any) => n.opportunityTitle || n.title);
    assert(
      upgradedTitles.some((t: string) => t.includes(oppGroup1.title)) &&
        upgradedTitles.some((t: string) => t.includes(oppScholarship.title)),
      `Expected upgraded user to receive Group 1 & Scholarship alerts, got: ${JSON.stringify(upgradedTitles)}`
    );
    console.log('PASSED Test 12: Education upgrade SSLC -> Undergraduate immediately unlocked recommendations and eligible alerts.');

    console.log('\n==================================================================');
    console.log(' ALL 12 SMART ELIGIBILITY & NOTIFICATION SCENARIOS PASSED!');
    console.log('==================================================================');
  } finally {
    // Cleanup temporary test artifacts if persistent DB is active
    for (const oppId of createdOppIds) {
      await dbRepository.opportunities.deleteById(oppId).catch(() => {});
    }
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

runSmartEligibilityAndNotificationTests()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('\nTEST SUITE FAILED:', err);
    process.exit(1);
  });

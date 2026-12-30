import assert from 'node:assert/strict';
import express from 'express';
import cookieParser from 'cookie-parser';
import ExcelJS from 'exceljs';
import bcrypt from 'bcryptjs';
import http from 'node:http';
import {
  getConfiguredAdminUsername,
  initializeLocalStore,
  localStore,
  resolveAdminPasswordHash
} from '../backend/config/db';
import authRoutes from '../backend/routes/authRoutes';
import profileRoutes from '../backend/routes/profileRoutes';
import opportunityRoutes from '../backend/routes/opportunityRoutes';
import savedRoutes from '../backend/routes/savedRoutes';
import notificationRoutes from '../backend/routes/notificationRoutes';
import adminRoutes from '../backend/routes/adminRoutes';
import feedbackRoutes from '../backend/routes/feedbackRoutes';
import applicationRoutes from '../backend/routes/applicationRoutes';
import { errorHandler } from '../backend/middleware/errorHandler';

async function runTests() {
  console.log('=== STARTING ADMIN DASHBOARD, EXCEL EXPORT, FEEDBACK & ENGAGEMENT E2E TEST ===');

  await initializeLocalStore();

  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use('/api/auth', authRoutes);
  app.use('/api/profile', profileRoutes);
  app.use('/api/opportunities', opportunityRoutes);
  app.use('/api/saved', savedRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/feedback', feedbackRoutes);
  app.use('/api/applications', applicationRoutes);
  app.use(errorHandler);

  const server = http.createServer(app);
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address() as any;
  const baseUrl = `http://127.0.0.1:${address.port}/api`;
  console.log(`Isolated verification server running on ${baseUrl}`);

  const jsonReq = async (path: string, method = 'GET', body?: any, token?: string) => {
    const headers: Record<string, string> = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined
    });
    const text = await res.text();
    let parsed: any = {};
    try {
      parsed = text ? JSON.parse(text) : {};
    } catch {
      parsed = { raw: text };
    }
    return { status: res.status, headers: res.headers, data: parsed };
  };

  const createdUserIds: string[] = [];
  const createdFeedbackIds: string[] = [];

  try {
    // ------------------------------------------------------------------
    // 0. Dedicated Admin Username + Password Auth, Cookie & Escalation Prevention
    // ------------------------------------------------------------------
    // 0a. Missing fields rejected (400)
    const missingAdminRes = await jsonReq('/auth/admin/login', 'POST', { username: 'admin' });
    assert.equal(missingAdminRes.status, 400, 'Missing admin password must return 400');

    // 0b. Wrong password rejected (401)
    const wrongPassAdminRes = await jsonReq('/auth/admin/login', 'POST', {
      username: 'admin',
      password: 'WrongPassword!999'
    });
    assert.equal(wrongPassAdminRes.status, 401, 'Incorrect admin password must return 401');

    // 0c. Normal citizen credentials rejected on Admin Login endpoint (401)
    const normalOnAdminRes = await jsonReq('/auth/admin/login', 'POST', {
      username: 'abinaya@example.com',
      password: 'User@12345'
    });
    assert.equal(normalOnAdminRes.status, 401, 'Normal citizen must NEVER authenticate via Admin Login');

    // 0d. Attempted privilege escalation on /auth/register MUST force role='user'
    const escalatedEmail = `escalate.${Date.now()}@example.com`;
    const escalateRes = await jsonReq('/auth/register', 'POST', {
      name: 'Attempt Escalation',
      email: escalatedEmail,
      phone: '9876543299',
      password: 'UserPass@123',
      confirmPassword: 'UserPass@123',
      role: 'admin'
    });
    assert.equal(escalateRes.status, 201);
    createdUserIds.push(escalateRes.data.user._id);
    assert.equal(escalateRes.data.user.role, 'user', 'Public registration MUST force role="user"');

    // 0e. Valid admin login using username + password ONLY -> sets HttpOnly session cookie
    const adminLoginRes = await jsonReq('/auth/admin/login', 'POST', {
      username: 'admin',
      password: 'Admin@12345'
    });
    assert.equal(adminLoginRes.status, 200, 'Admin should log in via username and password only');
    assert.equal(adminLoginRes.data.user.role, 'admin');
    assert.equal(adminLoginRes.data.user.passwordHash, undefined, 'Admin login must never return passwordHash');
    const setCookieHeader = adminLoginRes.headers.get('set-cookie') || '';
    assert.ok(setCookieHeader.includes('vetrivazhi_session='), 'Admin login must set secure vetrivazhi_session cookie');
    assert.ok(setCookieHeader.toLowerCase().includes('httponly'), 'Admin session cookie must be HttpOnly');
    const cookiePair = setCookieHeader.split(';')[0];

    // Verify cookie works on /auth/admin/me
    const adminMeCookieRes = await fetch(`${baseUrl}/auth/admin/me`, {
      headers: { Cookie: cookiePair }
    });
    assert.equal(adminMeCookieRes.status, 200, 'Cookie-based /auth/admin/me must succeed for admin');

    // Verify normal user Bearer token is rejected (403) on /auth/admin/me
    const normalMeAdminRes = await jsonReq('/auth/admin/me', 'GET', undefined, escalateRes.data.token);
    assert.equal(normalMeAdminRes.status, 403, 'Normal user must receive 403 on /auth/admin/me');

    // Verify Admin Logout clears session cookie
    const adminLogoutRes = await fetch(`${baseUrl}/auth/admin/logout`, {
      method: 'POST',
      headers: { Cookie: cookiePair }
    });
    assert.equal(adminLogoutRes.status, 200, 'Admin logout must succeed');
    const clearedCookie = adminLogoutRes.headers.get('set-cookie') || '';
    assert.ok(clearedCookie.includes('vetrivazhi_session=;'), 'Admin logout must clear vetrivazhi_session cookie');

    const adminToken = adminLoginRes.data.token;
    assert.ok(adminToken, 'Admin token must be issued');

    // Before regular user activity, usr_abinaya_01 has NO login/activity record,
    // so only the logged-in admin + escalated test user (who registered above) are active!
    // Reset test escalation user out of engagement check by checking exact active behavior after creating User A/B.
    const preEng = await jsonReq('/admin/engagement', 'GET', undefined, adminToken);
    assert.equal(preEng.status, 200);
    assert.equal(
      preEng.data.engagement.dailyActiveUsers,
      2,
      'Seeded inactive user usr_abinaya_01 must NOT be counted as active (only admin + newly registered user)'
    );
    console.log('[Pass] Admin username+password login, HttpOnly cookie, logout, escalation block & inactive baseline verified.');

    // 0f. Regression: Verify env-configured admin username & password resolution modes
    const getAdminRec = () => {
      const rec = localStore.users.find(u => u._id === 'usr_admin_01');
      assert.ok(rec, 'Seeded admin record must exist in localStore');
      return rec;
    };
    const origEnv = {
      ADMIN_USERNAME: process.env.ADMIN_USERNAME,
      ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
      ADMIN_PASSWORD_HASH: process.env.ADMIN_PASSWORD_HASH
    };
    const initialAdmin = getAdminRec();
    const origAdminState = {
      username: initialAdmin.username,
      passwordHash: initialAdmin.passwordHash
    };
    try {
      // Case 1: Mixed-case ADMIN_USERNAME + plain password in ADMIN_PASSWORD
      process.env.ADMIN_USERNAME = 'Deepa';
      process.env.ADMIN_PASSWORD = 'MyCustom9!';
      delete process.env.ADMIN_PASSWORD_HASH;
      getAdminRec().username = getConfiguredAdminUsername();
      getAdminRec().passwordHash = await resolveAdminPasswordHash();

      const customPassLogin = await jsonReq('/auth/admin/login', 'POST', {
        username: 'Deepa',
        password: 'MyCustom9!'
      });
      assert.equal(customPassLogin.status, 200, 'Admin login must accept mixed-case username with ADMIN_PASSWORD');

      const rejectedDefaultPass = await jsonReq('/auth/admin/login', 'POST', {
        username: 'Deepa',
        password: 'Admin@12345'
      });
      assert.equal(rejectedDefaultPass.status, 401, 'Default fallback password must be rejected when ADMIN_PASSWORD is configured');

      // Case 2: Plain-text 9-char password placed into ADMIN_PASSWORD_HASH instead of $2 bcrypt hash
      process.env.ADMIN_USERNAME = 'Deepa';
      delete process.env.ADMIN_PASSWORD;
      process.env.ADMIN_PASSWORD_HASH = 'Deepa@123';
      getAdminRec().username = getConfiguredAdminUsername();
      getAdminRec().passwordHash = await resolveAdminPasswordHash();
      assert.ok(getAdminRec().passwordHash.startsWith('$2'), 'Plain secret in ADMIN_PASSWORD_HASH must still be stored as bcrypt hash');

      const hashPlainLogin = await jsonReq('/auth/admin/login', 'POST', {
        username: 'Deepa',
        password: 'Deepa@123'
      });
      assert.equal(hashPlainLogin.status, 200, 'Admin login must succeed when plain secret was provided in ADMIN_PASSWORD_HASH');

      const hashPlainWrongDefault = await jsonReq('/auth/admin/login', 'POST', {
        username: 'Deepa',
        password: 'Admin@12345'
      });
      assert.equal(hashPlainWrongDefault.status, 401, 'Default fallback password must NOT be accepted when ADMIN_PASSWORD_HASH is set');

      // Case 3: Pre-computed bcrypt hash in ADMIN_PASSWORD_HASH
      process.env.ADMIN_PASSWORD_HASH = await bcrypt.hash('HashedSecret#9', 10);
      getAdminRec().passwordHash = await resolveAdminPasswordHash();
      const preHashedLogin = await jsonReq('/auth/admin/login', 'POST', {
        username: 'Deepa',
        password: 'HashedSecret#9'
      });
      assert.equal(preHashedLogin.status, 200, 'Admin login must succeed when bcrypt hash is provided in ADMIN_PASSWORD_HASH');
      console.log('[Pass] Regression check: ADMIN_USERNAME + ADMIN_PASSWORD / plain ADMIN_PASSWORD_HASH / bcrypt ADMIN_PASSWORD_HASH all verified.');
    } finally {
      if (origEnv.ADMIN_USERNAME === undefined) delete process.env.ADMIN_USERNAME;
      else process.env.ADMIN_USERNAME = origEnv.ADMIN_USERNAME;
      if (origEnv.ADMIN_PASSWORD === undefined) delete process.env.ADMIN_PASSWORD;
      else process.env.ADMIN_PASSWORD = origEnv.ADMIN_PASSWORD;
      if (origEnv.ADMIN_PASSWORD_HASH === undefined) delete process.env.ADMIN_PASSWORD_HASH;
      else process.env.ADMIN_PASSWORD_HASH = origEnv.ADMIN_PASSWORD_HASH;
      getAdminRec().username = origAdminState.username;
      getAdminRec().passwordHash = origAdminState.passwordHash;
    }

    // ------------------------------------------------------------------
    // 1. User Registration, Mandatory Mobile, Privacy Consent, Profile & Login Tracking
    // ------------------------------------------------------------------
    const missingPhoneReg = await jsonReq('/auth/register', 'POST', {
      name: 'No Phone Citizen',
      email: `nophone.${Date.now()}@example.com`,
      phone: '',
      password: 'UserPass@123',
      confirmPassword: 'UserPass@123'
    });
    assert.equal(missingPhoneReg.status, 400, 'Registration without mobile number must return 400');

    const shortPhoneReg = await jsonReq('/auth/register', 'POST', {
      name: 'Short Phone Citizen',
      email: `shortphone.${Date.now()}@example.com`,
      phone: '12345',
      password: 'UserPass@123',
      confirmPassword: 'UserPass@123'
    });
    assert.equal(shortPhoneReg.status, 400, 'Registration with <10 digit mobile number must return 400');

    const userAEmail = `priya.test.${Date.now()}@example.com`;
    const regARes = await jsonReq('/auth/register', 'POST', {
      name: 'Priya Dharshini',
      email: userAEmail,
      phone: '9876501122',
      password: 'UserPass@123',
      confirmPassword: 'UserPass@123',
      privacyConsent: true,
      state: 'Tamil Nadu',
      district: 'Chennai',
      educationLevel: 'Undergraduate',
      course: 'B.E. Computer Science',
      selectedExams: ['TNPSC Group 4', 'SSC CGL'],
      selectedCategories: ['Scholarships', 'Government Exams']
    });
    assert.equal(regARes.status, 201, 'User A registration should succeed');
    const tokenA = regARes.data.token;
    const userAId = regARes.data.user._id;
    createdUserIds.push(userAId);
    assert.equal(regARes.data.user.privacyConsent, true);
    assert.ok(regARes.data.user.lastLoginAt, 'Registration must record initial lastLoginAt');

    // Duplicate email prevention
    const dupRegRes = await jsonReq('/auth/register', 'POST', {
      name: 'Priya Duplicate',
      email: userAEmail,
      phone: '9876501199',
      password: 'UserPass@123',
      confirmPassword: 'UserPass@123'
    });
    assert.equal(dupRegRes.status, 400, 'Duplicate account registration must return 400');

    const userBEmail = `arjun.test.${Date.now()}@example.com`;
    const regBRes = await jsonReq('/auth/register', 'POST', {
      name: 'Arjun Nair',
      email: userBEmail,
      phone: '9444012345',
      password: 'UserPass@456',
      confirmPassword: 'UserPass@456',
      privacyConsent: true
    });
    assert.equal(regBRes.status, 201, 'User B registration should succeed');
    const tokenB = regBRes.data.token;
    const userBId = regBRes.data.user._id;
    createdUserIds.push(userBId);

    // Ensure profile update cannot clear mandatory phone
    const emptyPhoneProf = await jsonReq('/profile', 'PUT', { phone: '' }, tokenA);
    assert.equal(emptyPhoneProf.status, 400, 'Clearing mandatory mobile number in profile must return 400');

    // Update User A & User B profiles via /api/profile
    const profRes = await jsonReq(
      '/profile',
      'PUT',
      {
        dateOfBirth: '2003-04-12',
        state: 'Tamil Nadu',
        district: 'Madurai',
        educationLevel: 'Undergraduate',
        course: 'B.E. Computer Science',
        selectedExams: ['TNPSC Group 4', 'SSC CGL'],
        selectedCategories: ['Scholarships', 'Government Exams']
      },
      tokenA
    );
    assert.equal(profRes.status, 200);
    assert.equal(profRes.data.user.district, 'Madurai');

    const profBRes = await jsonReq(
      '/profile',
      'PUT',
      {
        dateOfBirth: '2001-08-20',
        state: 'Kerala',
        district: 'Ernakulam',
        educationLevel: 'Postgraduate',
        course: 'M.Sc Physics',
        selectedExams: ['UPSC Civil Services'],
        selectedCategories: ['Government Jobs', 'Fellowships']
      },
      tokenB
    );
    assert.equal(profBRes.status, 200);
    assert.equal(profBRes.data.user.state, 'Kerala');

    // Log in again as User A to verify loginCount increments
    const reloginRes = await jsonReq('/auth/login', 'POST', {
      email: userAEmail,
      password: 'UserPass@123'
    });
    assert.equal(reloginRes.status, 200);
    assert.ok(reloginRes.data.user.loginCount >= 2, 'Returning login should increment loginCount');
    console.log('[Pass] Scenario 1a: Registration, privacy consent, duplicate blocking & login tracking verified.');

    // Admin Users search & filter tests
    const searchPhoneRes = await jsonReq('/admin/users?search=9876501122', 'GET', undefined, adminToken);
    assert.equal(searchPhoneRes.status, 200);
    assert.equal(searchPhoneRes.data.users.length, 1);
    assert.equal(searchPhoneRes.data.users[0].email, userAEmail);
    assert.equal(searchPhoneRes.data.users[0].passwordHash, undefined, 'passwordHash must never be returned');

    const filterStateRes = await jsonReq('/admin/users?state=Kerala&exam=UPSC%20Civil%20Services', 'GET', undefined, adminToken);
    assert.equal(filterStateRes.status, 200);
    assert.ok(filterStateRes.data.users.some((u: any) => u._id === userBId));
    assert.ok(!filterStateRes.data.users.some((u: any) => u._id === userAId));

    const viewProfileRes = await jsonReq(`/admin/users/${userAId}`, 'GET', undefined, adminToken);
    assert.equal(viewProfileRes.status, 200);
    assert.equal(viewProfileRes.data.user.email, userAEmail);
    assert.equal(viewProfileRes.data.user.passwordHash, undefined);
    assert.ok(viewProfileRes.data.activitySummary, 'Individual user view must return activitySummary');
    console.log('[Pass] Scenario 1b: Admin search, multi-filters & individual profile viewer verified.');

    // ------------------------------------------------------------------
    // 2. Admin Excel Export (.xlsx Verification & No Credentials Leaked)
    // ------------------------------------------------------------------
    const exportRes = await fetch(`${baseUrl}/admin/users/export`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(exportRes.status, 200, 'Excel export should succeed for admin');
    const contentType = exportRes.headers.get('content-type') || '';
    assert.ok(
      contentType.includes('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'),
      'Content-Type must be .xlsx'
    );
    const arrayBuf = await exportRes.arrayBuffer();
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(arrayBuf);

    const sheet = workbook.getWorksheet('Registered Users');
    assert.ok(sheet, 'Workbook must contain "Registered Users" sheet');

    const expectedHeaders = [
      'User ID',
      'Full Name',
      'Email Address',
      'Phone Number',
      'Date of Birth',
      'State',
      'District',
      'Educational Qualification',
      'Current Course',
      'Selected Exam Categories',
      'Selected Opportunity Categories',
      'Profile Complete',
      'Role',
      'Registration Date',
      'Last Login Date'
    ];
    const headerRowValues = (sheet!.getRow(1).values as any[]).slice(1);
    assert.deepEqual(headerRowValues, expectedHeaders, 'Excel header columns must match exact specification');

    let foundPriyaRow = false;
    let workbookRawDump = '';
    sheet!.eachRow((row, rowNumber) => {
      const vals = (row.values as any[]).slice(1).map(v => String(v ?? ''));
      workbookRawDump += vals.join(' ') + '\n';
      if (rowNumber > 1 && vals.includes(userAEmail)) {
        foundPriyaRow = true;
        assert.ok(vals.includes('Priya Dharshini'));
        assert.ok(vals.includes('9876501122'));
        assert.ok(vals.includes('Tamil Nadu'));
        assert.ok(vals.includes('Undergraduate'));
      }
    });
    assert.ok(foundPriyaRow, 'Exported Excel sheet must include newly registered User A');
    assert.ok(!workbookRawDump.includes('$2a$'), 'Excel export MUST NOT contain bcrypt hashes');
    assert.ok(!workbookRawDump.includes('UserPass@123'), 'Excel export MUST NOT contain raw passwords');
    assert.ok(!workbookRawDump.includes('Admin@12345'), 'Excel export MUST NOT contain admin passwords');

    // Filtered Excel Export test
    const filteredExportRes = await fetch(
      `${baseUrl}/admin/users/export?filterType=state&state=Kerala`,
      { headers: { Authorization: `Bearer ${adminToken}` } }
    );
    assert.equal(filteredExportRes.status, 200);
    const filteredBuf = await filteredExportRes.arrayBuffer();
    const filteredWb = new ExcelJS.Workbook();
    await filteredWb.xlsx.load(filteredBuf);
    const filteredSheet = filteredWb.getWorksheet('Registered Users')!;
    let dumpFiltered = '';
    filteredSheet.eachRow((row, rowNum) => {
      if (rowNum > 1) dumpFiltered += (row.values as any[]).join(' ') + '\n';
    });
    assert.ok(dumpFiltered.includes(userBEmail), 'Filtered Kerala export must contain User B');
    assert.ok(!dumpFiltered.includes(userAEmail), 'Filtered Kerala export must exclude Tamil Nadu User A');
    console.log('[Pass] Scenario 2: Excel .xlsx export structure, filtering & zero-credential check passed.');

    // ------------------------------------------------------------------
    // 3. User Feedback System & Duplicate Submission Prevention
    // ------------------------------------------------------------------
    const fb1Res = await jsonReq(
      '/feedback',
      'POST',
      {
        rating: 5,
        usageFrequency: 'Daily',
        usefulFeatures: ['Eligibility Checker', 'Application Tracker', 'Government Schemes'],
        discoveredOpportunity: 'Yes',
        informationAccuracy: 'Very Accurate',
        suggestions: 'Add district-level notification filtering for Tamil Nadu scholarship notices.',
        reportedProblems: ['No Problems'],
        recommendation: 'Definitely',
        contactPermission: true
      },
      tokenA
    );
    assert.equal(fb1Res.status, 201, 'Feedback 1 submission must return 201');
    assert.equal(
      fb1Res.data.message,
      'Thank you for helping us improve VetriVazhi! Your feedback matters.'
    );
    createdFeedbackIds.push(fb1Res.data.feedback._id);
    assert.equal(fb1Res.data.feedback.adminRead, false);

    // Duplicate cooldown test
    const fbDupRes = await jsonReq(
      '/feedback',
      'POST',
      {
        rating: 5,
        usageFrequency: 'Daily',
        usefulFeatures: ['Eligibility Checker'],
        suggestions: 'Add district-level notification filtering for Tamil Nadu scholarship notices.',
        reportedProblems: ['No Problems'],
        recommendation: 'Definitely'
      },
      tokenA
    );
    assert.equal(fbDupRes.status, 409, 'Immediate duplicate feedback submission must be blocked (409)');

    // Submit 2nd user feedback with negative rating & problem report
    const fb2Res = await jsonReq(
      '/feedback',
      'POST',
      {
        rating: 2,
        usageFrequency: 'Once a week',
        usefulFeatures: ['Search and Filters'],
        discoveredOpportunity: 'Still Exploring',
        informationAccuracy: 'Sometimes Incorrect',
        suggestions: 'Please verify fellowship URLs weekly.',
        reportedProblems: ['Broken Application Links'],
        problemDescription: 'External portal returned 404 on old fellowship draft.',
        recommendation: 'Maybe',
        contactPermission: false
      },
      tokenB
    );
    assert.equal(fb2Res.status, 201);
    createdFeedbackIds.push(fb2Res.data.feedback._id);
    assert.equal(fb2Res.data.feedback.phone, undefined, 'Phone must NOT be attached when contactPermission=false');

    // User's private feedback history
    const myFbRes = await jsonReq('/feedback/my', 'GET', undefined, tokenA);
    assert.equal(myFbRes.status, 200);
    assert.ok(myFbRes.data.feedback.every((f: any) => f.userId === userAId));
    console.log('[Pass] Scenario 3: Structured feedback persistence, duplicate protection & PII check verified.');

    // ------------------------------------------------------------------
    // 4. Admin Feedback Notification Isolation, Analytics & Moderation
    // ------------------------------------------------------------------
    const adminNotifsRes = await jsonReq('/notifications', 'GET', undefined, adminToken);
    assert.equal(adminNotifsRes.status, 200);
    const feedbackAlertsForAdmin = adminNotifsRes.data.notifications.filter(
      (n: any) => n.type === 'ADMIN_FEEDBACK_ALERT'
    );
    assert.ok(
      feedbackAlertsForAdmin.length >= 2,
      'Admin must receive ADMIN_FEEDBACK_ALERT notifications when feedback is submitted'
    );

    const userANotifsRes = await jsonReq('/notifications', 'GET', undefined, tokenA);
    const feedbackAlertsForUser = userANotifsRes.data.notifications.filter(
      (n: any) => n.type === 'ADMIN_FEEDBACK_ALERT'
    );
    assert.equal(
      feedbackAlertsForUser.length,
      0,
      'Normal users MUST NEVER receive ADMIN_FEEDBACK_ALERT notifications'
    );

    // Admin feedback analytics & filters
    const fbAdminListRes = await jsonReq('/feedback', 'GET', undefined, adminToken);
    assert.equal(fbAdminListRes.status, 200);
    const analytics = fbAdminListRes.data.analytics;
    assert.ok(analytics.totalFeedback >= 2);
    assert.ok(analytics.averageRating > 0);
    assert.ok(analytics.positiveReviews >= 1);
    assert.ok(analytics.negativeReviews >= 1);
    assert.ok(analytics.mostRequestedFeatures.length > 0);
    assert.ok(
      analytics.mostReportedProblems.some((p: any) => p.name === 'Broken Application Links'),
      'Analytics must compute most reported problems accurately'
    );

    const fbFilterIssueRes = await jsonReq('/feedback?rating=2&issue=Broken', 'GET', undefined, adminToken);
    assert.equal(fbFilterIssueRes.status, 200);
    assert.ok(fbFilterIssueRes.data.feedback.some((f: any) => f._id === fb2Res.data.feedback._id));
    assert.ok(!fbFilterIssueRes.data.feedback.some((f: any) => f._id === fb1Res.data.feedback._id));

    // Mark read & resolve
    const markReadRes = await jsonReq(`/feedback/${fb1Res.data.feedback._id}/read`, 'PUT', undefined, adminToken);
    assert.equal(markReadRes.status, 200);
    assert.equal(markReadRes.data.feedback.adminRead, true);

    const resolveRes = await jsonReq(
      `/feedback/${fb2Res.data.feedback._id}/status`,
      'PUT',
      { status: 'resolved', adminResponse: 'Fixed the external portal URL.' },
      adminToken
    );
    assert.equal(resolveRes.status, 200);
    assert.equal(resolveRes.data.feedback.status, 'resolved');
    assert.equal(resolveRes.data.feedback.adminRead, true);
    console.log('[Pass] Scenario 4: Admin feedback notifications, analytics, filters & moderation verified.');

    // ------------------------------------------------------------------
    // 5. User Engagement Monitoring
    // ------------------------------------------------------------------
    const opps = localStore.opportunities;
    assert.ok(opps.length > 0, 'Opportunities catalog must be seeded');
    const targetOppId = opps[0]._id.toString();

    const saveRes = await jsonReq(`/opportunities/${targetOppId}/save`, 'POST', undefined, tokenA);
    assert.ok([200, 201].includes(saveRes.status), 'User A should save an opportunity');

    const trackRes = await jsonReq(
      '/applications',
      'POST',
      { opportunityId: targetOppId, status: 'Applied', notes: 'Submitted form' },
      tokenA
    );
    assert.ok([200, 201].includes(trackRes.status), 'User A should track an application');

    const engRes = await jsonReq('/admin/engagement', 'GET', undefined, adminToken);
    assert.equal(engRes.status, 200);
    const eng = engRes.data.engagement;
    assert.ok(eng.totalRegisteredUsers >= 4);
    assert.ok(eng.dailyActiveUsers >= 3, 'Admin + User A + User B should be active');
    assert.ok(eng.weeklyActiveUsers >= 3);
    assert.ok(eng.monthlyActiveUsers >= 3);
    assert.ok(eng.newRegistrationsToday >= 2);
    assert.ok(eng.totalSavedOpportunities >= 1);
    assert.ok(eng.totalApplicationTrackerEntries >= 1);
    assert.ok(eng.feedbackSubmissionCount >= 2);
    assert.ok(eng.activityBreakdown.some((b: any) => b.eventType === 'submit_feedback'));
    console.log('[Pass] Scenario 5: Real engagement metrics & activity breakdown verified.');

    // ------------------------------------------------------------------
    // 6. Strict Role & Unauthenticated Access Security Checks
    // ------------------------------------------------------------------
    const protectedAdminPaths = [
      { method: 'GET', path: '/admin/users' },
      { method: 'GET', path: `/admin/users/${userAId}` },
      { method: 'GET', path: '/admin/users/export' },
      { method: 'GET', path: '/admin/engagement' },
      { method: 'GET', path: '/feedback' },
      { method: 'PUT', path: `/feedback/${fb1Res.data.feedback._id}/read` },
      { method: 'PUT', path: `/feedback/${fb1Res.data.feedback._id}/status` }
    ];

    for (const ep of protectedAdminPaths) {
      const unauth = await jsonReq(
        ep.path,
        ep.method,
        ep.method === 'PUT' ? { status: 'reviewed' } : undefined
      );
      assert.equal(unauth.status, 401, `Unauthenticated ${ep.method} ${ep.path} must return 401`);

      const nonAdmin = await jsonReq(
        ep.path,
        ep.method,
        ep.method === 'PUT' ? { status: 'reviewed' } : undefined,
        tokenA
      );
      assert.equal(nonAdmin.status, 403, `Non-admin ${ep.method} ${ep.path} must return 403`);
    }
    console.log('[Pass] Scenario 6: 401 unauthenticated and 403 non-admin RBAC enforcement verified.');

    console.log('\n=== ALL ADMIN DASHBOARD, EXCEL EXPORT, FEEDBACK & ENGAGEMENT TESTS PASSED ===');
  } finally {
    // Cleanup synthetic test records from in-memory localStore
    localStore.users = localStore.users.filter(u => !createdUserIds.includes(u._id?.toString()));
    localStore.feedback = localStore.feedback.filter(f => !createdFeedbackIds.includes(f._id?.toString()));
    localStore.userActivities = localStore.userActivities.filter(
      a => !createdUserIds.includes(a.userId?.toString())
    );
    localStore.savedOpportunities = localStore.savedOpportunities.filter(
      s => !createdUserIds.includes(s.userId?.toString())
    );
    localStore.applications = localStore.applications.filter(
      a => !createdUserIds.includes(a.userId?.toString())
    );
    localStore.notifications = localStore.notifications.filter(
      n => !(n.type === 'ADMIN_FEEDBACK_ALERT' && createdFeedbackIds.some(id => n.eventKey?.includes(id)))
    );
    await new Promise<void>(resolve => server.close(() => resolve()));
  }
}

runTests().catch(err => {
  console.error('TEST FAILURE:', err);
  process.exit(1);
});

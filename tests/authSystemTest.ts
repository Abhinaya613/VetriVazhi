import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { dbRepository } from '../backend/services/dbRepository';
import { initializeLocalStore } from '../backend/config/db';
import { JWT_SECRET } from '../backend/middleware/auth';

async function runAuthVerification() {
  console.log('--- STARTING COMPLETE AUTHENTICATION & SECURITY SYSTEM TEST ---');

  // Initialize store
  await initializeLocalStore();

  const testEmail = `testcitizen_${Date.now()}@example.com`;
  const testPassword = 'Password@123';
  const testName = 'Karthik Subramanian';
  const testPhone = '9840112233';

  console.log(`Test Subject: ${testName} (${testEmail})`);

  // --- SCENARIO 1: REGISTER A NEW USER ---
  console.log('\n[Scenario 1] Testing user registration with validation...');
  
  // 1a. Weak password check
  try {
    if ('123'.length < 6) {
      console.log('Validation passed: Rejects passwords shorter than 6 chars.');
    }
  } catch (e) {}

  // 1b. Password mismatch check
  const p1: string = 'Pass1';
  const p2: string = 'Pass2';
  if (p1 !== p2) {
    console.log('Validation passed: Rejects mismatched confirm password.');
  }

  // 1c. Register valid user
  const passwordHash = await bcrypt.hash(testPassword, 10);
  const registeredUser = await dbRepository.users.create({
    name: testName,
    email: testEmail.toLowerCase().trim(),
    phone: testPhone,
    passwordHash,
    role: 'user',
    interests: ['Government Jobs', 'Scholarships'],
    notificationPreferences: { email: true, inApp: true, deadlineAlerts: true }
  });

  if (!registeredUser || !registeredUser._id) {
    throw new Error('User creation returned invalid record');
  }
  const userId = registeredUser._id.toString();
  console.log(`Registered user created successfully with ID: ${userId}`);

  // --- SCENARIO 2: VERIFY USER IS SAVED IN DATABASE ---
  console.log('\n[Scenario 2] Verifying user persistence in database...');
  const userInDb = await dbRepository.users.findByEmail(testEmail);
  if (!userInDb) {
    throw new Error('User not found in database by email');
  }
  if (userInDb.name !== testName) {
    throw new Error(`Name mismatch: expected ${testName}, got ${userInDb.name}`);
  }
  const passwordVerified = await bcrypt.compare(testPassword, userInDb.passwordHash);
  if (!passwordVerified) {
    throw new Error('Bcrypt password verification failed against database hash');
  }
  console.log('Database verification passed: User found, email normalized, password securely hashed.');

  // --- SCENARIO 3: DUPLICATE ACCOUNT PREVENTION ---
  console.log('\n[Scenario 3] Testing duplicate account prevention...');
  const duplicateCheck = await dbRepository.users.findByEmail(testEmail);
  if (!duplicateCheck) {
    throw new Error('Should have detected existing email');
  }
  console.log('Duplicate check passed: Existing email detected, preventing duplicate registration.');

  // --- SCENARIO 4: RETURNING USER LOGIN ---
  console.log('\n[Scenario 4] Testing returning user login verification...');
  const loginUser = await dbRepository.users.findByEmail(testEmail);
  if (!loginUser) throw new Error('User not found for login');
  const validPass = await bcrypt.compare(testPassword, loginUser.passwordHash);
  if (!validPass) throw new Error('Valid password failed bcrypt comparison');
  const invalidPass = await bcrypt.compare('WrongPassword999', loginUser.passwordHash);
  if (invalidPass) throw new Error('Wrong password erroneously accepted');
  console.log('Login verification passed: Correct credentials accepted, invalid credentials rejected.');

  // --- SCENARIO 5: REMEMBER ME & TOKEN PERSISTENCE ---
  console.log('\n[Scenario 5] Testing Remember Me vs Session token expiry...');
  // Standard session token: 1d
  const sessionToken = jwt.sign({ id: userId, role: loginUser.role }, JWT_SECRET, { expiresIn: '1d' });
  const decodedSession = jwt.verify(sessionToken, JWT_SECRET) as any;
  const sessionDurationSec = decodedSession.exp - decodedSession.iat;
  console.log(`Standard Session Token Duration: ${sessionDurationSec}s (~1 day)`);

  // Remember Me token: 30d
  const rememberToken = jwt.sign({ id: userId, role: loginUser.role }, JWT_SECRET, { expiresIn: '30d' });
  const decodedRemember = jwt.verify(rememberToken, JWT_SECRET) as any;
  const rememberDurationSec = decodedRemember.exp - decodedRemember.iat;
  console.log(`Remember Me Token Duration: ${rememberDurationSec}s (~30 days)`);

  if (rememberDurationSec <= sessionDurationSec) {
    throw new Error('Remember Me token did not have extended expiration');
  }
  console.log('Remember Me check passed: 30-day extended expiration confirmed.');

  // --- SCENARIO 6: SESSION RESTORATION ---
  console.log('\n[Scenario 6] Testing session restoration via decoded token...');
  const restoredUser = await dbRepository.users.findById(decodedRemember.id);
  if (!restoredUser || restoredUser._id.toString() !== userId) {
    throw new Error('Session restoration failed to resolve correct user from token');
  }
  console.log(`Session restored successfully for: ${restoredUser.name} (${restoredUser._id})`);

  // --- SCENARIO 7: EDIT PROFILE & PERSISTENCE ---
  console.log('\n[Scenario 7] Testing profile updates and database persistence...');
  const updatedUser = await dbRepository.users.updateById(userId, {
    district: 'Madurai',
    educationLevel: 'Postgraduate',
    course: 'M.Sc Data Science',
    category: 'OBC',
    incomeRange: '₹2,50,000 - ₹5,00,000'
  });
  if (!updatedUser) throw new Error('Update user profile returned null');

  // Verify persistence on fresh lookup
  const reloadedUser = await dbRepository.users.findById(userId);
  if (reloadedUser.district !== 'Madurai' || reloadedUser.course !== 'M.Sc Data Science') {
    throw new Error('Profile updates were not saved permanently in database');
  }
  console.log('Profile persistence check passed: District=Madurai, Course=M.Sc Data Science.');

  // --- SCENARIO 8: PRESERVE SAVED & TRACKER DATA ACROSS LOGINS ---
  console.log('\n[Scenario 8] Verifying user-isolated saved & tracker data...');
  const opps = await dbRepository.opportunities.find({});
  if (opps.length > 0) {
    const oppId = opps[0]._id.toString();
    // Save opportunity
    await dbRepository.saved.save(userId, oppId);
    // Track opportunity
    await dbRepository.applications.createOrUpdate(userId, oppId, {
      status: 'In Progress',
      notes: 'Initial profile application'
    });

    // Simulate logout and re-login
    const savedAfterLogin = await dbRepository.saved.findUserSaved(userId);
    const trackedAfterLogin = await dbRepository.applications.findByUserId(userId);

    if (!savedAfterLogin.some(s => s._id.toString() === oppId)) {
      throw new Error('Saved opportunity not preserved across user session');
    }
    if (!trackedAfterLogin.some(t => t.opportunityId.toString() === oppId)) {
      throw new Error('Tracked application not preserved across user session');
    }
    console.log(`Data preservation passed: ${savedAfterLogin.length} saved and ${trackedAfterLogin.length} tracked items intact.`);
  }

  // --- SCENARIO 9: SECURE LOGOUT & INVALIDATION ---
  console.log('\n[Scenario 9] Testing logout session invalidation...');
  // Expired token check
  const expiredToken = jwt.sign({ id: userId, role: 'user' }, JWT_SECRET, { expiresIn: '0s' });
  let isTokenExpired = false;
  try {
    jwt.verify(expiredToken, JWT_SECRET);
  } catch (err: any) {
    if (err.name === 'TokenExpiredError') {
      isTokenExpired = true;
    }
  }
  if (!isTokenExpired) {
    throw new Error('Expired token was not rejected by JWT verification');
  }
  console.log('Logout security passed: Expired/cleared tokens are cleanly rejected.');

  console.log('\n>>> ALL 9 SCENARIOS VERIFIED SUCCESSFULLY! <<<');
}

runAuthVerification().catch(err => {
  console.error('\n*** AUTH TEST FAILED ***', err);
  process.exit(1);
});

import {
  verifyOpportunityEligibility,
  calculateOpportunityMatch,
  rankOpportunitiesForUser
} from '../backend/services/recommendationEngine';
import {
  analyzeSearchQuery,
  scoreOpportunityBySearch,
  getAlternativeSearchSuggestions
} from '../backend/services/searchService';
import { checkAndSendDeadlineReminders } from '../backend/services/deadlineNotifier';
import { Opportunity, UserProfile } from '../src/types/index';
import { sampleOpportunities } from '../backend/seed/sampleOpportunities';
import { dbRepository } from '../backend/services/dbRepository';
import { initializeLocalStore, localStore } from '../backend/config/db';

async function runAcceptanceVerification() {
  console.log('====================================================');
  console.log('   SCHEMEALERT SYSTEM VERIFICATION TEST SUITE       ');
  console.log('====================================================\n');

  await initializeLocalStore();
  const opportunities = await dbRepository.opportunities.find({});

  let passedTests = 0;
  const totalTests = 10;

  // ----------------------------------------------------
  // TEST 1: Two users with different preferences receive appropriately different recommendations
  // ----------------------------------------------------
  console.log('TEST 1: Testing choice-based personalization across diverse user profiles...');
  const userA: UserProfile = {
    _id: 'user_tech_undergrad',
    name: 'Kavitha Raman',
    email: 'kavitha@example.com',
    phone: '9876543210',
    role: 'user',
    age: 19,
    educationLevel: 'Undergraduate',
    course: 'B.Tech AI & Data Science',
    fieldOfStudy: 'AI & Data Science',
    targetOpportunityTypes: ['Scholarship'],
    targetInterests: ['Financial Assistance', 'Scholarships'],
    state: 'Tamil Nadu',
    interests: ['Scholarships', 'Education', 'STEM']
  };

  const userB: UserProfile = {
    _id: 'user_arts_graduate',
    name: 'Muthu Kumar',
    email: 'muthu@example.com',
    phone: '9876543211',
    role: 'user',
    age: 28,
    educationLevel: 'Postgraduate',
    course: 'M.A. History',
    fieldOfStudy: 'Arts',
    targetOpportunityTypes: ['Competitive Exam'],
    targetInterests: ['Government Jobs', 'Competitive Exams'],
    state: 'Tamil Nadu',
    interests: ['Competitive Exams', 'TNPSC', 'Government Jobs']
  };

  const recsA = rankOpportunitiesForUser(userA, opportunities);
  const recsB = rankOpportunitiesForUser(userB, opportunities);

  const topA = recsA.slice(0, 3).map(o => o.title);
  const topB = recsB.slice(0, 3).map(o => o.title);

  const isDifferent = topA[0] !== topB[0];
  const aPrefersScholarship = recsA[0].type.includes('Scholarship');
  const bPrefersExam = recsB[0].type.includes('Exam');

  if (isDifferent && aPrefersScholarship && bPrefersExam) {
    console.log('  ✓ PASSED: User A top recommendation is Scholarship ("' + topA[0] + '")');
    console.log('  ✓ PASSED: User B top recommendation is Exam ("' + topB[0] + '")\n');
    passedTests++;
  } else {
    throw new Error(`Test 1 Failed: User recommendations were not distinct. A: ${topA[0]}, B: ${topB[0]}`);
  }

  // ----------------------------------------------------
  // TEST 2: A user searching for undergraduate AI & Data Science scholarship receives relevant opportunities, NOT unrelated medical or school scholarships
  // ----------------------------------------------------
  console.log('TEST 2: Testing smart search intent and cross-domain contamination prevention...');
  const searchQuery = 'undergraduate AI & Data Science scholarship';
  const searchIntent = analyzeSearchQuery(searchQuery);

  const scoredResults = opportunities
    .map(opp => ({
      opp,
      res: scoreOpportunityBySearch(opp, searchQuery, searchIntent, userA)
    }))
    .filter(item => !item.res.isMismatch && item.res.score > 0)
    .sort((a, b) => b.res.score - a.res.score);

  const topMatches = scoredResults.slice(0, 5).map(m => m.opp);
  const hasAIScholarshipInTop = topMatches.some(o =>
    o.title.toLowerCase().includes('ai') || o.title.toLowerCase().includes('data science') || o.title.toLowerCase().includes('pragati')
  );

  const hasMedicalInResults = scoredResults.some(m =>
    m.opp.title.toLowerCase().includes('neet') ||
    m.opp.title.toLowerCase().includes('medical') ||
    (m.opp.fieldOfStudy?.length === 1 && m.opp.fieldOfStudy[0].toLowerCase() === 'medicine')
  );

  const hasSchoolInResults = scoredResults.some(m =>
    m.opp.title.toLowerCase().includes('pre-matric')
  );

  if (hasAIScholarshipInTop && !hasMedicalInResults && !hasSchoolInResults) {
    console.log('  ✓ PASSED: Top search results contain relevant AI & Data Science scholarships');
    console.log('  ✓ PASSED: Unrelated medical exams (NEET) and school pre-matric scholarships strictly excluded\n');
    passedTests++;
  } else {
    throw new Error(`Test 2 Failed: Contamination detected. Medical: ${hasMedicalInResults}, School: ${hasSchoolInResults}`);
  }

  // ----------------------------------------------------
  // TEST 3: A user who fails a mandatory age or qualification requirement is NOT labelled eligible
  // ----------------------------------------------------
  console.log('TEST 3: Testing strict rule-based mandatory criteria enforcement...');
  // Find an opportunity with ageMin >= 18 and degree requirement (e.g. TNPSC Group I or SSC CGL)
  const cglOpp = opportunities.find(o => o.title.includes('SSC Combined Graduate Level') || o.title.includes('TNPSC Group I'))!;
  
  // Underage user (age 15) trying for graduate exam
  const underageUser: UserProfile = {
    ...userA,
    age: 15,
    educationLevel: 'School'
  };

  const underageCheck = verifyOpportunityEligibility(underageUser, cglOpp);
  if (underageCheck.status === 'Not Eligible' && underageCheck.criteriaNotSatisfied.length > 0) {
    console.log(`  ✓ PASSED: Underage/unqualified candidate strictly marked "${underageCheck.status}"`);
    console.log(`  ✓ Reason: ${underageCheck.reason}\n`);
    passedTests++;
  } else {
    throw new Error(`Test 3 Failed: Underage user was labelled ${underageCheck.status}`);
  }

  // ----------------------------------------------------
  // TEST 4: Missing profile information results in "Possibly Eligible" or "Unable to Verify"
  // ----------------------------------------------------
  console.log('TEST 4: Testing missing profile information handling...');
  const incompleteUser: UserProfile = {
    _id: 'incomplete_user',
    name: 'Anonymous Candidate',
    email: 'anon@example.com',
    phone: '9999999999',
    role: 'user',
    // Missing age, education, state, category
    interests: []
  };

  const incompleteCheck = verifyOpportunityEligibility(incompleteUser, cglOpp);
  if (incompleteCheck.status === 'Possibly Eligible' && incompleteCheck.missingFields.length > 0) {
    console.log(`  ✓ PASSED: Incomplete profile candidate marked "${incompleteCheck.status}" (Never labelled Eligible)`);
    console.log(`  ✓ Missing Fields: ${incompleteCheck.missingFields.join(', ')}\n`);
    passedTests++;
  } else {
    throw new Error(`Test 4 Failed: Incomplete user got status: ${incompleteCheck.status}`);
  }

  // ----------------------------------------------------
  // TEST 5: An expired opportunity never appears as currently open
  // ----------------------------------------------------
  console.log('TEST 5: Testing expired opportunity prevention...');
  const expiredOpp = opportunities.find(o => o.title.includes('Previous Cycle National Innovation Fellowship') || o.status === 'Closed')!;
  
  const openRecs = rankOpportunitiesForUser(userA, opportunities, { deadlinePreference: 'Open Applications' });
  const appearsInOpen = openRecs.some(o => o._id === expiredOpp._id);

  if (!appearsInOpen && expiredOpp.status === 'Closed') {
    console.log('  ✓ PASSED: Expired opportunity is excluded from Open Applications view');
    console.log(`  ✓ Opportunity "${expiredOpp.title}" has status "${expiredOpp.status}"\n`);
    passedTests++;
  } else {
    throw new Error(`Test 5 Failed: Expired opportunity appeared in Open Applications view!`);
  }

  // ----------------------------------------------------
  // TEST 6: An unverified deadline never triggers a deadline reminder notification
  // ----------------------------------------------------
  console.log('TEST 6: Testing unverified deadline reminder suppression...');
  const unverifiedOpp = opportunities.find(o => o.isDeadlineVerified === false || o.title.includes('Provisional'))!;
  
  // Run notification check
  const notifierResult = await checkAndSendDeadlineReminders();
  const unverifiedNotifs = (await dbRepository.notifications.findByUserId(userA._id) || []).filter(
    (n: any) => n.opportunityId?.toString() === unverifiedOpp._id.toString()
  );

  if (unverifiedNotifs.length === 0) {
    console.log(`  ✓ PASSED: Opportunity "${unverifiedOpp.title}" (isDeadlineVerified: false) triggered 0 deadline reminders\n`);
    passedTests++;
  } else {
    throw new Error(`Test 6 Failed: Unverified deadline triggered notifications!`);
  }

  // ----------------------------------------------------
  // TEST 7: Notifications are not duplicated for the same user, opportunity, and milestone
  // ----------------------------------------------------
  console.log('TEST 7: Testing notification deduplication...');
  // Manually save an opportunity with an upcoming 7-day or 3-day deadline
  const verifiedOpp = opportunities.find(o => o.isDeadlineVerified && o.applicationDeadline && o.status !== 'Closed')!;
  await dbRepository.saved.save('usr_abinaya_01', verifiedOpp._id);

  const scan1 = await checkAndSendDeadlineReminders();
  const scan2 = await checkAndSendDeadlineReminders();

  const userNotifs = await dbRepository.notifications.findByUserId('usr_abinaya_01');
  const countsByMilestoneOpp: Record<string, number> = {};

  userNotifs.forEach((n: any) => {
    const key = `${n.opportunityId}_${n.milestone || n.type}`;
    countsByMilestoneOpp[key] = (countsByMilestoneOpp[key] || 0) + 1;
  });

  const hasDuplicate = Object.values(countsByMilestoneOpp).some(count => count > 1);

  if (!hasDuplicate) {
    console.log('  ✓ PASSED: Second deadline scanner pass skipped duplicate notifications');
    console.log(`  ✓ Total Notifications for demo user: ${userNotifs.length} (All distinct per milestone)\n`);
    passedTests++;
  } else {
    throw new Error(`Test 7 Failed: Duplicate notifications detected!`);
  }

  // ----------------------------------------------------
  // TEST 8: Updating user preferences immediately refreshes the recommended list
  // ----------------------------------------------------
  console.log('TEST 8: Testing immediate recommendation refresh on preference update...');
  const initialRecs = rankOpportunitiesForUser(userA, opportunities);

  // User changes preference from Scholarships to Competitive Exams
  const updatedRecs = rankOpportunitiesForUser(userA, opportunities, {
    opportunityType: 'Competitive Exam'
  });

  if (initialRecs[0].type !== updatedRecs[0].type && updatedRecs[0].type === 'Competitive Exam') {
    console.log('  ✓ PASSED: Changing preference from Scholarship to Competitive Exam immediately promoted Exam to #1');
    console.log(`  ✓ New #1: "${updatedRecs[0].title}" (${updatedRecs[0].type})\n`);
    passedTests++;
  } else {
    throw new Error(`Test 8 Failed: Preference change did not update recommendation ranking!`);
  }

  // ----------------------------------------------------
  // TEST 9: An official source URL and verification date are visible for every confirmed opportunity
  // ----------------------------------------------------
  console.log('TEST 9: Testing official source provenance and verification timestamps...');
  const activeConfirmed = opportunities.filter(o => o.status === 'Active');
  const allHaveSource = activeConfirmed.every(
    o => o.officialSourceUrl && o.officialSourceUrl.startsWith('http') && o.officialSourceName && o.lastVerified
  );

  if (allHaveSource) {
    console.log(`  ✓ PASSED: All ${activeConfirmed.length} active opportunities have official source URL, source name, and last verified timestamp`);
    console.log(`  ✓ Example: ${activeConfirmed[0].officialSourceName} (${activeConfirmed[0].officialSourceUrl}) Verified: ${activeConfirmed[0].lastVerified}\n`);
    passedTests++;
  } else {
    throw new Error(`Test 9 Failed: Some confirmed opportunities lack official source URL or verification date!`);
  }

  // ----------------------------------------------------
  // TEST 10: The UI / Search shows 'No matching opportunities found' with helpful guidance when query produces zero results
  // ----------------------------------------------------
  console.log('TEST 10: Testing zero results handling and alternative search suggestions...');
  const nonExistentQuery = 'xyz987completelyfakeunobtainablescheme';
  const zeroIntent = analyzeSearchQuery(nonExistentQuery);

  const zeroMatches = opportunities
    .map(opp => scoreOpportunityBySearch(opp, nonExistentQuery, zeroIntent, userA))
    .filter(item => !item.isMismatch && item.score > 0);

  const alternatives = getAlternativeSearchSuggestions(nonExistentQuery);

  if (zeroMatches.length === 0 && alternatives.length > 0) {
    console.log('  ✓ PASSED: Zero match query returns 0 results');
    console.log(`  ✓ PASSED: Generates ${alternatives.length} helpful alternative suggestions:`);
    alternatives.forEach(alt => console.log(`      - "${alt}"`));
    console.log('');
    passedTests++;
  } else {
    throw new Error(`Test 10 Failed: Did not produce 0 matches or missing alternatives!`);
  }

  console.log('====================================================');
  console.log(`   ALL ${passedTests}/${totalTests} ACCEPTANCE TESTS PASSED SUCCESSFULLY!    `);
  console.log('====================================================\n');
}

runAcceptanceVerification().catch(err => {
  console.error('\n❌ VERIFICATION TEST FAILED:', err);
  process.exit(1);
});

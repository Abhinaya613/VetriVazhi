import { dbRepository } from '../backend/services/dbRepository';
import { initializeLocalStore, localStore } from '../backend/config/db';
import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../backend/middleware/auth';

async function runSaveAndTrackerVerification() {
  console.log('--- STARTING COMPREHENSIVE SAVE & TRACKER VERIFICATION ---');

  // 1. Initialize store
  await initializeLocalStore();
  const opportunities = await dbRepository.opportunities.find({});
  if (opportunities.length === 0) {
    throw new Error('No opportunities found in repository');
  }

  const targetOpp = opportunities[0];
  const targetOppId = targetOpp._id.toString();
  console.log(`Target Opportunity: "${targetOpp.title}" (ID: ${targetOppId})`);

  // Users
  const user1 = localStore.users.find(u => u.email === 'abinaya@example.com');
  if (!user1) throw new Error('Default user not found');
  const user1Id = user1._id.toString();

  // Create User 2 for isolation testing
  const user2 = await dbRepository.users.create({
    name: 'Kavitha Murugan',
    email: 'kavitha@example.com',
    role: 'user'
  });
  const user2Id = user2._id.toString();

  console.log(`User 1: ${user1.name} (${user1Id})`);
  console.log(`User 2: ${user2.name} (${user2Id})`);

  // --- SCENARIO 1: SAVE OPPORTUNITY ---
  console.log('\n[Scenario 1] Saving opportunity for User 1...');
  // Initial state should be unsaved
  let isSavedBefore = await dbRepository.saved.isSaved(user1Id, targetOppId);
  console.log(`Initial isSaved for User 1: ${isSavedBefore}`);
  if (isSavedBefore) throw new Error('Expected opportunity not to be saved initially');

  // Save
  await dbRepository.saved.save(user1Id, targetOppId);
  let isSavedAfter = await dbRepository.saved.isSaved(user1Id, targetOppId);
  console.log(`After save isSaved for User 1: ${isSavedAfter}`);
  if (!isSavedAfter) throw new Error('Failed to save opportunity in database');

  // Verify in findUserSaved
  let savedList = await dbRepository.saved.findUserSaved(user1Id);
  console.log(`User 1 saved count: ${savedList.length}`);
  const foundSaved = savedList.find(s => s._id.toString() === targetOppId);
  if (!foundSaved) throw new Error('Saved opportunity not found in user saved list');
  console.log(`Verified saved opportunity title: "${foundSaved.title}"`);

  // --- SCENARIO 2: PERSISTENCE & REFRESH ---
  console.log('\n[Scenario 2] Simulating page refresh & multi-fetch...');
  const refreshedSaved = await dbRepository.saved.findUserSaved(user1Id);
  if (refreshedSaved.length !== savedList.length) {
    throw new Error('Saved count mismatch after refresh');
  }
  console.log(`Persistence check passed: ${refreshedSaved.length} saved records intact.`);

  // --- SCENARIO 3: DUPLICATE PREVENTION ---
  console.log('\n[Scenario 3] Testing duplicate save prevention...');
  await dbRepository.saved.save(user1Id, targetOppId);
  await dbRepository.saved.save(user1Id, targetOppId);
  const dedupedList = await dbRepository.saved.findUserSaved(user1Id);
  const matchingRecords = dedupedList.filter(s => s._id.toString() === targetOppId);
  console.log(`Matching records after duplicate save calls: ${matchingRecords.length}`);
  if (matchingRecords.length !== 1) {
    throw new Error(`Expected exactly 1 saved record, found ${matchingRecords.length}`);
  }
  console.log('Duplicate save prevention passed: No duplicates created.');

  // --- SCENARIO 4: UNSAVE OPPORTUNITY ---
  console.log('\n[Scenario 4] Testing unsave opportunity...');
  await dbRepository.saved.remove(user1Id, targetOppId);
  const isSavedAfterRemove = await dbRepository.saved.isSaved(user1Id, targetOppId);
  console.log(`After unsave isSaved: ${isSavedAfterRemove}`);
  if (isSavedAfterRemove) throw new Error('Opportunity still marked as saved after removal');

  const emptyList = await dbRepository.saved.findUserSaved(user1Id);
  if (emptyList.some(s => s._id.toString() === targetOppId)) {
    throw new Error('Opportunity still appears in saved list after removal');
  }
  console.log('Unsave verified: Successfully removed from user collection.');

  // --- SCENARIO 5: APPLICATION TRACKER ---
  console.log('\n[Scenario 5] Tracking an opportunity in Application Tracker...');
  const trackedRecord = await dbRepository.applications.createOrUpdate(user1Id, targetOppId, {
    status: 'Planning to Apply',
    stageName: 'Preparing documents',
    notes: 'Planning to submit before deadline'
  });

  console.log(`Tracking record created ID: ${trackedRecord._id}`);
  console.log(`Status: ${trackedRecord.status}, Opportunity: ${trackedRecord.opportunity?.title}`);
  if (!trackedRecord.opportunity || trackedRecord.opportunity._id.toString() !== targetOppId) {
    throw new Error('Tracked record does not have populated opportunity details');
  }

  // Retrieve user applications
  const userApps = await dbRepository.applications.findByUserId(user1Id);
  console.log(`User 1 tracked applications count: ${userApps.length}`);
  const appInList = userApps.find(a => a.opportunityId.toString() === targetOppId);
  if (!appInList) throw new Error('Tracked application not found in findByUserId');
  if (!appInList.opportunity) throw new Error('Populated opportunity missing from findByUserId result');
  console.log(`Retrieved application in list: "${appInList.opportunity.title}" (Status: ${appInList.status})`);

  // --- SCENARIO 6: STATUS PROGRESSION ---
  console.log('\n[Scenario 6] Testing application status progression...');
  const stagesToTest = ['In Progress', 'Applied', 'Exam/Interview', 'Result'];
  for (const st of stagesToTest) {
    const updated = await dbRepository.applications.updateById(trackedRecord._id, {
      status: st,
      stageName: `Moved to ${st}`,
      notes: `Updated on ${new Date().toISOString()}`
    });
    if (!updated || updated.status !== st) {
      throw new Error(`Failed to advance status to ${st}`);
    }
    console.log(`Advanced to status: "${updated.status}" successfully.`);
  }

  // --- SCENARIO 7: DUPLICATE TRACKING PREVENTION ---
  console.log('\n[Scenario 7] Testing duplicate track call for same opportunity...');
  const trackAgain = await dbRepository.applications.createOrUpdate(user1Id, targetOppId, {
    status: 'Applied',
    notes: 'Duplicate track attempt'
  });
  const allUserApps = await dbRepository.applications.findByUserId(user1Id);
  const matchingApps = allUserApps.filter(a => a.opportunityId.toString() === targetOppId);
  console.log(`Matching application records for opportunity: ${matchingApps.length}`);
  if (matchingApps.length !== 1) {
    throw new Error(`Expected exactly 1 application record, got ${matchingApps.length}`);
  }
  console.log('Duplicate tracking prevention passed: Record was updated in-place.');

  // --- SCENARIO 8: MULTI-USER ISOLATION ---
  console.log('\n[Scenario 8] Verifying User Isolation (User 1 vs User 2)...');
  const user2Apps = await dbRepository.applications.findByUserId(user2Id);
  console.log(`User 2 applications count: ${user2Apps.length}`);
  if (user2Apps.length !== 0) {
    throw new Error('User 2 should not have access to User 1 tracked applications');
  }

  const user2Saved = await dbRepository.saved.findUserSaved(user2Id);
  console.log(`User 2 saved count: ${user2Saved.length}`);
  if (user2Saved.length !== 0) {
    throw new Error('User 2 should not see User 1 saved opportunities');
  }
  console.log('Multi-user isolation verified: Complete data isolation confirmed.');

  // --- SCENARIO 9: DELETE APPLICATION ---
  console.log('\n[Scenario 9] Testing application deletion/untracking...');
  await dbRepository.applications.deleteById(trackedRecord._id);
  const appsAfterDelete = await dbRepository.applications.findByUserId(user1Id);
  if (appsAfterDelete.some(a => a._id.toString() === trackedRecord._id)) {
    throw new Error('Application still found after deletion');
  }
  console.log('Application untracking verified: Record deleted.');

  console.log('\n>>> ALL 9 VERIFICATION CHECKS PASSED SUCCESSFULLY! <<<');
}

runSaveAndTrackerVerification().catch(err => {
  console.error('\n*** TEST FAILED ***', err);
  process.exit(1);
});

import cron from 'node-cron';
import { checkAndSendDeadlineReminders, syncOpportunityStatuses } from '../services/deadlineNotifier';
import { sourceCollectorService } from '../services/sourceCollectorService';

export const initCronJobs = () => {
  console.log('[Scheduler] Initializing automated background cron tasks...');

  // 1. Deadline Status Sync & Reminder Cron: Runs every 6 hours and daily
  cron.schedule('0 1 * * *', async () => {
    console.log('[Scheduler] Executing scheduled daily deadline status sync & reminder scan...');
    await checkAndSendDeadlineReminders();
  });

  // 2. Source Sync Cron: Checks active RSS/API/Web sources every 6 hours
  cron.schedule('0 */6 * * *', async () => {
    console.log('[Scheduler] Executing background source check & deadline expiration sync...');
    await syncOpportunityStatuses();
    await sourceCollectorService.runCollectionForAllActiveSources();
    await checkAndSendDeadlineReminders();
  });

  // Trigger one-time initial run after server start (delayed 5s to allow DB connection)
  setTimeout(async () => {
    console.log('[Scheduler] Running initial deadline sync & notification inspection cycle...');
    await checkAndSendDeadlineReminders();
  }, 5000);
};

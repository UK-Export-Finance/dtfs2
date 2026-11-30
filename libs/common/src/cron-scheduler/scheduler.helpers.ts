import { CronSchedulerJobTask } from './scheduler.types';

/**
 * Runs a task without returning its promise to the scheduler, allowing asynchronous runs to overlap.
 * Promise rejections are not handled by this wrapper.
 * @param task The task to run
 * @returns A callback that forwards the scheduled time and returns void
 */
export const asyncTaskToSyncTask =
  (task: CronSchedulerJobTask): ((now: Date | 'manual' | 'init') => void) =>
  (now) => {
    void task(now);
  };

/**
 * Logs errors thrown or rejected by a task, then rethrows them.
 * @param description The job description to include in the error log
 * @param task The task to run
 * @returns An asynchronous task that forwards the scheduled time
 */
export const taskWithErrorLogging =
  (description: string, task: CronSchedulerJobTask): CronSchedulerJobTask =>
  async (now) => {
    try {
      await task(now);
    } catch (error) {
      console.error("An error occurred running job '%s' %o", description, error);
      throw error;
    }
  };

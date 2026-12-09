import type { ParticipantTranslationJob, TranslationVariant } from './contracts';

export type ParticipantTranslationExecutor = (job: ParticipantTranslationJob) => Promise<TranslationVariant>;
export type ParticipantTranslationExecution =
  | { jobKey: string; recipientUserId: string; outcome: 'complete'; translation: TranslationVariant }
  | { jobKey: string; recipientUserId: string; outcome: 'failed'; reason: 'executor_error' | 'invalid_result' };

export async function executeParticipantTranslationJobs(input: {
  jobs: readonly ParticipantTranslationJob[];
  execute: ParticipantTranslationExecutor;
  maxConcurrency?: number;
}): Promise<ParticipantTranslationExecution[]> {
  const concurrency = Math.max(1, Math.min(8, Math.floor(input.maxConcurrency ?? 3)));
  const results: ParticipantTranslationExecution[] = new Array(input.jobs.length);
  let cursor = 0;
  async function worker(): Promise<void> {
    while (true) {
      const index = cursor++;
      if (index >= input.jobs.length) return;
      const job = input.jobs[index];
      try {
        const translation = await input.execute(job);
        const valid = translation.messageId === job.messageId
          && translation.viewerUserId === job.recipientUserId
          && translation.sourceVersion === job.sourceVersion
          && translation.targetLocale === job.targetLocale
          && translation.translatedText.trim().length > 0;
        results[index] = valid
          ? { jobKey: job.jobKey, recipientUserId: job.recipientUserId, outcome: 'complete', translation }
          : { jobKey: job.jobKey, recipientUserId: job.recipientUserId, outcome: 'failed', reason: 'invalid_result' };
      } catch {
        results[index] = { jobKey: job.jobKey, recipientUserId: job.recipientUserId, outcome: 'failed', reason: 'executor_error' };
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, input.jobs.length) }, () => worker()));
  return results;
}

// CORE-014 worker entrypoint scaffold. No queue polling is enabled until a trusted
// database connection, lease strategy, and deployment environment are configured.
const mode = process.env.WORKER_MODE ?? 'disabled';
if (mode !== 'enabled') {
  process.stdout.write('ONLY GENIUS worker scaffold: disabled (no database connection configured).\\n');
} else {
  throw new Error('WORKER_NOT_CONFIGURED: implement and review the durable outbox adapter before enabling.');
}

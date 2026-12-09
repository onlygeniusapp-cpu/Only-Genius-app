import { FILE_ALLOWED_MIME_TYPES, FILE_MAX_BYTES, type FileAccessContext, type FileUploadIntent } from './contracts';

const SAFE_NAME = /^[\p{L}\p{N} ._()\-]{1,240}$/u;
const SHA256 = /^[a-f0-9]{64}$/;

export function validateUploadIntent(input: FileUploadIntent): string[] {
  const errors: string[] = [];
  if (!SAFE_NAME.test(input.displayName) || input.displayName.trim() !== input.displayName) errors.push('invalid_display_name');
  if (!FILE_ALLOWED_MIME_TYPES.includes(input.declaredMimeType)) errors.push('mime_type_not_allowed');
  if (!Number.isSafeInteger(input.sizeBytes) || input.sizeBytes < 1 || input.sizeBytes > FILE_MAX_BYTES) errors.push('file_size_out_of_range');
  if (!SHA256.test(input.sha256Hex)) errors.push('invalid_sha256');
  if ((input.moduleKey && !input.resourceId) || (!input.moduleKey && input.resourceId)) errors.push('incomplete_resource_binding');
  return errors;
}

export function canReadFile(ctx: FileAccessContext): boolean {
  if (!ctx.principal.verified || ctx.principal.accountStatus !== 'active') return false;
  if (ctx.fileStatus !== 'available' && ctx.fileStatus !== 'processing') return false;
  if (!ctx.scanClean) return false;
  return ctx.principal.userId === ctx.ownerUserId || ctx.grantActive;
}

export function canDownloadFile(ctx: FileAccessContext): boolean {
  return canReadFile(ctx) && (ctx.principal.userId === ctx.ownerUserId || ctx.permission === 'download' || ctx.permission === 'manage');
}

export function canCreateSignedUrl(ctx: FileAccessContext, operation: 'view'|'download'): boolean {
  return operation === 'view' ? canReadFile(ctx) : canDownloadFile(ctx);
}

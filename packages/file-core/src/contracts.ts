export const FILE_MAX_BYTES = 100 * 1024 * 1024;
export const FILE_ALLOWED_MIME_TYPES = [
  'application/pdf','text/plain','text/markdown','application/rtf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'image/jpeg','image/png','image/webp','image/tiff','audio/mpeg','audio/wav','audio/mp4','video/mp4',
] as const;
export type AllowedMimeType = typeof FILE_ALLOWED_MIME_TYPES[number];
export type FileStatus = 'pending_upload'|'pending_scan'|'quarantined'|'available'|'processing'|'failed'|'deleted';
export type FilePermission = 'view'|'download'|'comment'|'manage';
export type FileRelation = 'attachment'|'evidence'|'source'|'dataset'|'submission'|'learning_material'|'reference';
export interface FileUploadIntent {
  displayName: string; declaredMimeType: AllowedMimeType; sizeBytes: number;
  sha256Hex: string; moduleKey?: string; resourceId?: string;
}
export interface FilePrincipal { userId: string; verified: boolean; accountStatus: 'active'|'pending_verification'|'restricted'|'suspended'; }
export interface FileAccessContext { principal: FilePrincipal; ownerUserId: string; permission: FilePermission; grantActive: boolean; fileStatus: FileStatus; scanClean: boolean; }
export interface FileProcessingJob { id: string; fileId: string; jobType: 'malware_scan'|'mime_detection'|'text_extraction'|'ocr'|'metadata_extraction'|'thumbnail'|'embedding'; idempotencyKey: string; attempts: number; }
export interface FileExtractionMetadata { fileId: string; versionId: string; kind: 'text'|'ocr'|'metadata'; extractor: string; extractorVersion: string; pageCount?: number; languageCode?: string; contentSha256Hex?: string; }

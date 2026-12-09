import { describe, expect, it } from 'vitest';
import { canCreateSignedUrl, canDownloadFile, canReadFile, validateUploadIntent } from '../src/policy';
import type { FileAccessContext, FileUploadIntent } from '../src/contracts';

const upload: FileUploadIntent = { displayName:'research.pdf', declaredMimeType:'application/pdf', sizeBytes:2048, sha256Hex:'a'.repeat(64) };
const base: FileAccessContext = { principal:{userId:'u1',verified:true,accountStatus:'active'}, ownerUserId:'u1', permission:'view', grantActive:false, fileStatus:'available', scanClean:true };

describe('GENIUS FILE CORE policy', () => {
  it('accepts a bounded, allowlisted upload intent', () => expect(validateUploadIntent(upload)).toEqual([]));
  it('rejects spoofable/unsupported MIME declarations and oversized files', () => {
    expect(validateUploadIntent({...upload,declaredMimeType:'application/x-msdownload' as never}).includes('mime_type_not_allowed')).toBe(true);
    expect(validateUploadIntent({...upload,sizeBytes:FILE_LIMIT}).includes('file_size_out_of_range')).toBe(true);
  });
  it('does not expose files before a clean scan', () => expect(canReadFile({...base,scanClean:false})).toBe(false));
  it('requires an explicit active grant for another user', () => {
    const other = {...base,principal:{...base.principal,userId:'u2'},ownerUserId:'u1'};
    expect(canReadFile(other)).toBe(false);
    expect(canReadFile({...other,grantActive:true})).toBe(true);
  });
  it('does not allow view-only grants to download', () => {
    const other = {...base,principal:{...base.principal,userId:'u2'},ownerUserId:'u1',grantActive:true};
    expect(canDownloadFile(other)).toBe(false);
    expect(canCreateSignedUrl(other,'download')).toBe(false);
  });
  it('blocks restricted accounts', () => expect(canReadFile({...base,principal:{...base.principal,accountStatus:'restricted'}})).toBe(false));
});
const FILE_LIMIT = 101 * 1024 * 1024;

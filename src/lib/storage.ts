/**
 * Supabase Storage integration
 * Handles file uploads for evidence (CDAs, invoices, receipts)
 */

export interface UploadOptions {
  bucket: string;
  path: string;
  file: File | Buffer;
  contentType?: string;
}

export interface UploadResult {
  url: string;
  path: string;
  bucket: string;
}

/**
 * Upload file to Supabase Storage
 * (stub - implement with Supabase client)
 */
export async function uploadFile(options: UploadOptions): Promise<UploadResult> {
  // TODO: implement with Supabase.storage().from(bucket).upload()
  void options;
  return {
    url: `https://supabase.example.com/${options.bucket}/${options.path}`,
    path: options.path,
    bucket: options.bucket,
  };
}

/**
 * Delete file from Supabase Storage
 */
export async function deleteFile(bucket: string, path: string): Promise<void> {
  // TODO: implement with Supabase.storage().from(bucket).remove()
  void bucket;
  void path;
}

/**
 * Get signed URL for file access
 */
export async function getSignedUrl(
  bucket: string,
  path: string
): Promise<string> {
  // TODO: implement with Supabase.storage().from(bucket).createSignedUrl()
  void bucket;
  void path;
  return `https://supabase.example.com/signed/${bucket}/${path}`;
}

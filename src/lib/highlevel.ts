/**
 * HighLevel API integration
 * Handles document creation, templating, and webhook management
 */

export interface HighLevelDocumentResponse {
  documentId: string;
  publicLink: string;
  expiresAt?: string;
}

/**
 * Create a document in HighLevel for e-signature
 * 
 * In production, this would:
 * 1. Call HighLevel API to create document from template
 * 2. Prefill with recipient/finder data
 * 3. Set up webhook for signature completion
 * 4. Return public signing link
 */
export async function createHighLevelDocument(
  data: {
    templateId: string;
    recipientName: string;
    recipientEmail: string;
    finderName: string;
    finderEmail: string;
    lane: string;
    state: string;
    terms?: Record<string, unknown>;
  }
): Promise<HighLevelDocumentResponse> {
  // Development: Generate mock document ID and public link
  if (process.env.NODE_ENV === 'development' || !process.env.HIGHLEVEL_API_KEY) {
    const mockDocId = `doc_${Date.now()}`;
    const mockPublicLink = `https://app.highlevel.local/signature/${mockDocId}?key=${Math.random().toString(36).substring(7)}`;

    // TODO: Use 'data' parameter when implementing production HighLevel API
    void data;

    return {
      documentId: mockDocId,
      publicLink: mockPublicLink,
    };
  }

  // Production: Call actual HighLevel API
  // TODO: Implement when HighLevel API credentials are configured
  // const response = await fetch('https://rest.gohighlevel.com/v1/documents', {
  //   method: 'POST',
  //   headers: {
  //     'Authorization': `Bearer ${process.env.HIGHLEVEL_API_KEY}`,
  //     'Content-Type': 'application/json',
  //   },
  //   body: JSON.stringify({
  //     templateId: data.templateId,
  //     recipients: [{
  //       email: data.recipientEmail,
  //       name: data.recipientName,
  //       role: 'signer',
  //     }],
  //     metadata: {
  //       lane: data.lane,
  //       state: data.state,
  //       finderName: data.finderName,
  //       finderEmail: data.finderEmail,
  //     },
  //     webhookUrl: `${process.env.NEXTAUTH_URL}/api/ghl/doc-signed`,
  //     expirationDays: 30,
  //   }),
  // });

  throw new Error('HighLevel API not configured for production');
}

/**
 * Verify HighLevel webhook signature for security
 * This ensures webhooks are actually from HighLevel
 */
export function verifyHighLevelWebhookSignature(
  payload: string,
  signature: string,
  secret: string
): boolean {
  // Suppress unused variable warnings - these will be used in production
  void payload;
  void signature;
  void secret;

  // TODO: Implement signature verification
  // HighLevel typically uses HMAC-SHA256
  // const crypto = require('crypto');
  // const hash = crypto
  //   .createHmac('sha256', secret)
  //   .update(payload)
  //   .digest('hex');
  // return hash === signature;

  // For development, skip verification
  if (process.env.NODE_ENV === 'development') {
    return true;
  }

  return false;
}

/**
 * Get available document templates from HighLevel
 * Used to populate dropdown in form
 */
export async function getHighLevelTemplates(): Promise<
  Array<{ id: string; name: string }>
> {
  // Development: Return mock templates
  if (process.env.NODE_ENV === 'development' || !process.env.HIGHLEVEL_API_KEY) {
    return [
      { id: 'template_1', name: 'Standard Referral Agreement' },
      { id: 'template_2', name: 'CRE Referral Agreement' },
      { id: 'template_3', name: 'B2B Partnership Agreement' },
    ];
  }

  // Production: Fetch from HighLevel
  // TODO: Implement when configured
  return [];
}

/**
 * Format document status for display
 */
export function formatDocumentStatus(
  status: string
): {
  label: string;
  color: string;
} {
  const statuses: Record<
    string,
    { label: string; color: string }
  > = {
    draft: { label: 'Draft', color: 'bg-yellow-100 text-yellow-800' },
    sent: { label: 'Sent', color: 'bg-blue-100 text-blue-800' },
    viewed: { label: 'Viewed', color: 'bg-purple-100 text-purple-800' },
    signed: { label: 'Signed', color: 'bg-green-100 text-green-800' },
    expired: { label: 'Expired', color: 'bg-red-100 text-red-800' },
    declined: { label: 'Declined', color: 'bg-red-100 text-red-800' },
  };

  return statuses[status] || { label: status, color: 'bg-gray-100 text-gray-800' };
}

/**
 * vCard (VCF) generation utility
 * Creates standard vCard files for contact exchange
 */

export interface VCardData {
  name: string;
  email: string;
  phone: string;
  company?: string;
  title?: string;
}

/**
 * Generate a vCard (VCF) format string
 * @param data Contact information
 * @returns vCard string in RFC 6350 format
 */
export function generateVCard(data: VCardData): string {
  // Parse name into first/last
  const nameParts = data.name.trim().split(' ');
  const lastName = nameParts.pop() || '';
  const firstName = nameParts.join(' ');

  // Build vCard
  const lines: string[] = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    // Name (Last;First)
    `FN:${data.name}`,
    `N:${lastName};${firstName};;;`,
  ];

  // Organization (optional)
  if (data.company) {
    lines.push(`ORG:${data.company}`);
  }

  // Title (optional)
  if (data.title) {
    lines.push(`TITLE:${data.title}`);
  }

  // Email
  lines.push(`EMAIL;TYPE=INTERNET:${data.email}`);

  // Phone
  lines.push(`TEL;TYPE=VOICE:${data.phone}`);

  // Metadata
  lines.push(`PRODUCED:${new Date().toISOString()}`);
  lines.push('END:VCARD');

  return lines.join('\r\n');
}

/**
 * Generate a vCard as a Buffer (for email attachments)
 */
export function generateVCardBuffer(data: VCardData): Buffer {
  return Buffer.from(generateVCard(data), 'utf-8');
}

/**
 * Get suggested filename for vCard
 */
export function getVCardFilename(name: string): string {
  // Clean name for filename
  const cleaned = name
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '_');
  return `${cleaned}.vcf`;
}

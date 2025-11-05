'use client';

import { useEffect, useState } from 'react';

interface HaloLink {
  slug: string;
  lane: string;
  state: string;
  status: string;
  publicLink: string;
  createdAt: string;
}

interface Contact {
  id: string;
  name: string;
  email: string;
  phone: string;
  company?: string;
  title?: string;
}

interface Contract {
  id: string;
  name: string;
  description?: string;
  lane?: string;
  state?: string;
}

const LANES = ['CRE', 'B2B', 'LAW', 'RIA', 'RESIDENTIAL_RE', 'OTHER'];
const STATES = ['CA', 'NY', 'TX', 'FL', 'IL', 'PA', 'OH', 'GA', 'NC', 'MI'];

export default function HaloLinksPage() {
  const [links, setLinks] = useState<HaloLink[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [receiverOrgId, setReceiverOrgId] = useState<string>('');
  const [orgLoading, setOrgLoading] = useState(true);

  useEffect(() => {
    const fetchOrgAndContacts = async () => {
      try {
        // Fetch org
        const orgRes = await fetch('/api/org/current');
        const org = await orgRes.json();
        if (org?.id) {
          setReceiverOrgId(org.id);
        } else {
          setMessage('Error: Could not load your organization');
        }

        // Fetch contacts
        const contactsRes = await fetch('/api/contacts');
        if (contactsRes.ok) {
          const data = await contactsRes.json();
          setContacts(data);
        }

        // Fetch contracts
        const contractsRes = await fetch('/api/contracts');
        if (contractsRes.ok) {
          const data = await contractsRes.json();
          setContracts(data);
        }
      } catch (error) {
        console.error('Failed to fetch org/contacts/contracts:', error);
        setMessage('Error: Could not load your organization');
      } finally {
        setOrgLoading(false);
      }
    };
    fetchOrgAndContacts();
  }, []);

  // Form state
  const [formData, setFormData] = useState({
    lane: 'CRE',
    state: 'CA',
    finderDisplay: 'Featured Partner',
    terms: '',
    // Recipient info (who receives the link)
    selectedRecipientId: '',
    recipientName: '',
    recipientEmail: '',
    recipientPhone: '',
    useManualRecipient: false,
    // Finder info - selected from contacts or manual entry
    selectedContactId: '',
    finderName: '',
    finderEmail: '',
    finderPhone: '',
    finderCompany: '',
    finderTitle: '',
    useManualEntry: false,
    // Contract
    selectedContractId: '',
    // Options
    sendWarmIntro: true,
  });

  const handleSelectRecipient = (contactId: string) => {
    if (!contactId) {
      setFormData({
        ...formData,
        selectedRecipientId: '',
        recipientName: '',
        recipientEmail: '',
        recipientPhone: '',
        useManualRecipient: false,
      });
      return;
    }

    const contact = contacts.find((c) => c.id === contactId);
    if (contact) {
      setFormData({
        ...formData,
        selectedRecipientId: contactId,
        recipientName: contact.name,
        recipientEmail: contact.email,
        recipientPhone: contact.phone,
        useManualRecipient: false,
      });
    }
  };

  const handleSelectContact = (contactId: string) => {
    if (!contactId) {
      setFormData({
        ...formData,
        selectedContactId: '',
        finderName: '',
        finderEmail: '',
        finderPhone: '',
        finderCompany: '',
        finderTitle: '',
        useManualEntry: false,
      });
      return;
    }

    const contact = contacts.find((c) => c.id === contactId);
    if (contact) {
      setFormData({
        ...formData,
        selectedContactId: contactId,
        finderName: contact.name,
        finderEmail: contact.email,
        finderPhone: contact.phone,
        finderCompany: contact.company || '',
        finderTitle: contact.title || '',
        useManualEntry: false,
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    // Validate recipient info
    if (!formData.recipientName.trim()) {
      setMessage('Error: Recipient name required');
      setLoading(false);
      return;
    }

    if (!formData.recipientEmail.trim()) {
      setMessage('Error: Recipient email required');
      setLoading(false);
      return;
    }

    // Validate finder info
    if (!formData.finderName.trim()) {
      setMessage('Error: Finder name required');
      setLoading(false);
      return;
    }

    if (!formData.finderEmail.trim()) {
      setMessage('Error: Finder email required');
      setLoading(false);
      return;
    }

    if (!formData.finderPhone.trim()) {
      setMessage('Error: Finder phone required');
      setLoading(false);
      return;
    }

    if (!receiverOrgId) {
      setMessage('Error: Organization not found');
      setLoading(false);
      return;
    }

    try {
      // Parse terms if provided, otherwise send empty object
      let termsJson: Record<string, unknown> = {};
      if (formData.terms.trim()) {
        try {
          termsJson = JSON.parse(formData.terms);
        } catch {
          // If not valid JSON, create a simple terms object
          termsJson = {
            intro: 'Please acknowledge the following terms:',
            terms: [formData.terms],
          };
        }
      }

      const response = await fetch('/api/halo/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lane: formData.lane,
          state: formData.state,
          receiverOrgId,
          finderDisplay: formData.finderDisplay,
          // Recipient info
          recipientName: formData.recipientName,
          recipientEmail: formData.recipientEmail,
          recipientPhone: formData.recipientPhone,
          // Finder info
          finderName: formData.finderName,
          finderEmail: formData.finderEmail,
          finderPhone: formData.finderPhone,
          finderCompany: formData.finderCompany,
          finderTitle: formData.finderTitle,
          // Contract
          contractId: formData.selectedContractId || undefined,
          // Options
          sendWarmIntro: formData.sendWarmIntro,
          terms: termsJson,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        // Send email to recipient
        try {
          await fetch('/api/halo/send-email', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ slug: data.slug }),
          });
        } catch (emailError) {
          console.error('Failed to send email:', emailError);
          // Don't fail the whole flow if email fails
        }

        // Add new link to list
        setLinks([
          {
            slug: data.slug,
            lane: formData.lane,
            state: formData.state,
            status: 'SENT',
            publicLink: data.publicLink,
            createdAt: new Date().toISOString(),
          },
          ...links,
        ]);
        setMessage(`✓ Link created and email sent to ${formData.recipientEmail}`);
        setFormData({ 
          lane: 'CRE', 
          state: 'CA', 
          finderDisplay: 'Featured Partner', 
          terms: '',
          selectedRecipientId: '',
          recipientName: '',
          recipientEmail: '',
          recipientPhone: '',
          useManualRecipient: false,
          selectedContactId: '',
          finderName: '',
          finderEmail: '',
          finderPhone: '',
          finderCompany: '',
          finderTitle: '',
          useManualEntry: false,
          selectedContractId: '',
          sendWarmIntro: true,
        });
        setShowForm(false);
      } else {
        setMessage(`Error: ${data.error || 'Failed to create link'}`);
      }
    } catch {
      setMessage('Error creating link');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="mb-8 flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Halo Links</h1>
          <p className="text-gray-600 mt-2">Create public intro links that finders can share</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        >
          {showForm ? '✕ Cancel' : '+ Create Link'}
        </button>
      </div>

      {/* Creation Form */}
      {showForm && (
        <div className="bg-white p-6 rounded-lg border border-gray-200 mb-8">
          <h2 className="text-lg font-bold text-gray-900 mb-4">New Intro Link</h2>

          {message && (
            <div className={`p-4 rounded-lg mb-4 ${
              message.startsWith('✓')
                ? 'bg-green-50 text-green-700 border border-green-200'
                : 'bg-red-50 text-red-700 border border-red-200'
            }`}>
              {message}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Industry Lane *
                </label>
                <select
                  value={formData.lane}
                  onChange={(e) => setFormData({ ...formData, lane: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-base"
                >
                  {LANES.map((lane) => (
                    <option key={lane} value={lane}>
                      {lane}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  State/Province *
                </label>
                <select
                  value={formData.state}
                  onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-base"
                >
                  {STATES.map((state) => (
                    <option key={state} value={state}>
                      {state}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                How to Display Finder Contact *
              </label>
              <input
                type="text"
                value={formData.finderDisplay}
                onChange={(e) => setFormData({ ...formData, finderDisplay: e.target.value })}
                placeholder="e.g., Featured Partner, Exclusive Lead Source"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-base"
              />
              <p className="text-xs text-gray-500 mt-1">Shown before signature, contact revealed after</p>
            </div>

            {/* RECIPIENT SECTION */}
            <div className="border-t border-gray-200 pt-4 mt-4">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Where to Send the Link</h3>

              {contacts.length > 0 ? (
                <>
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Select Recipient Contact (Optional)
                    </label>
                    <select
                      value={formData.selectedRecipientId}
                      onChange={(e) => handleSelectRecipient(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">-- Choose a contact or enter manually --</option>
                      {contacts.map((contact) => (
                        <option key={contact.id} value={contact.id}>
                          {contact.name}
                          {contact.company && ` (${contact.company})`}
                        </option>
                      ))}
                    </select>
                    <p className="text-xs text-gray-500 mt-1">
                      Quick select or{' '}
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, useManualRecipient: !formData.useManualRecipient })}
                        className="text-blue-600 hover:text-blue-800 underline"
                      >
                        enter manually
                      </button>
                    </p>
                  </div>

                  {formData.useManualRecipient && (
                    <div className="p-3 bg-yellow-50 border border-yellow-200 rounded mb-4 text-xs text-yellow-800">
                      ⚠️ Manual entry mode - consider creating a contact instead
                    </div>
                  )}
                </>
              ) : (
                <div className="p-3 bg-blue-50 border border-blue-200 rounded mb-4 text-xs text-blue-800">
                  💡 Create contacts in the Contacts tab first for quick selection!
                </div>
              )}

              {(formData.useManualRecipient || contacts.length === 0 || !formData.selectedRecipientId) && (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Recipient Name *
                      </label>
                      <input
                        type="text"
                        value={formData.recipientName}
                        onChange={(e) => setFormData({ ...formData, recipientName: e.target.value })}
                        placeholder="Company name or contact person"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-base"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Email *
                      </label>
                      <input
                        type="email"
                        value={formData.recipientEmail}
                        onChange={(e) => setFormData({ ...formData, recipientEmail: e.target.value })}
                        placeholder="contact@company.com"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-base"
                      />
                    </div>
                  </div>

                  <div className="mt-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Phone (Optional)
                    </label>
                    <input
                      type="tel"
                      value={formData.recipientPhone}
                      onChange={(e) => setFormData({ ...formData, recipientPhone: e.target.value })}
                      placeholder="+1 (555) 123-4567"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-base"
                    />
                  </div>
                </>
              )}
            </div>

            {/* FINDER SECTION */}
            <div className="border-t border-gray-200 pt-4 mt-4">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Who Are You Introducing?</h3>
              <p className="text-xs text-gray-600 mb-4">The contact information you share with the recipient</p>

              {contacts.length > 0 ? (
                <>
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Select from Contacts *
                    </label>
                    <select
                      value={formData.selectedContactId}
                      onChange={(e) => handleSelectContact(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">-- Choose a contact --</option>
                      {contacts.map((contact) => (
                        <option key={contact.id} value={contact.id}>
                          {contact.name}
                          {contact.company && ` (${contact.company})`}
                        </option>
                      ))}
                    </select>
                    <p className="text-xs text-gray-500 mt-1">
                      Or{' '}
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, useManualEntry: !formData.useManualEntry })}
                        className="text-blue-600 hover:text-blue-800 underline"
                      >
                        enter manually
                      </button>
                    </p>
                  </div>

                  {formData.useManualEntry && (
                    <div className="p-3 bg-yellow-50 border border-yellow-200 rounded mb-4 text-xs text-yellow-800">
                      ⚠️ Manual entry mode - consider creating a contact instead
                    </div>
                  )}
                </>
              ) : (
                <div className="p-3 bg-blue-50 border border-blue-200 rounded mb-4 text-xs text-blue-800">
                  💡 Create contacts in the Contacts tab first, then select them here to save time!
                </div>
              )}

              {(formData.useManualEntry || contacts.length === 0) && (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Finder Name *
                      </label>
                      <input
                        type="text"
                        value={formData.finderName}
                        onChange={(e) => setFormData({ ...formData, finderName: e.target.value })}
                        placeholder="John Smith"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-base"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Email *
                      </label>
                      <input
                        type="email"
                        value={formData.finderEmail}
                        onChange={(e) => setFormData({ ...formData, finderEmail: e.target.value })}
                        placeholder="john@company.com"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-base"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Phone *
                      </label>
                      <input
                        type="tel"
                        value={formData.finderPhone}
                        onChange={(e) => setFormData({ ...formData, finderPhone: e.target.value })}
                        placeholder="+1 (555) 234-5678"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-base"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Company (Optional)
                      </label>
                      <input
                        type="text"
                        value={formData.finderCompany}
                        onChange={(e) => setFormData({ ...formData, finderCompany: e.target.value })}
                        placeholder="ABC Ventures LLC"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-base"
                      />
                    </div>
                  </div>

                  <div className="mt-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Job Title (Optional)
                    </label>
                    <input
                      type="text"
                      value={formData.finderTitle}
                      onChange={(e) => setFormData({ ...formData, finderTitle: e.target.value })}
                      placeholder="Senior Vice President"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </>
              )}

              <div className="mt-4 flex items-center">
                <input
                  type="checkbox"
                  id="sendWarmIntro"
                  checked={formData.sendWarmIntro}
                  onChange={(e) => setFormData({ ...formData, sendWarmIntro: e.target.checked })}
                  className="h-4 w-4 text-blue-600 border border-gray-300 rounded cursor-pointer"
                />
                <label htmlFor="sendWarmIntro" className="ml-2 text-sm text-gray-700">
                  Send warm intro email to {formData.finderName || 'finder'}
                </label>
              </div>
            </div>

            {/* CONTRACT SECTION */}
            <div className="border-t border-gray-200 pt-4 mt-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Attach Contract (Optional)
              </label>
              {contracts.length > 0 ? (
                <select
                  value={formData.selectedContractId}
                  onChange={(e) =>
                    setFormData({ ...formData, selectedContractId: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">-- No contract --</option>
                  {contracts.map((contract) => (
                    <option key={contract.id} value={contract.id}>
                      {contract.name}
                      {contract.description && ` - ${contract.description}`}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="p-3 bg-blue-50 border border-blue-200 rounded text-xs text-blue-800">
                  💡 Create contracts in the <strong>Contract Templates</strong> tab to attach them to links
                </div>
              )}
            </div>

            {/* TERMS SECTION */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Terms & Conditions
              </label>
              <textarea
                value={formData.terms}
                onChange={(e) => setFormData({ ...formData, terms: e.target.value })}
                placeholder="Any specific terms finders should acknowledge..."
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading || orgLoading}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition font-medium"
            >
              {loading ? 'Creating...' : orgLoading ? 'Loading...' : 'Create & Send Link'}
            </button>
          </form>
        </div>
      )}

      {/* Links List */}
      {links.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
          <p className="text-gray-500 mb-4">No halo links yet</p>
          <p className="text-sm text-gray-400">Create your first intro link to start accepting referrals</p>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Lane</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">State</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Status</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Created</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Link</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {links.map((link) => (
                <tr key={link.slug} className="hover:bg-gray-50 transition">
                  <td className="px-6 py-3 text-sm font-medium text-gray-900">{link.lane}</td>
                  <td className="px-6 py-3 text-sm text-gray-700">{link.state}</td>
                  <td className="px-6 py-3">
                    <span className="inline-block px-2 py-1 bg-yellow-100 text-yellow-800 rounded text-xs font-medium">
                      {link.status}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-sm text-gray-600">
                    {new Date(link.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-3 text-sm">
                    <a
                      href={link.publicLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:text-blue-800 font-mono text-xs break-all"
                    >
                      {link.slug}
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

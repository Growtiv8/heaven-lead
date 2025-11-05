'use client';

import { useEffect, useState } from 'react';

interface Contact {
  id: string;
  name: string;
  email: string;
  phone: string;
  company?: string;
  title?: string;
  createdAt: string;
}

interface DealLog {
  id: string;
  status: 'PENDING' | 'WON' | 'LOST' | 'CANCELLED';
  lane?: string;
  state?: string;
  recipientName?: string;
  recipientEmail?: string;
  dealAmount?: number;
  commission?: number;
  commissionPct?: number;
  notes?: string;
  sentAt: string;
  wonAt?: string;
}

interface DealMetrics {
  totalDeals: number;
  totalWon: number;
  totalLost: number;
  totalPending: number;
  totalRevenue: number;
  totalDealsValue: number;
  averageCommission: number;
}

export default function ContactsPage() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Contact | null>(null);
  const [message, setMessage] = useState('');
  const [formLoading, setFormLoading] = useState(false);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [dealHistory, setDealHistory] = useState<DealLog[]>([]);
  const [dealMetrics, setDealMetrics] = useState<DealMetrics | null>(null);
  const [loadingDeals, setLoadingDeals] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    title: '',
  });

  useEffect(() => {
    fetchContacts();
  }, []);

  const fetchContacts = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/contacts');
      if (response.ok) {
        const data = await response.json();
        setContacts(data);
      }
    } catch (error) {
      console.error('Failed to fetch contacts:', error);
      setMessage('Error loading contacts');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    setMessage('');

    if (!formData.name.trim() || !formData.email.trim() || !formData.phone.trim()) {
      setMessage('Error: Name, email, and phone are required');
      setFormLoading(false);
      return;
    }

    try {
      const method = editing ? 'PUT' : 'POST';
      const url = editing ? `/api/contacts/${editing.id}` : '/api/contacts';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          company: formData.company || undefined,
          title: formData.title || undefined,
        }),
      });

      if (response.ok) {
        setMessage(`✓ Contact ${editing ? 'updated' : 'created'} successfully`);
        setFormData({ name: '', email: '', phone: '', company: '', title: '' });
        setEditing(null);
        setShowForm(false);
        await fetchContacts();
      } else {
        const data = await response.json();
        setMessage(`Error: ${data.error || 'Failed to save contact'}`);
      }
    } catch (error) {
      console.error('Error saving contact:', error);
      setMessage('Error saving contact');
    } finally {
      setFormLoading(false);
    }
  };

  const handleEdit = (contact: Contact) => {
    setEditing(contact);
    setFormData({
      name: contact.name,
      email: contact.email,
      phone: contact.phone,
      company: contact.company || '',
      title: contact.title || '',
    });
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this contact?')) return;

    try {
      const response = await fetch(`/api/contacts/${id}`, { method: 'DELETE' });
      if (response.ok) {
        setMessage('✓ Contact deleted');
        await fetchContacts();
      } else {
        setMessage('Error deleting contact');
      }
    } catch (error) {
      console.error('Error deleting contact:', error);
      setMessage('Error deleting contact');
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditing(null);
    setFormData({ name: '', email: '', phone: '', company: '', title: '' });
    setMessage('');
  };

  const fetchDealsForContact = async (contactId: string) => {
    try {
      setLoadingDeals(true);
      const response = await fetch(`/api/contacts/${contactId}/deals`);
      if (response.ok) {
        const data = await response.json();
        setDealHistory(data.deals || []);
        setDealMetrics(data.totals || null);
        setSelectedContact(contacts.find((c) => c.id === contactId) || null);
      }
    } catch (error) {
      console.error('Failed to fetch deals:', error);
      setMessage('Error loading deal history');
    } finally {
      setLoadingDeals(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading contacts...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8 flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Contacts</h1>
          <p className="text-gray-600 mt-2">Manage your finder profiles to quickly create intro links</p>
        </div>
        <button
          onClick={() => {
            setShowForm(!showForm);
            if (showForm) handleCancel();
          }}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        >
          {showForm ? '✕ Cancel' : '+ Add Contact'}
        </button>
      </div>

      {/* Form */}
      {showForm && (
        <div className="bg-white p-6 rounded-lg border border-gray-200 mb-8">
          <h2 className="text-lg font-bold text-gray-900 mb-4">
            {editing ? 'Edit Contact' : 'New Contact'}
          </h2>

          {message && (
            <div
              className={`p-4 rounded-lg mb-4 ${
                message.startsWith('✓')
                  ? 'bg-green-50 text-green-700 border border-green-200'
                  : message.startsWith('Error')
                  ? 'bg-red-50 text-red-700 border border-red-200'
                  : 'bg-blue-50 text-blue-700 border border-blue-200'
              }`}
            >
              {message}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Full Name *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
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
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="john@company.com"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-base"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Phone *
                </label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="+1 (555) 234-5678"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-base"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Company
                </label>
                <input
                  type="text"
                  value={formData.company}
                  onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                  placeholder="ABC Ventures LLC"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-base"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Job Title
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Senior Vice President"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-base"
              />
            </div>

            <div className="flex flex-col-reverse md:flex-row gap-3 pt-4">
              <button
                type="button"
                onClick={handleCancel}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={formLoading}
                className="flex-1 px-4 py-3 md:py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition font-medium text-base md:text-sm"
              >
                {formLoading ? 'Saving...' : 'Save Contact'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Contacts List */}
      {contacts.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
          <p className="text-gray-500 mb-4">No contacts yet</p>
          <p className="text-sm text-gray-400 mb-4">Add your first contact to get started</p>
          <button
            onClick={() => setShowForm(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            Add Your First Contact
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Name</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Email</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Phone</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Company</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Title</th>
                  <th className="px-6 py-3 text-right text-sm font-semibold text-gray-900">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {contacts.map((contact) => (
                  <tr key={contact.id} className="hover:bg-gray-50 transition">
                    <td className="px-6 py-3 text-sm font-medium text-gray-900">
                      <button
                        onClick={() => fetchDealsForContact(contact.id)}
                        className="text-blue-600 hover:text-blue-800 hover:underline cursor-pointer"
                      >
                        {contact.name}
                      </button>
                    </td>
                    <td className="px-6 py-3 text-sm text-gray-700">{contact.email}</td>
                    <td className="px-6 py-3 text-sm text-gray-700">{contact.phone}</td>
                    <td className="px-6 py-3 text-sm text-gray-700">{contact.company || '-'}</td>
                    <td className="px-6 py-3 text-sm text-gray-700">{contact.title || '-'}</td>
                    <td className="px-6 py-3 text-right">
                      <button
                        onClick={() => fetchDealsForContact(contact.id)}
                        className="text-blue-600 hover:text-blue-800 mr-4 text-sm font-medium"
                      >
                        Details
                      </button>
                      <button
                        onClick={() => handleEdit(contact)}
                        className="text-blue-600 hover:text-blue-800 mr-4 text-sm font-medium"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(contact.id)}
                        className="text-red-600 hover:text-red-800 text-sm font-medium"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {contacts.map((contact) => (
              <div
                key={contact.id}
                className="bg-white rounded-lg border border-gray-200 p-4 space-y-3"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1 min-w-0">
                    <button
                      onClick={() => fetchDealsForContact(contact.id)}
                      className="font-medium text-blue-600 hover:text-blue-800 hover:underline text-left cursor-pointer"
                    >
                      {contact.name}
                    </button>
                    {contact.company && (
                      <p className="text-sm text-gray-600">{contact.company}</p>
                    )}
                    {contact.title && (
                      <p className="text-sm text-gray-600">{contact.title}</p>
                    )}
                  </div>
                </div>
                <div className="space-y-1 text-sm text-gray-600 border-t border-gray-100 pt-3">
                  <p>
                    <span className="font-medium">Email:</span> {contact.email}
                  </p>
                  <p>
                    <span className="font-medium">Phone:</span> {contact.phone}
                  </p>
                </div>
                <div className="flex gap-2 pt-2 border-t border-gray-100">
                  <button
                    onClick={() => fetchDealsForContact(contact.id)}
                    className="flex-1 px-3 py-2 text-sm text-blue-600 bg-blue-50 rounded hover:bg-blue-100 font-medium"
                  >
                    Details
                  </button>
                  <button
                    onClick={() => handleEdit(contact)}
                    className="flex-1 px-3 py-2 text-sm text-blue-600 bg-blue-50 rounded hover:bg-blue-100 font-medium"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(contact.id)}
                    className="flex-1 px-3 py-2 text-sm text-red-600 bg-red-50 rounded hover:bg-red-100 font-medium"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Deal History Panel */}
      {selectedContact && (
        <div className="mt-8 bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="bg-linear-to-r from-blue-50 to-indigo-50 px-6 py-4 border-b border-gray-200">
            <div className="flex justify-between items-start">
              <div>
                <h2 className="text-lg font-bold text-gray-900">Deal History: {selectedContact.name}</h2>
                <p className="text-sm text-gray-600 mt-1">{selectedContact.email}</p>
              </div>
              <button
                onClick={() => {
                  setSelectedContact(null);
                  setDealHistory([]);
                  setDealMetrics(null);
                }}
                className="text-gray-400 hover:text-gray-600 text-xl"
              >
                ✕
              </button>
            </div>
          </div>

          {loadingDeals ? (
            <div className="flex items-center justify-center p-12">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
                <p className="text-gray-600">Loading deals...</p>
              </div>
            </div>
          ) : dealMetrics ? (
            <>
              {/* Metrics Summary */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-6 bg-gray-50 border-b border-gray-200">
                <div className="bg-white p-4 rounded-lg border border-gray-200">
                  <p className="text-xs text-gray-600 font-medium">Total Deals</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">{dealMetrics.totalDeals}</p>
                </div>
                <div className="bg-white p-4 rounded-lg border border-gray-200">
                  <p className="text-xs text-gray-600 font-medium">Won</p>
                  <p className="text-2xl font-bold text-green-600 mt-1">{dealMetrics.totalWon}</p>
                </div>
                <div className="bg-white p-4 rounded-lg border border-gray-200">
                  <p className="text-xs text-gray-600 font-medium">Pending</p>
                  <p className="text-2xl font-bold text-yellow-600 mt-1">{dealMetrics.totalPending}</p>
                </div>
                <div className="bg-white p-4 rounded-lg border border-gray-200">
                  <p className="text-xs text-gray-600 font-medium">Total Revenue</p>
                  <p className="text-2xl font-bold text-blue-600 mt-1">
                    ${(dealMetrics.totalRevenue || 0).toLocaleString('en-US', {
                      minimumFractionDigits: 0,
                      maximumFractionDigits: 0,
                    })}
                  </p>
                </div>
              </div>

              {/* Deals Table */}
              {dealHistory.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900">Status</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900">Recipient</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900">Deal Value</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900">Commission</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900">Sent Date</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900">Won Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {dealHistory.map((deal) => (
                        <tr key={deal.id} className="hover:bg-gray-50">
                          <td className="px-6 py-3 text-sm">
                            <span
                              className={`inline-block px-2 py-1 rounded text-xs font-medium ${
                                deal.status === 'WON'
                                  ? 'bg-green-100 text-green-800'
                                  : deal.status === 'LOST'
                                  ? 'bg-red-100 text-red-800'
                                  : deal.status === 'PENDING'
                                  ? 'bg-yellow-100 text-yellow-800'
                                  : 'bg-gray-100 text-gray-800'
                              }`}
                            >
                              {deal.status}
                            </span>
                          </td>
                          <td className="px-6 py-3 text-sm text-gray-700">
                            {deal.recipientName || deal.recipientEmail || '-'}
                          </td>
                          <td className="px-6 py-3 text-sm text-gray-700">
                            {deal.dealAmount
                              ? `$${deal.dealAmount.toLocaleString('en-US', {
                                  minimumFractionDigits: 0,
                                  maximumFractionDigits: 0,
                                })}`
                              : '-'}
                          </td>
                          <td className="px-6 py-3 text-sm text-gray-700">
                            {deal.commission ? `$${deal.commission.toLocaleString()}` : '-'}
                          </td>
                          <td className="px-6 py-3 text-sm text-gray-600">
                            {new Date(deal.sentAt).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-3 text-sm text-gray-600">
                            {deal.wonAt ? new Date(deal.wonAt).toLocaleDateString() : '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-6 text-center text-gray-500">
                  <p>No deals recorded yet for this contact</p>
                </div>
              )}
            </>
          ) : (
            <div className="p-6 text-center text-gray-500">
              <p>No deal history available</p>
            </div>
          )}
        </div>
      )}

      <div className="mt-8 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <p className="text-sm text-blue-900">
          💡 Tip: Add your favorite contacts here, then select them when creating intro links. This saves time and keeps contact info consistent.
        </p>
      </div>
    </div>
  );
}

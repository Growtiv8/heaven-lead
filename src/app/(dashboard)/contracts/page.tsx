'use client';

import { useState, useEffect } from 'react';

interface Contract {
  id: string;
  name: string;
  description?: string;
  lane?: string;
  state?: string;
  isTemplate?: boolean;
  variables?: Record<string, string | number | boolean>;
  content?: string;
  createdAt: string;
  updatedAt: string;
}

interface TemplateVariable {
  key: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'email';
  value: string | number | boolean;
}

export default function ContractsPage() {
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<Contract | null>(null);
  const [templateVars, setTemplateVars] = useState<TemplateVariable[]>([]);
  const [templateNewName, setTemplateNewName] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    content: '',
    lane: '',
    state: '',
  });

  // Fetch contracts
  const fetchContracts = async () => {
    try {
      const response = await fetch('/api/contracts');
      if (!response.ok) throw new Error('Failed to fetch');
      const data = await response.json();
      setContracts(data);
    } catch (error) {
      console.error('Error fetching contracts:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContracts();
  }, []);

  // Handle create/update
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        // Update
        const response = await fetch(`/api/contracts/${editingId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        });
        if (!response.ok) throw new Error('Failed to update');
      } else {
        // Create
        const response = await fetch('/api/contracts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        });
        if (!response.ok) throw new Error('Failed to create');
      }

      // Reset form
      setFormData({ name: '', description: '', content: '', lane: '', state: '' });
      setEditingId(null);
      setShowForm(false);

      // Refresh
      fetchContracts();
    } catch (error) {
      alert('Error saving contract');
      console.error(error);
    }
  };

  // Handle delete
  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this contract?')) return;

    try {
      const response = await fetch(`/api/contracts/${id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Failed to delete');
      fetchContracts();
    } catch (error) {
      alert('Error deleting contract');
      console.error(error);
    }
  };

  // Handle edit
  const handleEdit = async (contract: Contract) => {
    const fullContract = await fetch(`/api/contracts/${contract.id}`).then((r) =>
      r.json()
    );
    setFormData({
      name: contract.name,
      description: contract.description || '',
      content: fullContract.content || '',
      lane: contract.lane || '',
      state: contract.state || '',
    });
    setEditingId(contract.id);
    setShowForm(true);
  };

  // Handle use template
  const handleUseTemplate = (template: Contract) => {
    setSelectedTemplate(template);
    setTemplateNewName('');

    // Initialize template variables from template.variables
    if (template.variables) {
      const vars = Object.entries(template.variables).map(([key, value]) => {
        let varType: 'text' | 'number' | 'date' | 'email' = 'text';
        if (typeof value === 'number') {
          varType = 'number';
        } else if (key.includes('date')) {
          varType = 'date';
        } else if (key.includes('email')) {
          varType = 'email';
        }

        return {
          key,
          label: key
            .replace(/([A-Z])/g, ' $1')
            .replace(/^./, (str) => str.toUpperCase()),
          type: varType,
          value,
        };
      });
      setTemplateVars(vars);
    }

    setShowTemplateModal(true);
  };

  // Handle save from template
  const handleSaveFromTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTemplate || !templateNewName) return;

    try {
      // Create new contract with template variables filled in
      let content = selectedTemplate.content || '';

      // Replace all {{variable}} with actual values
      templateVars.forEach((v) => {
        const regex = new RegExp(`\\{\\{${v.key}\\}\\}`, 'g');
        content = content.replace(regex, String(v.value));
      });

      const response = await fetch('/api/contracts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: templateNewName,
          description: `Created from: ${selectedTemplate.name}`,
          content,
          lane: selectedTemplate.lane || '',
          state: selectedTemplate.state || '',
        }),
      });

      if (!response.ok) throw new Error('Failed to create');

      setShowTemplateModal(false);
      setSelectedTemplate(null);
      setTemplateVars([]);
      setTemplateNewName('');
      fetchContracts();
    } catch (error) {
      alert('Error creating contract from template');
      console.error(error);
    }
  };

  if (loading) {
    return <div className="p-8">Loading contracts...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Contract Templates</h1>
            <p className="mt-2 text-gray-600">
              Manage contract templates that can be attached to intro links
            </p>
          </div>
          <button
            onClick={() => {
              setShowForm(true);
              setEditingId(null);
              setFormData({ name: '', description: '', content: '', lane: '', state: '' });
            }}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            + New Contract
          </button>
        </div>

        {/* Template Modal */}
        {showTemplateModal && selectedTemplate && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-2xl font-bold text-gray-900">
                  Create from: {selectedTemplate.name}
                </h2>
                <p className="text-gray-600 mt-1">{selectedTemplate.description}</p>
              </div>

              <form onSubmit={handleSaveFromTemplate} className="p-6 space-y-6">
                {/* New Contract Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    New Contract Name *
                  </label>
                  <input
                    type="text"
                    value={templateNewName}
                    onChange={(e) => setTemplateNewName(e.target.value)}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., My 2.5% Finder Agreement"
                  />
                </div>

                {/* Template Variables */}
                {templateVars.length > 0 && (
                  <div className="bg-blue-50 rounded-lg p-4">
                    <h3 className="font-semibold text-gray-900 mb-4">
                      Customize Template Variables
                    </h3>
                    <div className="grid grid-cols-1 gap-4">
                      {templateVars.map((v) => (
                        <div key={v.key}>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            {v.label}
                          </label>
                          <input
                            type={v.type}
                            value={String(v.value)}
                            onChange={(e) => {
                              const newVars = templateVars.map((var_) =>
                                var_.key === v.key
                                  ? {
                                      ...var_,
                                      value:
                                        v.type === 'number'
                                          ? parseFloat(e.target.value) || 0
                                          : e.target.value,
                                    }
                                  : var_
                              );
                              setTemplateVars(newVars);
                            }}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Preview */}
                <div className="bg-gray-50 rounded-lg p-4">
                  <h3 className="font-semibold text-gray-900 mb-2">Preview</h3>
                  <div className="text-sm text-gray-600 whitespace-pre-wrap font-mono max-h-40 overflow-y-auto">
                    {(() => {
                      let preview = selectedTemplate.content || '';
                      templateVars.forEach((v) => {
                        const regex = new RegExp(`\\{\\{${v.key}\\}\\}`, 'g');
                        preview = preview.replace(regex, `[${String(v.value)}]`);
                      });
                      return preview.substring(0, 500) + (preview.length > 500 ? '...' : '');
                    })()}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-2 justify-end border-t border-gray-200 pt-6">
                  <button
                    type="button"
                    onClick={() => {
                      setShowTemplateModal(false);
                      setSelectedTemplate(null);
                      setTemplateVars([]);
                    }}
                    className="bg-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!templateNewName}
                    className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
                  >
                    Create Contract
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Form */}
        {showForm && (
          <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
            <h2 className="text-xl font-semibold mb-4">
              {editingId ? 'Edit Contract' : 'Create New Contract'}
            </h2>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Contract Name *
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-base"
                    placeholder="e.g., Standard NDA"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description
                  </label>
                  <input
                    type="text"
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-base"
                    placeholder="What is this contract for?"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Lane (Optional)
                  </label>
                  <select
                    value={formData.lane}
                    onChange={(e) => setFormData({ ...formData, lane: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-base"
                  >
                    <option value="">All lanes</option>
                    <option value="CRE">CRE</option>
                    <option value="B2B">B2B</option>
                    <option value="LAW">LAW</option>
                    <option value="RIA">RIA</option>
                    <option value="RESIDENTIAL_RE">Residential RE</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    State (Optional)
                  </label>
                  <input
                    type="text"
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-base"
                    placeholder="e.g., CA, NY"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Contract Content *
                </label>
                <textarea
                  value={formData.content}
                  onChange={(e) =>
                    setFormData({ ...formData, content: e.target.value })
                  }
                  required
                  rows={10}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Paste your contract text or HTML here..."
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
                >
                  {editingId ? 'Update Contract' : 'Create Contract'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditingId(null);
                  }}
                  className="bg-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-300"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Contracts List */}
        {contracts.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <p className="text-gray-600 mb-4">No contracts yet. Create your first one!</p>
            <button
              onClick={() => {
                setShowForm(true);
                setEditingId(null);
              }}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
            >
              Create Contract
            </button>
          </div>
        ) : (
          <>
            {/* Premade Templates Section */}
            {contracts.filter((c) => c.isTemplate).length > 0 && (
              <div className="mb-8">
                <h2 className="text-2xl font-bold text-gray-900 mb-4">📋 Premade Templates</h2>
                <p className="text-gray-600 mb-4">
                  Click &quot;Use Template&quot; to create a custom contract with your specific variables
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {contracts
                    .filter((c) => c.isTemplate)
                    .map((contract) => (
                      <div
                        key={contract.id}
                        className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow"
                      >
                        <div className="mb-4">
                          <button
                            onClick={() => handleUseTemplate(contract)}
                            className="text-lg font-semibold text-blue-600 hover:text-blue-800 hover:underline text-left cursor-pointer"
                          >
                            {contract.name}
                          </button>
                          <p className="text-sm text-gray-600 mt-1">
                            {contract.description}
                          </p>
                        </div>

                        <div className="flex gap-2 mb-4">
                          {contract.lane && (
                            <span className="inline-block bg-blue-100 text-blue-800 text-xs font-semibold px-2 py-1 rounded">
                              {contract.lane}
                            </span>
                          )}
                          {contract.state && (
                            <span className="inline-block bg-gray-100 text-gray-800 text-xs font-semibold px-2 py-1 rounded">
                              {contract.state}
                            </span>
                          )}
                        </div>

                        {contract.variables && Object.keys(contract.variables).length > 0 && (
                          <div className="mb-4 p-3 bg-blue-50 rounded text-sm text-gray-700">
                            <p className="font-medium mb-2">Variables:</p>
                            <ul className="list-disc list-inside space-y-1">
                              {Object.keys(contract.variables).slice(0, 3).map((key) => (
                                <li key={key}>
                                  {key.replace(/([A-Z])/g, ' $1').trim()}
                                </li>
                              ))}
                              {Object.keys(contract.variables).length > 3 && (
                                <li>
                                  +{Object.keys(contract.variables).length - 3} more
                                </li>
                              )}
                            </ul>
                          </div>
                        )}

                        <button
                          onClick={() => handleUseTemplate(contract)}
                          className="w-full bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 font-medium"
                        >
                          Use Template
                        </button>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Custom Contracts Section */}
            {contracts.filter((c) => !c.isTemplate).length > 0 && (
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-4">📄 Your Contracts</h2>
                <div className="bg-white rounded-lg shadow overflow-hidden">
                  <table className="w-full">
                    <thead className="bg-gray-100 border-b border-gray-200">
                      <tr>
                        <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">
                          Name
                        </th>
                        <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">
                          Description
                        </th>
                        <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">
                          Lane
                        </th>
                        <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">
                          State
                        </th>
                        <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">
                          Updated
                        </th>
                        <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {contracts
                        .filter((c) => !c.isTemplate)
                        .map((contract) => (
                          <tr key={contract.id} className="hover:bg-gray-50">
                            <td className="px-6 py-4 text-sm font-medium text-gray-900">
                              <button
                                onClick={() => handleEdit(contract)}
                                className="text-blue-600 hover:text-blue-800 hover:underline cursor-pointer"
                              >
                                {contract.name}
                              </button>
                            </td>
                            <td className="px-6 py-4 text-sm text-gray-600">
                              {contract.description || '-'}
                            </td>
                            <td className="px-6 py-4 text-sm text-gray-600">
                              {contract.lane || '-'}
                            </td>
                            <td className="px-6 py-4 text-sm text-gray-600">
                              {contract.state || '-'}
                            </td>
                            <td className="px-6 py-4 text-sm text-gray-500">
                              {new Date(contract.updatedAt).toLocaleDateString()}
                            </td>
                            <td className="px-6 py-4 text-sm space-x-2">
                              <button
                                onClick={() => handleEdit(contract)}
                                className="text-blue-600 hover:text-blue-700 font-medium"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => handleDelete(contract.id)}
                                className="text-red-600 hover:text-red-700 font-medium"
                              >
                                Delete
                              </button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

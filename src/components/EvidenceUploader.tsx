/**
 * EvidenceUploader Component
 * 
 * File uploader for deal evidence (CDA, invoice, payment receipt).
 * Shows upload status and lists uploaded files.
 * 
 * Usage in app/(dashboard)/deals/[id]/page.tsx
 */

"use client";

import React, { useState } from "react";

interface EvidenceFile {
  id: string;
  fileName: string;
  kind: "CDA" | "INVOICE" | "SIGN_PAYMENT_RECEIPT" | "OTHER";
  status: "UPLOADED" | "VERIFIED" | "REJECTED";
  fileUrl: string;
}

interface EvidenceUploaderProps {
  dealId: string;
  onUploadSuccess?: (file: EvidenceFile) => void;
}

export function EvidenceUploader({
  dealId,
  onUploadSuccess,
}: EvidenceUploaderProps) {
  const [loading, setLoading] = useState(false);
  const [files, setFiles] = useState<EvidenceFile[]>([]);
  const [selectedKind, setSelectedKind] = useState<
    "CDA" | "INVOICE" | "SIGN_PAYMENT_RECEIPT" | "OTHER"
  >("CDA");

  const handleFileSelect = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("kind", selectedKind);
      formData.append("dealId", dealId);

      const response = await fetch(`/api/deals/${dealId}/evidence`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) throw new Error("Upload failed");

      const result = await response.json();
      const newFile: EvidenceFile = {
        ...result,
        kind: selectedKind,
      };

      setFiles([...files, newFile]);
      onUploadSuccess?.(newFile);
    } catch (error) {
      console.error("Upload error:", error);
      alert("Failed to upload file. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <h3 className="text-lg font-semibold mb-4">Upload Evidence</h3>

      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Evidence Type
        </label>
        <select
          value={selectedKind}
          onChange={(e) =>
            setSelectedKind(
              e.target.value as
                | "CDA"
                | "INVOICE"
                | "SIGN_PAYMENT_RECEIPT"
                | "OTHER"
            )
          }
          className="block w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
        >
          <option value="CDA">CDA (Closing Disclosure Agreement)</option>
          <option value="INVOICE">Invoice</option>
          <option value="SIGN_PAYMENT_RECEIPT">Payment Receipt</option>
          <option value="OTHER">Other</option>
        </select>
      </div>

      <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center mb-6">
        <input
          type="file"
          onChange={handleFileSelect}
          disabled={loading}
          className="hidden"
          id="file-upload"
          accept=".pdf,.png,.jpg,.jpeg"
        />
        <label
          htmlFor="file-upload"
          className="cursor-pointer inline-block px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? "Uploading..." : "Select File"}
        </label>
        <p className="text-sm text-gray-500 mt-2">PDF, PNG, or JPG (max 10MB)</p>
      </div>

      {files.length > 0 && (
        <div>
          <h4 className="font-medium text-gray-900 mb-3">Uploaded Files</h4>
          <ul className="space-y-2">
            {files.map((file) => (
              <li
                key={file.id}
                className="flex items-center justify-between p-3 bg-gray-50 rounded"
              >
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {file.fileName}
                  </p>
                  <p className="text-xs text-gray-500">{file.kind}</p>
                </div>
                <span
                  className={`px-2 py-1 text-xs font-medium rounded ${
                    file.status === "VERIFIED"
                      ? "bg-green-100 text-green-800"
                      : file.status === "REJECTED"
                        ? "bg-red-100 text-red-800"
                        : "bg-yellow-100 text-yellow-800"
                  }`}
                >
                  {file.status}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

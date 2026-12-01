"use client";

import { useState } from "react";
import Link from "next/link";
import { ValidationForm } from "@/components/verify/ValidationForm";
import { ValidationReportView } from "@/components/verify/ValidationReportView";
import type { ValidationReport } from "@/types";

export default function VerifyPage() {
  const [report, setReport] = useState<ValidationReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleValidation = async (data: any) => {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const json = await res.json();

      if (!json.success) {
        throw new Error(json.error || "Validation failed");
      }

      setReport(json.data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setReport(null);
    setError(null);
  };

  return (
    <div className="min-h-screen">
      {/* Nav */}
      <nav className="border-b bg-white sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-brand-900 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">VK</span>
            </div>
            <span className="font-bold text-lg">VerifyKit</span>
          </Link>
          {report && (
            <button
              onClick={handleReset}
              className="text-sm text-brand-600 hover:text-brand-800 font-medium"
            >
              ← Start New Validation
            </button>
          )}
        </div>
      </nav>

      {/* Main */}
      <main className="py-8 px-6">
        {error && (
          <div className="max-w-2xl mx-auto mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-sm text-red-700">❌ {error}</p>
          </div>
        )}

        {!report ? (
          <>
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold text-brand-900 mb-2">
                🚀 Product Validation
              </h1>
              <p className="text-gray-600">
                Tell us about your product. We'll tell you if it sells.
              </p>
            </div>
            <ValidationForm onSubmit={handleValidation} loading={loading} />

            {loading && (
              <div className="max-w-2xl mx-auto mt-8 text-center">
                <div className="inline-flex items-center gap-3 bg-white border rounded-full px-6 py-3 shadow-sm">
                  <div className="w-4 h-4 border-2 border-brand-600 border-t-transparent rounded-full animate-spin"></div>
                  <span className="text-sm font-medium">
                    Running 13-dimension analysis...
                  </span>
                </div>
                <div className="mt-4 max-w-md mx-auto bg-gray-100 rounded-full h-1 overflow-hidden">
                  <div className="h-full bg-brand-600 rounded-full animate-pulse" style={{ width: "60%" }}></div>
                </div>
              </div>
            )}
          </>
        ) : (
          <ValidationReportView report={report} />
        )}
      </main>
    </div>
  );
}

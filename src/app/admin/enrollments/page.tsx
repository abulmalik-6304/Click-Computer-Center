// src/app/admin/enrollments/page.tsx
"use client";

import { useEffect, useState } from "react";
import { LanguageProvider } from "@/components/public/LanguageProvider";
import PublicNav from "@/components/public/PublicNav";
import PublicFooter from "@/components/public/PublicFooter";

interface AdminEnrollment {
  id: string;
  studentName?: string;
  studentEmail?: string;
  courseTitle: string;
  batchId?: string;
  startDate?: string;
  fee?: number;
  paidAmount?: number;
  paymentStatus: string;
  enrollmentStatus: string;
  certificateStatus?: string;
  notes?: string;
}

export default function AdminEnrollmentsPage() {
  const [items, setItems] = useState<AdminEnrollment[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState("");

  // በቂ ተማሪ ሲገኝ የመጀመሪያ ቀን እና መልዕክት መላኪያ
  const [batchStartDate, setBatchStartDate] = useState("");
  const [batchMessage, setBatchMessage] = useState("");

  // በአድሚን አሰልጣኝ መመዝገቢያ ቅጽ
  const [instructorForm, setInstructorForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    specialization: "",
  });
  const [registeringInstructor, setRegisteringInstructor] = useState(false);

  async function fetchEnrollments() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/enrollments", { cache: "no-store" });
      const data = await res.json();
      const list = Array.isArray(data?.enrollments)
        ? data.enrollments
        : Array.isArray(data)
        ? data
        : [];
      setItems(list);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchEnrollments();
  }, []);

  function toggleSelect(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleBatchAction(payload: Record<string, any>) {
    if (selectedIds.length === 0) {
      setStatusMsg("⚠️ እባክዎ መጀመሪያ ተማሪዎችን ይምረጡ።");
      return;
    }
    setStatusMsg("");
    const res = await fetch("/api/admin/enrollments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: selectedIds, ...payload }),
    });
    if (res.ok) {
      setStatusMsg("✅ ለተመረጡት ተማሪዎች መረጃው/ሁኔታው በስኬት ተልኳል።");
      setSelectedIds([]);
      await fetchEnrollments();
    }
  }

  async function handleUpdateRow(id: string, patch: Partial<AdminEnrollment>) {
    setStatusMsg("");
    const res = await fetch("/api/admin/enrollments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...patch }),
    });
    if (res.ok) {
      setStatusMsg("✅ የተማሪው ሁኔታ ተዘምኗል።");
      await fetchEnrollments();
    }
  }

  async function handleDeleteRow(id: string) {
    setStatusMsg("");
    const res = await fetch(
      `/api/admin/enrollments?id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setStatusMsg("🗑️ መዝገቡ ተሰርዟል።");
      setSelectedIds((prev) => prev.filter((item) => item !== id));
      await fetchEnrollments();
    }
  }

  async function handleRegisterInstructor(e: React.FormEvent) {
    e.preventDefault();
    setRegisteringInstructor(true);
    setStatusMsg("");
    try {
      const res = await fetch("/api/courses/instructor-portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "register",
          status: "active",
          ...instructorForm,
        }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setStatusMsg(
          `✅ አሰልጣኝ "${instructorForm.fullName}" ተመዝግቧል! አሁን የራሱ አካውንት እና የማስተማሪያ ክፍል አለው።`
        );
        setInstructorForm({
          fullName: "",
          email: "",
          phone: "",
          specialization: "",
        });
      } else {
        setStatusMsg(`❌ ${data.error || "አሰልጣኝ መመዝገብ አልተሳካም"}`);
      }
    } finally {
      setRegisteringInstructor(false);
    }
  }

  return (
    <LanguageProvider>
      <div className="bg-slate-50 text-slate-900">
        <PublicNav />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
          <div className="rounded-2xl bg-gradient-to-r from-blue-900 via-blue-800 to-sky-700 text-white p-5 sm:p-6 shadow-sm">
            <p className="text-[11px] font-bold text-sky-200 uppercase tracking-wider">
              Admin Panel · የስልጠና ምዝገባ እና የአሰልጣኝ ምዝገባ
            </p>
            <h1 className="text-xl sm:text-2xl font-bold mt-0.5">
              🎓 Student Enrollments &amp; Instructor Registration
            </h1>
          </div>

          {statusMsg && (
            <div className="p-3.5 rounded-xl bg-blue-950 text-white text-xs font-semibold">
              {statusMsg}
            </div>
          )}

          {/* በቂ ተማሪ ሲገኝ የመጀመሪያ ቀን እና መልዕክት መላኪያ */}
          <div className="bg-white rounded-2xl border border-sky-100 p-5 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold text-blue-950 text-sm">
                📅 የስልጠና የሚጀምርበትን ቀን እና መልዕክት ለተማሪዎች መላክ (
                {selectedIds.length} ተመርጠዋል)
              </h2>
              <button
                type="button"
                onClick={() =>
                  handleBatchAction({
                    enrollmentStatus: "enrolled",
                    paymentStatus: "paid",
                  })
                }
                className="px-3.5 py-2 rounded-xl bg-blue-600 text-white font-bold"
              >
                ✅ የተመረጡትን አጽድቅ (Approve)
              </button>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <input
                type="date"
                value={batchStartDate}
                onChange={(e) => setBatchStartDate(e.target.value)}
                className="border border-slate-300 rounded-xl px-3 py-2"
              />
              <input
                placeholder="ለምሳሌ: በቂ ተማሪ ተሟልቷል፤ ስልጠናው በዚህ ቀን ይጀምራል።"
                value={batchMessage}
                onChange={(e) => setBatchMessage(e.target.value)}
                className="border border-slate-300 rounded-xl px-3 py-2 sm:col-span-2"
              />
            </div>

            <button
              type="button"
              onClick={() =>
                handleBatchAction({
                  startDate: batchStartDate || undefined,
                  notes: batchMessage || undefined,
                  instructorRemark: batchMessage || undefined,
                })
              }
              className="px-4 py-2 rounded-xl bg-sky-700 hover:bg-sky-800 text-white font-bold"
            >
              ✉️ ቀኑን እና መልዕክቱን ላክ
            </button>
          </div>

          {/* የተማሪዎች ዝርዝር */}
          {loading ? (
            <div className="bg-white rounded-2xl border border-sky-100 p-6 text-sm text-slate-500">
              የተማሪዎች ዝርዝር በመጫን ላይ...
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-sky-100 overflow-x-auto shadow-2xs">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-sky-50/80 border-b border-sky-100 text-blue-950 font-bold">
                    <th className="p-3">
                      <input
                        type="checkbox"
                        checked={
                          items.length > 0 && selectedIds.length === items.length
                        }
                        onChange={(e) =>
                          setSelectedIds(
                            e.target.checked ? items.map((i) => i.id) : []
                          )
                        }
                      />
                    </th>
                    <th className="p-3">ተማሪ</th>
                    <th className="p-3">ኮርስ / የሚጀምርበት ቀን</th>
                    <th className="p-3">ክፍያ</th>
                    <th className="p-3">ሁኔታ</th>
                    <th className="p-3">ሰርትፊኬት</th>
                    <th className="p-3 text-right">ድርጊት</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((row) => (
                    <tr key={row.id} className="hover:bg-sky-50/30">
                      <td className="p-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(row.id)}
                          onChange={() => toggleSelect(row.id)}
                        />
                      </td>
                      <td className="p-3">
                        <p className="font-bold text-slate-900">
                          {row.studentName || "Student"}
                        </p>
                        <p className="text-slate-500">
                          {row.studentEmail || row.id}
                        </p>
                      </td>
                      <td className="p-3">
                        <p className="font-semibold text-slate-800">
                          {row.courseTitle}
                        </p>
                        <p className="text-slate-500">
                          {row.startDate ? `ቀን: ${row.startDate}` : row.batchId || "—"}
                        </p>
                      </td>
                      <td className="p-3">
                        <p className="font-bold text-blue-900">
                          {Number(row.paidAmount || 0).toLocaleString()} /{" "}
                          {Number(row.fee || 0).toLocaleString()} ETB
                        </p>
                        <span className="text-[11px] uppercase font-semibold text-slate-500">
                          {row.paymentStatus}
                        </span>
                      </td>
                      <td className="p-3">
                        <select
                          value={row.enrollmentStatus}
                          onChange={(e) =>
                            handleUpdateRow(row.id, {
                              enrollmentStatus: e.target.value,
                            })
                          }
                          className="rounded-lg border border-slate-300 px-2.5 py-1.5 bg-white font-semibold"
                        >
                          <option value="pending">pending</option>
                          <option value="enrolled">enrolled (Approved)</option>
                          <option value="completed">completed</option>
                          <option value="cancelled">cancelled</option>
                        </select>
                      </td>
                      <td className="p-3">
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateRow(row.id, {
                              certificateStatus:
                                row.certificateStatus === "issued"
                                  ? "pending"
                                  : "issued",
                              enrollmentStatus: "completed",
                            })
                          }
                          className={`px-2.5 py-1 rounded-lg font-bold ${
                            row.certificateStatus === "issued"
                              ? "bg-blue-600 text-white"
                              : "bg-sky-50 text-blue-800 border border-sky-200"
                          }`}
                        >
                          {row.certificateStatus === "issued"
                            ? "🏆 Issued"
                            : "Issue Cert"}
                        </button>
                      </td>
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteRow(row.id)}
                          className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 font-bold hover:bg-rose-100"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* በአድሚን አሰልጣኝ መመዝገቢያ */}
          <form
            onSubmit={handleRegisterInstructor}
            className="bg-white rounded-2xl border border-sky-100 p-5 max-w-3xl space-y-4 text-xs"
          >
            <div>
              <h2 className="font-bold text-blue-950 text-sm">
                👨‍🏫 በድርጅቱ አድሚን በኩል አሰልጣኝ መመዝገብ
              </h2>
              <p className="text-slate-500 mt-0.5">
                የሚመዘገበው አሰልጣኝ የራሱ አካውንትና የማስተማሪያ ክፍል ያገኛል፤ ኮርስ
                መጨመር፣ መልዕክት መላክ፣ ማስተማር እና ፈተና መፈተን ይችላል።
              </p>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <input
                required
                placeholder="የአሰልጣኙ ሙሉ ስም *"
                value={instructorForm.fullName}
                onChange={(e) =>
                  setInstructorForm({
                    ...instructorForm,
                    fullName: e.target.value,
                  })
                }
                className="border border-slate-300 rounded-xl px-3 py-2"
              />
              <input
                required
                type="email"
                placeholder="ኢሜይል (ለአካውንት መግቢያ) *"
                value={instructorForm.email}
                onChange={(e) =>
                  setInstructorForm({
                    ...instructorForm,
                    email: e.target.value,
                  })
                }
                className="border border-slate-300 rounded-xl px-3 py-2"
              />
              <input
                required
                placeholder="ስልክ ቁጥር *"
                value={instructorForm.phone}
                onChange={(e) =>
                  setInstructorForm({
                    ...instructorForm,
                    phone: e.target.value,
                  })
                }
                className="border border-slate-300 rounded-xl px-3 py-2"
              />
              <input
                required
                placeholder="የትምህርት / የስልጠና ዘርፍ *"
                value={instructorForm.specialization}
                onChange={(e) =>
                  setInstructorForm({
                    ...instructorForm,
                    specialization: e.target.value,
                  })
                }
                className="border border-slate-300 rounded-xl px-3 py-2"
              />
            </div>
            <button
              type="submit"
              disabled={registeringInstructor}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold"
            >
              {registeringInstructor
                ? "በመመዝገብ ላይ..."
                : "➕ አሰልጣኝ መዝግብ እና አካውንት ክፈት"}
            </button>
          </form>
        </div>

        <PublicFooter />
      </div>
    </LanguageProvider>
  );
}

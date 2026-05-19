import { useState, useEffect, useMemo } from "react";

/* ──────────────── TYPE DEFINITIONS ──────────────── */
interface Student {
  id: string;
  name: string;
  className: string;
  dateAdded: string;
}

interface Fine {
  id: string;
  studentId: string;
  studentName: string;
  className: string;
  amount: number;
  date: string;
  reason: string;
  status: "unpaid" | "paid";
  paidDate?: string;
}

type TabKey = "dashboard" | "students" | "fines" | "paid";

/* ──────────────── HELPER ──────────────── */
const uid = () => Math.random().toString(36).substring(2, 11);
const today = () => new Date().toISOString().split("T")[0];

/* ──────────────── MAIN APP ──────────────── */
export default function App() {
  /* ── State: Students ── */
  const [students, setStudents] = useState<Student[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("uswa_students") || "[]");
    } catch {
      return [];
    }
  });

  /* ── State: Fines ── */
  const [fines, setFines] = useState<Fine[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("uswa_fines") || "[]");
    } catch {
      return [];
    }
  });

  /* ── State: UI ── */
  const [activeTab, setActiveTab] = useState<TabKey>("dashboard");

  /* ── State: Add Student Form ── */
  const [sName, setSName] = useState("");
  const [sClass, setSClass] = useState("");
  const [sDate, setSDate] = useState(today());

  /* ── State: Add Fine Form ── */
  const [fStudent, setFStudent] = useState("");
  const [fAmount, setFAmount] = useState("50");
  const [fDate, setFDate] = useState(today());
  const [fReason, setFReason] = useState("Late arrival after 8:40 AM");

  /* ── State: Search & Filter ── */
  const [search, setSearch] = useState("");
  const [filterClass, setFilterClass] = useState("all");

  /* ── State: Toast ── */
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" | "info" } | null>(null);

  /* ── Persist to localStorage ── */
  useEffect(() => {
    localStorage.setItem("uswa_students", JSON.stringify(students));
  }, [students]);

  useEffect(() => {
    localStorage.setItem("uswa_fines", JSON.stringify(fines));
  }, [fines]);

  /* ── Toast Helper ── */
  const showToast = (msg: string, type: "success" | "error" | "info" = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  /* ── Computed Values ── */
  const unpaidFines = useMemo(() => fines.filter((f) => f.status === "unpaid"), [fines]);
  const paidFines = useMemo(() => fines.filter((f) => f.status === "paid"), [fines]);
  const totalUnpaid = useMemo(() => unpaidFines.reduce((s, f) => s + f.amount, 0), [unpaidFines]);
  const totalPaid = useMemo(() => paidFines.reduce((s, f) => s + f.amount, 0), [paidFines]);
  const classList = useMemo(() => [...new Set(students.map((s) => s.className))].sort(), [students]);

  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      const matchSearch = s.name.toLowerCase().includes(search.toLowerCase());
      const matchClass = filterClass === "all" || s.className === filterClass;
      return matchSearch && matchClass;
    });
  }, [students, search, filterClass]);

  const todayFines = useMemo(() => fines.filter((f) => f.date === today()), [fines]);

  /* ── Actions: Students ── */
  const addStudent = () => {
    if (!sName.trim()) return showToast("Please enter student name!", "error");
    if (!sClass.trim()) return showToast("Please enter class!", "error");

    const newStudent: Student = {
      id: uid(),
      name: sName.trim(),
      className: sClass.trim(),
      dateAdded: sDate,
    };
    setStudents((prev) => [...prev, newStudent]);
    setSName("");
    setSClass("");
    showToast(`✅ "${newStudent.name}" added to Class ${newStudent.className}!`);
  };

  const removeStudent = (id: string) => {
    const student = students.find((s) => s.id === id);
    if (!student) return;
    if (!confirm(`Remove "${student.name}" and all their fines?`)) return;
    setStudents((prev) => prev.filter((s) => s.id !== id));
    setFines((prev) => prev.filter((f) => f.studentId !== id));
    showToast(`🗑️ "${student.name}" removed!`, "info");
  };

  /* ── Actions: Fines ── */
  const addFine = () => {
    if (!fStudent) return showToast("Please select a student!", "error");

    const student = students.find((s) => s.id === fStudent);
    if (!student) return;

    const newFine: Fine = {
      id: uid(),
      studentId: fStudent,
      studentName: student.name,
      className: student.className,
      amount: parseInt(fAmount) || 50,
      date: fDate,
      reason: fReason,
      status: "unpaid",
    };
    setFines((prev) => [...prev, newFine]);
    setFStudent("");
    showToast(`⚠️ Fine Rs.${newFine.amount} charged to "${student.name}"!`, "error");
  };

  const removeFine = (id: string) => {
    if (!confirm("Remove this fine?")) return;
    setFines((prev) => prev.filter((f) => f.id !== id));
    showToast("🗑️ Fine removed!", "info");
  };

  const markPaid = (id: string) => {
    setFines((prev) =>
      prev.map((f) => (f.id === id ? { ...f, status: "paid" as const, paidDate: today() } : f))
    );
    showToast("✅ Fine marked as PAID!");
  };

  const markUnpaid = (id: string) => {
    setFines((prev) =>
      prev.map((f) => (f.id === id ? { ...f, status: "unpaid" as const, paidDate: undefined } : f))
    );
    showToast("↩️ Fine reverted to UNPAID!", "info");
  };

  /* ── Paid Date-wise Summary ── */
  const paidByDate = useMemo(() => {
    const map: Record<string, { count: number; total: number }> = {};
    paidFines.forEach((f) => {
      const d = f.paidDate || f.date;
      if (!map[d]) map[d] = { count: 0, total: 0 };
      map[d].count++;
      map[d].total += f.amount;
    });
    return Object.entries(map).sort(([a], [b]) => b.localeCompare(a));
  }, [paidFines]);

  /* ──────────────── RENDER ──────────────── */
  return (
    <div className="min-h-screen flex flex-col">
      {/* ═══════════ TOAST ═══════════ */}
      {toast && (
        <div
          className={`fixed top-6 right-6 z-[999] px-6 py-4 rounded-2xl shadow-2xl text-white font-semibold text-sm animate-slide-right ${
            toast.type === "success"
              ? "bg-gradient-to-r from-emerald-500 to-green-600"
              : toast.type === "error"
              ? "bg-gradient-to-r from-red-500 to-rose-600"
              : "bg-gradient-to-r from-blue-500 to-indigo-600"
          }`}
        >
          {toast.msg}
        </div>
      )}

      {/* ═══════════ HEADER ═══════════ */}
      <header className="relative overflow-hidden">
        {/* Background Pattern */}
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-600 via-green-600 to-teal-700" />
        <div
          className="absolute inset-0 opacity-[0.08]"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          }}
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 py-8 sm:py-12">
          <div className="text-center">
            {/* School Icon */}
            <div className="animate-float inline-block mb-4">
              <div className="w-20 h-20 sm:w-24 sm:h-24 bg-white/20 rounded-full flex items-center justify-center border-4 border-white/30 shadow-2xl mx-auto">
                <span className="text-4xl sm:text-5xl">🏫</span>
              </div>
            </div>

            {/* School Name */}
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black text-white tracking-tight drop-shadow-lg">
              USWA PUBLIC SCHOOL
            </h1>

            {/* Divider */}
            <div className="flex items-center justify-center gap-3 my-4">
              <div className="w-16 h-1 bg-yellow-400 rounded-full" />
              <span className="text-yellow-300 text-2xl">⭐</span>
              <div className="w-16 h-1 bg-yellow-400 rounded-full" />
            </div>

            {/* Subtitle */}
            <p className="text-emerald-100 text-lg sm:text-xl font-medium mb-6">
              📋 Student Fine Management System
            </p>

            {/* Incharges */}
            <div className="flex flex-wrap justify-center gap-3 sm:gap-4">
              {["Saqib", "Mukkaram", "Ayan"].map((name) => (
                <div
                  key={name}
                  className="glass rounded-2xl px-5 py-2.5 flex items-center gap-2 shadow-lg"
                >
                  <span className="text-lg">👨‍💼</span>
                  <span className="text-white font-semibold text-sm sm:text-base">
                    Incharge: <span className="text-yellow-300">{name}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Wave Bottom */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg viewBox="0 0 1440 60" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path
              d="M0 60L60 52C120 44 240 28 360 24C480 20 600 28 720 32C840 36 960 36 1080 32C1200 28 1320 20 1380 16L1440 12V60H0Z"
              fill="#f0fdf4"
            />
          </svg>
        </div>
      </header>

      {/* ═══════════ NAVIGATION ═══════════ */}
      <nav className="sticky top-0 z-50 glass shadow-lg border-b border-emerald-100 no-print">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex overflow-x-auto gap-2 py-3 scrollbar-hide">
            {[
              { key: "dashboard" as TabKey, label: "Dashboard", icon: "📊", color: "from-blue-500 to-indigo-600" },
              { key: "students" as TabKey, label: "Students", icon: "👨‍🎓", color: "from-emerald-500 to-green-600" },
              { key: "fines" as TabKey, label: "Fines", icon: "⚠️", color: "from-red-500 to-rose-600" },
              { key: "paid" as TabKey, label: "Paid", icon: "✅", color: "from-amber-500 to-orange-600" },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex-shrink-0 flex items-center gap-2 px-5 sm:px-6 py-2.5 rounded-xl font-semibold text-sm sm:text-base transition-all duration-300 btn-press ${
                  activeTab === tab.key
                    ? `bg-gradient-to-r ${tab.color} text-white shadow-lg scale-105`
                    : "bg-white text-gray-600 hover:bg-gray-50 hover:shadow-md"
                }`}
              >
                <span className="text-lg">{tab.icon}</span>
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* ═══════════ MAIN CONTENT ═══════════ */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-6 sm:py-8">
        {/* ────────── DASHBOARD ────────── */}
        {activeTab === "dashboard" && (
          <div className="space-y-6 animate-fade-in">
            {/* Stats Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 stagger-children">
              <StatCard icon="👨‍🎓" label="Total Students" value={students.length} gradient="from-blue-500 to-indigo-600" />
              <StatCard icon="⚠️" label="Unpaid Fines" value={unpaidFines.length} gradient="from-red-500 to-rose-600" />
              <StatCard icon="💰" label="Unpaid Amount" value={`Rs.${totalUnpaid}`} gradient="from-orange-500 to-amber-600" />
              <StatCard icon="✅" label="Collected" value={`Rs.${totalPaid}`} gradient="from-emerald-500 to-green-600" />
            </div>

            {/* Assembly Rule Card */}
            <div className="bg-white rounded-3xl shadow-xl p-6 sm:p-8 border border-gray-100 card-hover">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-800 mb-6 flex items-center gap-3">
                <span className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center text-xl">⏰</span>
                Assembly Fine Policy
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-gradient-to-br from-emerald-50 to-green-50 rounded-2xl p-6 border-2 border-emerald-200 text-center">
                  <div className="text-4xl mb-3">🕗</div>
                  <div className="text-2xl font-black text-emerald-700">8:30 AM</div>
                  <div className="text-emerald-600 font-medium mt-1">Assembly Time</div>
                </div>
                <div className="bg-gradient-to-br from-red-50 to-rose-50 rounded-2xl p-6 border-2 border-red-200 text-center">
                  <div className="text-4xl mb-3">🚨</div>
                  <div className="text-2xl font-black text-red-700">After 8:40 AM</div>
                  <div className="text-red-600 font-medium mt-1">Late = Fine</div>
                </div>
                <div className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-2xl p-6 border-2 border-orange-200 text-center">
                  <div className="text-4xl mb-3">💸</div>
                  <div className="text-2xl font-black text-orange-700">Rs. 50</div>
                  <div className="text-orange-600 font-medium mt-1">Fine Amount</div>
                </div>
              </div>
            </div>

            {/* Today's Summary */}
            <div className="bg-white rounded-3xl shadow-xl p-6 sm:p-8 border border-gray-100 card-hover">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-800 mb-6 flex items-center gap-3">
                <span className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center text-xl">📅</span>
                Today's Activity — {today()}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-blue-50 rounded-2xl p-5 border-2 border-blue-200 text-center">
                  <div className="text-3xl font-black text-blue-600">{todayFines.length}</div>
                  <div className="text-blue-700 font-semibold mt-1">Fines Issued</div>
                </div>
                <div className="bg-red-50 rounded-2xl p-5 border-2 border-red-200 text-center">
                  <div className="text-3xl font-black text-red-600">
                    {todayFines.filter((f) => f.status === "unpaid").length}
                  </div>
                  <div className="text-red-700 font-semibold mt-1">Unpaid Today</div>
                </div>
                <div className="bg-emerald-50 rounded-2xl p-5 border-2 border-emerald-200 text-center">
                  <div className="text-3xl font-black text-emerald-600">
                    {todayFines.filter((f) => f.status === "paid").length}
                  </div>
                  <div className="text-emerald-700 font-semibold mt-1">Paid Today</div>
                </div>
              </div>
            </div>

            {/* Recent Unpaid Fines */}
            {unpaidFines.length > 0 && (
              <div className="bg-white rounded-3xl shadow-xl p-6 sm:p-8 border border-gray-100 card-hover">
                <h2 className="text-xl sm:text-2xl font-bold text-red-700 mb-6 flex items-center gap-3">
                  <span className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center text-xl animate-pulse-ring">🚨</span>
                  Pending Fines ({unpaidFines.length})
                </h2>
                <div className="space-y-3 stagger-children">
                  {unpaidFines.slice(0, 5).map((fine) => (
                    <FineRow key={fine.id} fine={fine} onPay={markPaid} onRemove={removeFine} />
                  ))}
                </div>
                {unpaidFines.length > 5 && (
                  <button
                    onClick={() => setActiveTab("fines")}
                    className="mt-4 text-red-600 font-semibold hover:text-red-700 hover:underline text-sm"
                  >
                    View all {unpaidFines.length} unpaid fines →
                  </button>
                )}
              </div>
            )}

            {/* No Data State */}
            {students.length === 0 && (
              <div className="bg-white rounded-3xl shadow-xl p-12 border border-gray-100 text-center">
                <div className="text-6xl mb-4 animate-float">🎓</div>
                <h3 className="text-xl font-bold text-gray-700 mb-2">Welcome to USWA Public School</h3>
                <p className="text-gray-500 mb-6">Start by adding students to the system</p>
                <button
                  onClick={() => setActiveTab("students")}
                  className="bg-gradient-to-r from-emerald-500 to-green-600 text-white font-bold px-8 py-3 rounded-xl shadow-lg hover:shadow-xl transition-all btn-press"
                >
                  👨‍🎓 Add Students
                </button>
              </div>
            )}
          </div>
        )}

        {/* ────────── STUDENTS TAB ────────── */}
        {activeTab === "students" && (
          <div className="space-y-6 animate-fade-in">
            {/* Add Student Form */}
            <div className="bg-white rounded-3xl shadow-xl p-6 sm:p-8 border border-gray-100">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-800 mb-6 flex items-center gap-3">
                <span className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center text-xl">➕</span>
                Add New Student
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-600 mb-2">
                    Student Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={sName}
                    onChange={(e) => setSName(e.target.value)}
                    onKeyPress={(e) => e.key === "Enter" && addStudent()}
                    placeholder="e.g., Ahmed Ali"
                    className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-600 mb-2">
                    Class <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={sClass}
                    onChange={(e) => setSClass(e.target.value)}
                    onKeyPress={(e) => e.key === "Enter" && addStudent()}
                    placeholder="e.g., 5th, 8th, 10th"
                    className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-600 mb-2">
                    Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={sDate}
                    onChange={(e) => setSDate(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 transition-all"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    onClick={addStudent}
                    className="w-full bg-gradient-to-r from-emerald-500 to-green-600 text-white font-bold px-6 py-3 rounded-xl shadow-lg hover:shadow-xl transition-all btn-press"
                  >
                    ➕ Add Student
                  </button>
                </div>
              </div>
            </div>

            {/* Search & Filter */}
            <div className="bg-white rounded-3xl shadow-xl p-4 sm:p-6 border border-gray-100">
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="🔍 Search students by name..."
                  className="flex-1 px-4 py-3 rounded-xl border-2 border-gray-200 transition-all"
                />
                <select
                  value={filterClass}
                  onChange={(e) => setFilterClass(e.target.value)}
                  className="px-4 py-3 rounded-xl border-2 border-gray-200 transition-all bg-white min-w-[160px]"
                >
                  <option value="all">All Classes</option>
                  {classList.map((cls) => (
                    <option key={cls} value={cls}>
                      Class {cls}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Students Table */}
            <div className="bg-white rounded-3xl shadow-xl p-6 sm:p-8 border border-gray-100">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-800 mb-6 flex items-center justify-between">
                <span className="flex items-center gap-3">
                  <span className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center text-xl">👨‍🎓</span>
                  Students List
                </span>
                <span className="text-sm bg-blue-100 text-blue-700 px-4 py-1.5 rounded-full font-semibold">
                  {filteredStudents.length} / {students.length}
                </span>
              </h2>

              {filteredStudents.length === 0 ? (
                <EmptyState
                  icon="📭"
                  title="No students found"
                  subtitle={students.length === 0 ? "Add students using the form above" : "Try changing your search filter"}
                />
              ) : (
                <div className="table-container">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-gradient-to-r from-emerald-50 to-green-50">
                        <th className="px-4 py-3.5 text-left text-emerald-700 font-bold text-sm rounded-l-xl">#</th>
                        <th className="px-4 py-3.5 text-left text-emerald-700 font-bold text-sm">Name</th>
                        <th className="px-4 py-3.5 text-left text-emerald-700 font-bold text-sm">Class</th>
                        <th className="px-4 py-3.5 text-left text-emerald-700 font-bold text-sm">Date Added</th>
                        <th className="px-4 py-3.5 text-left text-emerald-700 font-bold text-sm">Status</th>
                        <th className="px-4 py-3.5 text-right text-emerald-700 font-bold text-sm rounded-r-xl">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredStudents.map((student, i) => {
                        const studentUnpaid = fines.filter(
                          (f) => f.studentId === student.id && f.status === "unpaid"
                        );
                        return (
                          <tr
                            key={student.id}
                            className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors"
                          >
                            <td className="px-4 py-3.5 text-gray-400 font-semibold text-sm">{i + 1}</td>
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-2">
                                <div className="w-8 h-8 bg-gradient-to-br from-emerald-400 to-green-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
                                  {student.name.charAt(0).toUpperCase()}
                                </div>
                                <span className="font-semibold text-gray-800">{student.name}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3.5">
                              <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-lg text-sm font-semibold">
                                {student.className}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-gray-500 text-sm">📅 {student.dateAdded}</td>
                            <td className="px-4 py-3.5">
                              {studentUnpaid.length > 0 ? (
                                <span className="bg-red-100 text-red-700 px-3 py-1 rounded-lg text-xs font-bold">
                                  {studentUnpaid.length} unpaid
                                </span>
                              ) : (
                                <span className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-lg text-xs font-bold">
                                  ✅ Clear
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              <button
                                onClick={() => removeStudent(student.id)}
                                className="bg-red-50 hover:bg-red-100 text-red-600 px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors border border-red-200"
                              >
                                🗑️ Remove
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ────────── FINES TAB ────────── */}
        {activeTab === "fines" && (
          <div className="space-y-6 animate-fade-in">
            {/* Add Fine Form */}
            <div className="bg-gradient-to-br from-red-50 via-rose-50 to-orange-50 rounded-3xl shadow-xl p-6 sm:p-8 border-2 border-red-200">
              <h2 className="text-xl sm:text-2xl font-bold text-red-800 mb-6 flex items-center gap-3">
                <span className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center text-xl">⚠️</span>
                Charge Fine — Late Arrival
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-600 mb-2">
                    Select Student <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={fStudent}
                    onChange={(e) => setFStudent(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 transition-all bg-white"
                  >
                    <option value="">-- Select Student --</option>
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} (Class: {s.className})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-600 mb-2">Fine Amount (Rs.)</label>
                  <input
                    type="number"
                    value={fAmount}
                    onChange={(e) => setFAmount(e.target.value)}
                    placeholder="50"
                    className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-600 mb-2">Fine Date</label>
                  <input
                    type="date"
                    value={fDate}
                    onChange={(e) => setFDate(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 transition-all"
                  />
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1">
                  <label className="block text-sm font-semibold text-gray-600 mb-2">Reason</label>
                  <input
                    type="text"
                    value={fReason}
                    onChange={(e) => setFReason(e.target.value)}
                    placeholder="Late arrival after 8:40 AM"
                    className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 transition-all"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    onClick={addFine}
                    className="w-full sm:w-auto bg-gradient-to-r from-red-500 to-rose-600 text-white font-bold px-8 py-3 rounded-xl shadow-lg hover:shadow-xl transition-all btn-press flex items-center gap-2"
                  >
                    <span>⚠️</span> Charge Fine
                  </button>
                </div>
              </div>
            </div>

            {/* Unpaid Fines List */}
            <div className="bg-white rounded-3xl shadow-xl p-6 sm:p-8 border border-gray-100">
              <h2 className="text-xl sm:text-2xl font-bold text-red-700 mb-6 flex items-center justify-between">
                <span className="flex items-center gap-3">
                  <span className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center text-xl">🚨</span>
                  Unpaid Fines
                </span>
                <span className="text-sm bg-red-100 text-red-700 px-4 py-1.5 rounded-full font-semibold">
                  {unpaidFines.length} fines | Rs.{totalUnpaid}
                </span>
              </h2>

              {unpaidFines.length === 0 ? (
                <EmptyState
                  icon="🎉"
                  title="No unpaid fines!"
                  subtitle="All students are clear"
                />
              ) : (
                <div className="space-y-3 stagger-children">
                  {unpaidFines.map((fine) => (
                    <FineRow key={fine.id} fine={fine} onPay={markPaid} onRemove={removeFine} />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ────────── PAID TAB ────────── */}
        {activeTab === "paid" && (
          <div className="space-y-6 animate-fade-in">
            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 stagger-children">
              <div className="bg-gradient-to-br from-emerald-500 to-green-600 rounded-3xl p-6 text-white shadow-xl card-hover">
                <div className="text-5xl mb-3">✅</div>
                <div className="text-4xl font-black">{paidFines.length}</div>
                <div className="text-emerald-100 font-semibold mt-1">Total Paid Fines</div>
              </div>
              <div className="bg-gradient-to-br from-teal-500 to-emerald-600 rounded-3xl p-6 text-white shadow-xl card-hover">
                <div className="text-5xl mb-3">💰</div>
                <div className="text-4xl font-black">Rs.{totalPaid}</div>
                <div className="text-teal-100 font-semibold mt-1">Total Amount Collected</div>
              </div>
            </div>

            {/* Date-wise Summary */}
            {paidByDate.length > 0 && (
              <div className="bg-white rounded-3xl shadow-xl p-6 sm:p-8 border border-gray-100">
                <h2 className="text-xl sm:text-2xl font-bold text-gray-800 mb-6 flex items-center gap-3">
                  <span className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center text-xl">📊</span>
                  Date-wise Collection
                </h2>
                <div className="space-y-3 stagger-children">
                  {paidByDate.map(([date, data]) => (
                    <div
                      key={date}
                      className="flex items-center justify-between bg-gradient-to-r from-gray-50 to-emerald-50 rounded-xl px-5 py-4 border border-gray-100"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-xl">📅</span>
                        <span className="font-semibold text-gray-700">{date}</span>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-sm text-gray-500 bg-gray-100 px-3 py-1 rounded-lg">
                          {data.count} payments
                        </span>
                        <span className="bg-emerald-100 text-emerald-700 font-bold px-4 py-1.5 rounded-lg">
                          Rs.{data.total}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Paid Fines List */}
            <div className="bg-white rounded-3xl shadow-xl p-6 sm:p-8 border border-gray-100">
              <h2 className="text-xl sm:text-2xl font-bold text-emerald-700 mb-6 flex items-center justify-between">
                <span className="flex items-center gap-3">
                  <span className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center text-xl">💰</span>
                  Payment History
                </span>
                <span className="text-sm bg-emerald-100 text-emerald-700 px-4 py-1.5 rounded-full font-semibold">
                  {paidFines.length} payments
                </span>
              </h2>

              {paidFines.length === 0 ? (
                <EmptyState
                  icon="📭"
                  title="No payments yet"
                  subtitle="Paid fines will appear here"
                />
              ) : (
                <div className="space-y-3 stagger-children">
                  {paidFines.map((fine) => (
                    <div
                      key={fine.id}
                      className="flex flex-col sm:flex-row items-start sm:items-center justify-between bg-emerald-50 rounded-2xl p-4 border border-emerald-200 gap-3"
                    >
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className="font-bold text-gray-800 text-lg">{fine.studentName}</span>
                          <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded text-xs font-semibold">
                            Class {fine.className}
                          </span>
                          <span className="bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded text-xs font-bold">
                            ✅ PAID
                          </span>
                        </div>
                        <p className="text-sm text-gray-500">
                          📅 Fine: {fine.date} | Paid: {fine.paidDate || fine.date} | 📝 {fine.reason}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="bg-emerald-100 text-emerald-700 font-bold px-4 py-2 rounded-xl text-lg">
                          Rs.{fine.amount}
                        </span>
                        <button
                          onClick={() => markUnpaid(fine.id)}
                          className="bg-orange-100 hover:bg-orange-200 text-orange-700 px-3 py-2 rounded-xl font-semibold transition-colors text-sm border border-orange-200"
                          title="Revert to unpaid"
                        >
                          ↩️
                        </button>
                        <button
                          onClick={() => removeFine(fine.id)}
                          className="bg-gray-100 hover:bg-gray-200 text-gray-600 px-3 py-2 rounded-xl font-semibold transition-colors text-sm border border-gray-200"
                        >
                          🗑️
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* ═══════════ FOOTER ═══════════ */}
      <footer className="bg-gradient-to-br from-emerald-700 via-green-700 to-teal-800 text-white mt-auto no-print">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="text-center">
            <div className="flex items-center justify-center gap-3 mb-3">
              <span className="text-3xl">🏫</span>
              <h3 className="text-2xl font-black">USWA PUBLIC SCHOOL</h3>
              <span className="text-3xl">🏫</span>
            </div>
            <p className="text-emerald-200 text-sm mb-4">Student Fine Management System</p>
            <div className="flex flex-wrap justify-center gap-4 mb-4">
              {["Saqib", "Mukkaram", "Ayan"].map((name) => (
                <span key={name} className="text-yellow-300 text-sm font-medium">
                  👨‍💼 {name}
                </span>
              ))}
            </div>
            <div className="w-24 h-0.5 bg-emerald-500 mx-auto mb-4 rounded-full" />
            <p className="text-emerald-300/60 text-xs">© 2025 Uswa Public School — All Rights Reserved</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

/* ═══════════════════════════════════════════════════ */
/*                SUB-COMPONENTS                       */
/* ═══════════════════════════════════════════════════ */

function StatCard({
  icon,
  label,
  value,
  gradient,
}: {
  icon: string;
  label: string;
  value: string | number;
  gradient: string;
}) {
  return (
    <div
      className={`bg-gradient-to-br ${gradient} rounded-2xl sm:rounded-3xl p-5 sm:p-6 text-white shadow-xl card-hover`}
    >
      <div className="text-3xl sm:text-4xl mb-2">{icon}</div>
      <div className="text-2xl sm:text-3xl font-black">{value}</div>
      <div className="text-white/80 font-medium text-sm mt-1">{label}</div>
    </div>
  );
}

function FineRow({
  fine,
  onPay,
  onRemove,
}: {
  fine: Fine;
  onPay: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between bg-red-50 rounded-2xl p-4 border border-red-200 gap-3">
      <div className="flex-1">
        <div className="flex flex-wrap items-center gap-2 mb-1">
          <span className="font-bold text-gray-800 text-lg">{fine.studentName}</span>
          <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded text-xs font-semibold">
            Class {fine.className}
          </span>
        </div>
        <p className="text-sm text-gray-500">📅 {fine.date} | 📝 {fine.reason}</p>
      </div>
      <div className="flex items-center gap-2">
        <span className="bg-red-100 text-red-700 font-bold px-4 py-2 rounded-xl text-lg">
          Rs.{fine.amount}
        </span>
        <button
          onClick={() => onPay(fine.id)}
          className="bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-2 rounded-xl font-bold transition-colors shadow-md btn-press"
        >
          ✅ Pay
        </button>
        <button
          onClick={() => onRemove(fine.id)}
          className="bg-gray-200 hover:bg-gray-300 text-gray-600 px-3 py-2 rounded-xl font-semibold transition-colors btn-press"
        >
          🗑️
        </button>
      </div>
    </div>
  );
}

function EmptyState({
  icon,
  title,
  subtitle,
}: {
  icon: string;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="text-center py-16">
      <div className="text-6xl mb-4 animate-float">{icon}</div>
      <p className="text-gray-600 text-lg font-semibold">{title}</p>
      <p className="text-gray-400 text-sm mt-1">{subtitle}</p>
    </div>
  );
}

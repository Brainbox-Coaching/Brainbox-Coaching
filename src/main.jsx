
import React, { useEffect, useState } from "react";
import logo from "./Brain_Box_logo_round.png";
import { createRoot } from "react-dom/client";
import { createClient } from "@supabase/supabase-js";
import "./style.css";

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);

const blue = "#1765b0";
const field = {
  width: "100%", boxSizing: "border-box", padding: 12,
  marginBottom: 12, border: "1px solid #d5deea",
  borderRadius: 8, fontSize: 15
};
const primary = {
  background: blue, color: "white", border: 0,
  padding: "11px 17px", borderRadius: 8, cursor: "pointer"
};
const panel = {
  background: "white", padding: 20, borderRadius: 14,
  border: "1px solid #e5eaf2", marginBottom: 18
};

const printHeading = {
  background: "#eaf2fc",
  color: "#102e59",
  padding: "6px 9px",
  margin: "10px 0 6px",
  fontSize: 12,
  borderLeft: "3px solid #1765b0"
};

const printGrid = {
  display: "grid",
  gridTemplateColumns: "1fr 1fr",
  gap: "3px 14px",
  marginBottom: 8
};

const printCell = {
  border: "1px solid #cbd9eb",
  padding: 7,
  fontSize: 10
};

const emptyAdmission = {
  full_name: "",
  date_of_birth: "",
  gender: "",
  father_name: "",
  mother_name: "",
  guardian_name: "",
  guardian_relation: "",
  phone: "",
  student_phone: "",
  email: "",
  address: "",
  class_name: "",
  batch_preference: "",
  previous_institution: "",
  admission_fee: "",
  monthly_fee: "",
  payment_method: "direct",
  payment_number: "",
  transaction_id: "",
  payment_amount: ""
};


const emptyStudent = {
  full_name: "",
  guardian_name: "",
  guardian_phone: "",
  student_phone: "",
  address: "",
  email: "",
  monthly_fee: "",
  batch_id: "",
  admission_date: new Date().toISOString().slice(0, 10),
  status: "active",
  user_id: ""
};

function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [page, setPage] = useState("Home");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [mode, setMode] = useState("login");

  const [applications, setApplications] = useState([]);
  const [selectedApplicationToPrint, setSelectedApplicationToPrint] = useState(null);
  const [results, setResults] = useState([]);
  const [users, setUsers] = useState([]);

  const [students, setStudents] = useState([]);
  const [batches, setBatches] = useState([]);
  const [studentForm, setStudentForm] = useState(emptyStudent);
  const [editingStudent, setEditingStudent] = useState(null);
  const [showStudentForm, setShowStudentForm] = useState(false);

  const [form, setForm] = useState(emptyAdmission);
  const [paymentSettings, setPaymentSettings] = useState({
  bkash_number: "",
  nagad_number: ""
});
  const [photo, setPhoto] = useState(null);

  const isAdmin = ["super_admin", "admin"].includes(profile?.role);

  async function loadProfile(id) {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      setMessage(error.message);
      return;
    }
    setProfile(data);
  }

  useEffect(() => {
    loadPaymentSettings();
    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      const current = data.session?.user || null;
      setUser(current);
      if (current) loadProfile(current.id);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        const current = session?.user || null;
        setUser(current);
        setProfile(null);
        if (current) {
          setTimeout(() => loadProfile(current.id), 0);
        }
      }
    );

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function login(e) {
    e.preventDefault();
    setBusy(true);
    setMessage("");

    const { error } = await supabase.auth.signInWithPassword({
      email, password
    });

    setBusy(false);
    if (error) setMessage(error.message);
    else {
      setMessage("লগইন সফল হয়েছে।");
      setPage("Dashboard");
    }
  }

  async function register(e) {
    e.preventDefault();
    setBusy(true);
    setMessage("");

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } }
    });

    setBusy(false);

    if (error) {
      setMessage(error.message);
    } else if (!data.session) {
      setMessage("রেজিস্ট্রেশন হয়েছে। ইমেইল যাচাই করে লগইন করুন।");
      setMode("login");
    } else {
      setMessage("অ্যাকাউন্ট তৈরি হয়েছে।");
    }
  }

  async function logout() {
    await supabase.auth.signOut();
    setPage("Home");
    setMessage("লগআউট হয়েছে।");
  }

  async function submitAdmission(e) {
    e.preventDefault();
    setBusy(true);
    setMessage("");

    try {
      let photoPath = null;

      if (photo) {
        if (!user) {
          throw new Error("ছবি আপলোড করতে আগে লগইন করুন।");
        }

        const ext = photo.name.split(".").pop().toLowerCase();
        const path = `${user.id}/${Date.now()}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from("student-photos")
          .upload(path, photo, { upsert: false });

        if (uploadError) throw uploadError;
        photoPath = path;
      }

      const payload = {
  ...form,
  email: form.email?.trim() || user?.email || null,
  monthly_fee: Number(form.monthly_fee || 0),
  admission_fee: Number(form.admission_fee || 0),
  payment_amount: Number(form.payment_amount || 0),
  payment_status:
    form.payment_method === "direct" ? "pending" :
    form.transaction_id ? "submitted" : "pending",
  ...(photoPath ? { photo_url: photoPath } : {})
};

      const { data: application, error } = await supabase
  .from("admission_applications")
  .insert(payload)
  .select("id, application_no")
  .single();

if (error) throw error;

setMessage(
  `আবেদন সফলভাবে জমা হয়েছে। Application ID: ${
    application.application_no || application.id
  }`
);

setForm(emptyAdmission);
setPhoto(null);
setPhoto(null);
    } catch (err) {
      setMessage("সমস্যা হয়েছে: " + err.message);
    }

    setBusy(false);
  }

  async function loadApplications() {
    setBusy(true);
    const { data, error } = await supabase
      .from("admission_applications")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) setMessage(error.message);
    else setApplications(data || []);
    setBusy(false);
  }
async function loadPaymentSettings() {
  const { data, error } = await supabase
    .from("payment_settings")
    .select("bkash_number, nagad_number")
    .eq("id", 1)
    .single();

  if (!error && data) {
    setPaymentSettings(data);
  }
}
  async function savePaymentSettings() {
  const { error } = await supabase
    .from("payment_settings")
    .update({
      bkash_number: paymentSettings.bkash_number,
      nagad_number: paymentSettings.nagad_number,
      updated_at: new Date().toISOString()
    })
    .eq("id", 1);

  if (error) {
    setMessage("সমস্যা: " + error.message);
  } else {
    setMessage("bKash ও Nagad নম্বর সংরক্ষণ হয়েছে।");
  }
}
  async function updateApplication(id, status) {
  try {
    if (status === "approved") {
      // আবেদনটির তথ্য সংগ্রহ
      const { data: app, error: fetchError } = await supabase
        .from("admission_applications")
        .select("*")
        .eq("id", id)
        .single();

      if (fetchError) throw fetchError;

      // আগে থেকেই যুক্ত হয়েছে কি না পরীক্ষা
      if (app.student_code) {
        setMessage("এই শিক্ষার্থী ইতোমধ্যে ভর্তি হয়েছে।");
        return;
      }

      // পছন্দের ব্যাচ খোঁজা
      let batchId = null;

      if (app.batch_preference) {
        const { data: batch } = await supabase
          .from("batches")
          .select("id")
          .eq("name", app.batch_preference)
          .maybeSingle();

        batchId = batch?.id || null;
      }

      // Students টেবিলে যুক্ত করা
      const { data: student, error: studentError } = await supabase
        .from("students")
        .insert({
          full_name: app.full_name,
          guardian_name: app.guardian_name,
          guardian_phone: app.phone,
          student_phone: app.student_phone || null,
          address: app.address,
          email: app.email,
          monthly_fee: app.monthly_fee || 0,
          batch_id: batchId
        })
        .select("id, student_code")
        .single();

      if (studentError) throw studentError;

      // আবেদন Approved এবং Student Code সংরক্ষণ
      const { error: updateError } = await supabase
        .from("admission_applications")
        .update({
          status: "approved",
          student_code: student.student_code
        })
        .eq("id", id);

      if (updateError) throw updateError;

      setMessage("ভর্তি অনুমোদিত! Student Code: " + student.student_code);

    } else {
      const { error } = await supabase
        .from("admission_applications")
        .update({ status })
        .eq("id", id);

      if (error) throw error;

      setMessage("আবেদনের অবস্থা পরিবর্তন হয়েছে।");
    }

    loadApplications();

  } catch (err) {
    setMessage("সমস্যা হয়েছে: " + err.message);
  }
}

  async function loadUsers() {
    setBusy(true);
    const { data, error } = await supabase
      .from("profiles")
      .select("id, full_name, role")
      .order("full_name");

    if (error) setMessage(error.message);
    else setUsers(data || []);
    setBusy(false);
  }

  async function loadResults() {
    if (!profile?.student_id) {
      setMessage("তোমার Student ID এখনো অ্যাকাউন্টের সঙ্গে যুক্ত হয়নি।");
      return;
    }

    const { data, error } = await supabase
      .from("results")
      .select("*")
      .eq("student_id", profile.student_id)
      .eq("is_published", true)
      .order("created_at", { ascending: false });

    if (error) setMessage(error.message);
    else setResults(data || []);
  }

  // STUDENT MANAGEMENT

  async function loadBatches() {
    const { data, error } = await supabase
      .from("batches")
      .select("id, name")
      .order("name");

    if (error) {
      setMessage("Batch লোড করা যায়নি: " + error.message);
    } else {
      setBatches(data || []);
    }
  }

  async function loadStudents() {
    setBusy(true);

    const { data, error } = await supabase
      .from("students")
      .select("*")
      .order("full_name");

    if (error) {
      setMessage("Students লোড করা যায়নি: " + error.message);
    } else {
      setStudents(data || []);
    }

    setBusy(false);
  }

  function openNewStudent() {
    setEditingStudent(null);
    setStudentForm(emptyStudent);
    setShowStudentForm(true);
    setMessage("");
  }

  function editStudent(student) {
    setEditingStudent(student.id);

    setStudentForm({
      full_name: student.full_name || "",
      guardian_name: student.guardian_name || "",
      guardian_phone: student.guardian_phone || "",
      student_phone: student.student_phone || "",
      address: student.address || "",
      email: student.email || "",
      monthly_fee: student.monthly_fee ?? "",
      batch_id: student.batch_id || "",
      admission_date: student.admission_date || "",
      status: student.status || "active",
      user_id: student.user_id || ""
    });

    setShowStudentForm(true);
    setMessage("");
  }

  async function saveStudent(e) {
    e.preventDefault();
    setBusy(true);
    setMessage("");

    try {
      const payload = {
        full_name: studentForm.full_name.trim(),
        guardian_name: studentForm.guardian_name.trim() || null,
        guardian_phone: studentForm.guardian_phone.trim() || null,
        student_phone: studentForm.student_phone.trim() || null,
        address: studentForm.address.trim() || null,
        email: studentForm.email.trim() || null,
        monthly_fee: Number(studentForm.monthly_fee || 0),
        batch_id: studentForm.batch_id || null,
        admission_date: studentForm.admission_date || null,
        status: studentForm.status,
        user_id: studentForm.user_id || null
      };

      let query;

      if (editingStudent) {
        query = await supabase
          .from("students")
          .update(payload)
          .eq("id", editingStudent);
      } else {
        query = await supabase
          .from("students")
          .insert(payload);
      }

      if (query.error) throw query.error;

      setMessage(
        editingStudent
          ? "শিক্ষার্থীর তথ্য আপডেট হয়েছে।"
          : "নতুন শিক্ষার্থী যোগ হয়েছে। Student Code স্বয়ংক্রিয়ভাবে তৈরি হয়েছে।"
      );

      setShowStudentForm(false);
      setEditingStudent(null);
      setStudentForm(emptyStudent);
      await loadStudents();
    } catch (err) {
      setMessage("সমস্যা হয়েছে: " + err.message);
    }

    setBusy(false);
  }

  async function changeStudentStatus(student, status) {
    setBusy(true);

    const { error } = await supabase
      .from("students")
      .update({ status })
      .eq("id", student.id);

    if (error) {
      setMessage(error.message);
    } else {
      setMessage("শিক্ষার্থীর অবস্থা পরিবর্তন হয়েছে।");
      await loadStudents();
    }

    setBusy(false);
  }

  function go(name) {
    setPage(name);
    setMessage("");

    if (name === "Admissions List" && isAdmin) loadApplications();
    if (name === "User Management" && isAdmin) loadUsers();
    if (name === "Students" && isAdmin) {
      loadStudents();
      loadBatches();
    }
    if (name === "Batches" && isAdmin) loadBatches();
    if (name === "My Results") loadResults();
  }

  const input = (label, key, type = "text", required = true) => (
    <label style={{ display: "block", marginBottom: 5 }}>
      <span style={{ display: "block", marginBottom: 6 }}>{label}</span>
      <input
        style={field}
        type={type}
        required={required}
        value={form[key]}
        onChange={e => setForm({
          ...form, [key]: e.target.value
        })}
      />
    </label>
  );

  if (loading) {
    return <div style={{ padding: 40 }}>BRAINBOX Loading...</div>;
  }

  return (
    <div style={{
      minHeight: "100vh", background: "#f1f5fb",
      color: "#1e293b", fontFamily: "Arial, sans-serif"
    }}>
            <header style={{
        background: "#102e59",
        color: "white",
        padding: "18px 22px",
        textAlign: "center"
      }}>
        <img
          src={logo}
          alt="BRAINBOX Logo"
          style={{
            width: 100,
            height: 100,
            objectFit: "contain",
            marginBottom: 5
          }}
        />
        <h2 style={{ margin: 0, letterSpacing: 2 }}>BRAINBOX</h2>
        <div style={{ fontSize: 15, marginTop: 4 }}>
          An Innovative Learning Academy
        </div>
        <div style={{ fontSize: 11, marginTop: 3, color: "#d8e7fa" }}>
          (We Help You, You Help the Nation)
        </div>
      </header>
      <style>{`
  .print-only {
    display: none;
  }

  @media print {
    @page {
      size: A4 portrait;
      margin: 5mm;
    }

    body > #root > div > :not(.print-only) {
  display: none !important;
}

    .print-only,
    .print-only * {
      visibility: visible !important;
    }

    .print-only {
      display: block !important;
      position: static !important;
      break-inside: avoid !important;
page-break-inside: avoid !important;
      left: 0 !important;
      top: 0 !important;
      width: 100% !important;
      height: auto !important;
max-height: none !important;
overflow: hidden !important;
break-after: avoid !important;
page-break-after: avoid !important;
      background: white !important;
      color: #111 !important;
      z-index: 999999 !important;
    }
  }
`}</style>


{selectedApplicationToPrint && (
  <div className="print-only" style={{
    width: "100%",
    boxSizing: "border-box",
    padding: "12px",
    fontFamily: "Arial, sans-serif",
    fontSize: "11px",
    color: "#172b4d",
    lineHeight: 1.35
  }}>
    <div style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      gap: 12,
      borderBottom: "3px solid #1765b0",
      paddingBottom: 9
    }}>
      <img src={logo} alt="BRAINBOX" style={{
        width: 65, height: 65, objectFit: "contain"
      }} />
      <div style={{ textAlign: "center" }}>
        <h1 style={{
          margin: 0, fontSize: 25, letterSpacing: 3,
          color: "#102e59"
        }}>BRAINBOX</h1>
        <p style={{ margin: "3px 0", fontSize: 11 }}>
          An Innovative Learning Academy
        </p>
        <p style={{ margin: 0, fontSize: 9 }}>
          (We Help You, You Help the Nation)
        </p>
      </div>
    </div>

    <h2 style={{
      textAlign: "center",
      fontSize: 16,
      margin: "12px 0",
      color: "#102e59"
    }}>
      STUDENT ADMISSION FORM
    </h2>

    <div style={{
      display: "flex",
      justifyContent: "space-between",
      padding: "7px 10px",
      background: "#eaf2fc",
      border: "1px solid #cbd9eb",
      marginBottom: 10
    }}>
      <strong>Application ID: {selectedApplicationToPrint.application_no || selectedApplicationToPrint.id}</strong>
      <strong>Status: {selectedApplicationToPrint.status || "Pending"}</strong>
    </div>

    <h3 style={printHeading}>01. STUDENT INFORMATION</h3>
    <div style={printGrid}>
      <p><b>Student Name:</b> {selectedApplicationToPrint.full_name || "—"}</p>
      <p><b>Date of Birth:</b> {selectedApplicationToPrint.date_of_birth || "—"}</p>
      <p><b>Gender:</b> {selectedApplicationToPrint.gender || "—"}</p>
      <p><b>Class:</b> {selectedApplicationToPrint.class_name || "—"}</p>
      <p><b>Batch:</b> {selectedApplicationToPrint.batch_preference || "—"}</p>
      <p><b>Previous Institution:</b> {selectedApplicationToPrint.previous_institution || "—"}</p>
    </div>

    <h3 style={printHeading}>02. GUARDIAN INFORMATION</h3>
    <div style={printGrid}>
      <p><b>Father's Name:</b> {selectedApplicationToPrint.father_name || "—"}</p>
      <p><b>Mother's Name:</b> {selectedApplicationToPrint.mother_name || "—"}</p>
      <p><b>Guardian Name:</b> {selectedApplicationToPrint.guardian_name || "—"}</p>
      <p><b>Relation:</b> {selectedApplicationToPrint.guardian_relation || "—"}</p>
      <p><b>Guardian Phone:</b> {selectedApplicationToPrint.phone || "—"}</p>
      <p><b>Student Phone:</b> {selectedApplicationToPrint.student_phone || "—"}</p>
      <p><b>Email:</b> {selectedApplicationToPrint.email || "—"}</p>
      <p><b>Address:</b> {selectedApplicationToPrint.address || "—"}</p>
    </div>

    <h3 style={printHeading}>03. PAYMENT INFORMATION</h3>
    <table style={{
      width: "100%",
      borderCollapse: "collapse",
      marginBottom: 12
    }}>
      <tbody>
        <tr>
          <td style={printCell}><b>Admission Fee:</b> {selectedApplicationToPrint.admission_fee || 0} BDT</td>
          <td style={printCell}><b>Monthly Fee:</b> {selectedApplicationToPrint.monthly_fee || 0} BDT</td>
        </tr>
        <tr>
          <td style={printCell}><b>Payment Method:</b> {selectedApplicationToPrint.payment_method || "—"}</td>
          <td style={printCell}><b>Payment Amount:</b> {selectedApplicationToPrint.payment_amount || 0} BDT</td>
        </tr>
        <tr>
          <td style={printCell}><b>Sender Number:</b> {selectedApplicationToPrint.payment_number || "—"}</td>
          <td style={printCell}><b>Transaction ID:</b> {selectedApplicationToPrint.transaction_id || "—"}</td>
        </tr>
      </tbody>
    </table>

    <div style={{
      border: "1px solid #cbd9eb",
      padding: 8,
      marginTop: 8
    }}>
      <b>Payment Status:</b> {selectedApplicationToPrint.payment_status || "Pending"}
    </div>

    <div style={{
      display: "flex",
      justifyContent: "space-between",
      marginTop: 55,
      textAlign: "center"
    }}>
      <div>____________________<br />Applicant Signature</div>
      <div>____________________<br />Authorized Signature</div>
    </div>

    <p style={{
      textAlign: "center",
      borderTop: "1px solid #cbd9eb",
      paddingTop: 7,
      marginTop: 18,
      fontSize: 9
    }}>
      BRAINBOX — An Innovative Learning Academy
    </p>
  </div>
)}


      <nav style={{
        display: "flex", gap: 8, flexWrap: "wrap",
        background: "#173c6b", padding: 10
      }}>
        {["Home", "Admission"].map(x => (
          <button key={x} style={primary} onClick={() => go(x)}>
            {x}
          </button>
        ))}

        {user ? (
          <>
            <button style={primary} onClick={() => go("Dashboard")}>
              Dashboard
            </button>

            {isAdmin && (
              <>
                <button style={primary} onClick={() => go("User Management")}>
                  Users
                </button>
                <button style={primary} onClick={() => go("Admissions List")}>
                  Admissions
                </button>
                <button style={primary} onClick={() => go("Students")}>
                  Students
                </button>
                <button style={primary} onClick={() => go("Batches")}>
                  Batches
                </button>
                <button style={primary} onClick={() => go("Attendance")}>
                  Attendance
                </button>
                <button style={primary} onClick={() => go("Fees & Payments")}>
                  Fees & Payments
                </button>
                <button style={primary} onClick={() => go("Exams & Results")}>
                  Exams & Results
                </button>

                {profile?.role === "super_admin" && (
                  <button style={primary} onClick={() => go("Admin Management")}>
                    Admin Management
                  </button>
                )}
              </>
            )}

            {!isAdmin && (
              <button style={primary} onClick={() => go("My Results")}>
                My Results
              </button>
            )}

            <button style={primary} onClick={logout}>Logout</button>
          </>
        ) : (
          <button style={primary} onClick={() => go("Login")}>
            Login / Register
          </button>
        )}
      </nav>

      <main style={{
        maxWidth: 1050, margin: "auto", padding: 18
      }}>
        {message && (
          <div style={{
            ...panel, borderLeft: "4px solid " + blue,
            color: "#174b80"
          }}>
            {message}
          </div>
        )}

        {page === "Home" && (
          <>
            <section style={{
              ...panel, padding: 35,
              background: "linear-gradient(120deg,#fff,#e6f1ff)"
            }}>
              <h1 style={{ color: "#123b6a" }}>Welcome to BRAINBOX</h1>
              <h3>A Competitive Modern Coaching Center</h3>
              <p>We Help You, You Help the Nation</p>
              <button style={primary} onClick={() => go("Admission")}>
                Apply for Admission
              </button>
            </section>

            <section style={panel}>
              <h2>Our Services</h2>
              <p>Quality Education | Regular Assessment | Results</p>
              <p>Online Admission | Student Support</p>
            </section>
          </>
        )}

        {page === "Login" && (
          <section style={{ ...panel, maxWidth: 480, margin: "20px auto" }}>
            <h2>{mode === "login" ? "Login" : "Create Account"}</h2>

            <form onSubmit={mode === "login" ? login : register}>
              {mode === "register" && (
                <input
                  style={field}
                  placeholder="আপনার পূর্ণ নাম"
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  required
                />
              )}

              <input
                style={field}
                type="email"
                placeholder="Email Address"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
              />

              <input
                style={field}
                type="password"
                placeholder="Password (কমপক্ষে ৬ অক্ষর)"
                value={password}
                onChange={e => setPassword(e.target.value)}
                minLength={6}
                required
              />

              <button style={primary} disabled={busy}>
                {busy ? "Please wait..." :
                  mode === "login" ? "Login" : "Register"}
              </button>
            </form>

            <p>
              {mode === "login" ? "নতুন ব্যবহারকারী?" : "আগে অ্যাকাউন্ট আছে?"}
              <button
                style={{ ...primary, marginLeft: 8 }}
                onClick={() => setMode(
                  mode === "login" ? "register" : "login"
                )}
              >
                {mode === "login" ? "Register" : "Login"}
              </button>
            </p>
          </section>
        )}

        {page === "Admission" && (
  <section style={panel}>
    <h2>Online Student Admission</h2>
    <p>ভর্তির জন্য নিচের তথ্যগুলো পূরণ করুন।</p>

    <form onSubmit={submitAdmission}>
      {input("Student Name / শিক্ষার্থীর নাম", "full_name")}
      {input("Date of Birth / জন্মতারিখ", "date_of_birth", "date", false)}

      <label style={{ display: "block", marginBottom: 6 }}>
        Gender / লিঙ্গ
      </label>
      <select
        style={field}
        value={form.gender}
        onChange={e => setForm({ ...form, gender: e.target.value })}
      >
        <option value="">Select Gender</option>
        <option value="Male">Male</option>
        <option value="Female">Female</option>
        <option value="Other">Other</option>
      </select>

      {input("Father's Name / পিতার নাম", "father_name")}
      {input("Mother's Name / মাতার নাম", "mother_name")}
      {input("Guardian Name / অভিভাবকের নাম", "guardian_name")}
      {input("Guardian Relation / সম্পর্ক", "guardian_relation", "text", false)}
      {input("Guardian Mobile / অভিভাবকের মোবাইল", "phone", "tel")}
      {input("Student Mobile / শিক্ষার্থীর মোবাইল", "student_phone", "tel", false)}
      {input("Email Address", "email", "email", false)}
      {input("Address / ঠিকানা", "address")}
      {input("Class / শ্রেণি", "class_name")}
      {input("Preferred Batch / পছন্দের ব্যাচ", "batch_preference", "text", false)}
      {input("Previous Institution / পূর্ববর্তী প্রতিষ্ঠান", "previous_institution", "text", false)}
      {input("Admission Fee (BDT) / ভর্তি ফি", "admission_fee", "number", false)}
      {input("Monthly Fee (BDT) / মাসিক বেতন", "monthly_fee", "number", false)}

      <h3>Payment Information / পেমেন্ট তথ্য</h3>
<div style={{
  padding: 12,
  marginBottom: 12,
  background: "#eef5ff",
  borderRadius: 8
}}>
  <p> bKash Number: <strong>{paymentSettings.bkash_number || "Not set yet"}</strong></p>
  <p> Nagad Number: <strong>{paymentSettings.nagad_number || "Not set yet"}</strong></p>
</div>
      <label style={{ display: "block", marginBottom: 6 }}>
        Payment Method
      </label>
      <select
        style={field}
        value={form.payment_method}
        onChange={e => setForm({ ...form, payment_method: e.target.value })}
      >
        <option value="direct">Direct Cash</option>
        <option value="bkash">bKash</option>
        <option value="nagad">Nagad</option>
      </select>

      {form.payment_method !== "direct" && (
        <>
          {input("Sender Mobile Number / টাকা পাঠানোর নম্বর", "payment_number", "tel", false)}
          {input("Transaction ID / ট্রানজেকশন আইডি", "transaction_id", "text", false)}
        </>
      )}

      {input("Payment Amount (BDT)", "payment_amount", "number", false)}

      <h3>Student Photo / শিক্ষার্থীর ছবি</h3>
      <input
        style={field}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={e => setPhoto(e.target.files?.[0] || null)}
      />

      {!user && (
        <p style={{ color: "#a15c00" }}>
          ছবি আপলোড করতে আগে Login করুন। Login ছাড়াও আবেদন করা যাবে।
        </p>
      )}

      <button style={primary} disabled={busy}>
        {busy ? "Submitting..." : "Submit Admission Application"}
      </button>
    </form>
  </section>
)}

        {page === "Dashboard" && user && (
          <section style={panel}>
            <h2>Dashboard</h2>
            <p>Welcome, {profile?.full_name || user.email}</p>
            <p>Account: {profile?.role || "Loading..."}</p>

            {isAdmin ? (
              <>
                <h3>Administrator Panel</h3>
                <button style={primary} onClick={() => go("Admissions List")}>
                  View Admission Applications
                </button>
                <button
  style={primary}
  onClick={() => go("Admin Settings")}
>
  Admin Settings
</button>
              </>
            ) : (
              <p>তুমি একজন General User / Student হিসেবে লগইন করেছ।</p>
            )}
          </section>
        )}
        
{page === "Admin Settings" && isAdmin && (
  <section style={panel}>
    <h2>Admin Settings</h2>
    <h3>Payment Numbers</h3>

    <label style={{ display: "block", marginBottom: 6 }}>
      bKash Number
    </label>
    <input
      style={field}
      type="tel"
      placeholder="bKash Number"
      value={paymentSettings.bkash_number}
      onChange={e => setPaymentSettings({
        ...paymentSettings,
        bkash_number: e.target.value
      })}
    />

    <label style={{ display: "block", marginBottom: 6 }}>
      Nagad Number
    </label>
    <input
      style={field}
      type="tel"
      placeholder="Nagad Number"
      value={paymentSettings.nagad_number}
      onChange={e => setPaymentSettings({
        ...paymentSettings,
        nagad_number: e.target.value
      })}
    />

    <button
      style={primary}
      onClick={savePaymentSettings}
    >
      Save Payment Numbers
    </button>
  </section>
)}
        {page === "User Management" && isAdmin && (
          <section style={panel}>
            <h2>User Management</h2>
            <button style={primary} onClick={loadUsers}>
              Refresh Users
            </button>
            <h3>Total Registered Users: {users.length}</h3>

            {users.map(u => (
              <div key={u.id} style={{
                padding: 14, borderBottom: "1px solid #ddd"
              }}>
                <b>{u.full_name || "Unnamed User"}</b>
                <p>Role: {u.role || "user"}</p>
                <small>User ID: {u.id}</small>
              </div>
            ))}
          </section>
        )}

        {page === "Admissions List" && isAdmin && (
          <section style={panel}>
            <h2>Admission Applications</h2>
            <button style={primary} onClick={loadApplications}>
              Refresh
            </button>

            {applications.length === 0 && <p>কোনো আবেদন পাওয়া যায়নি।</p>}

            {applications.map(a => (
              <article key={a.id} style={{
                padding: 15, borderBottom: "1px solid #ddd"
              }}>
                <button
  style={primary}
  onClick={() => {
    setSelectedApplicationToPrint(a);
    setTimeout(() => window.print(), 300);
  }}
>
  Print / Download PDF
</button>
                <h3>{a.full_name}</h3>
                <p>Application: {a.application_no}</p>
                <p>Guardian: {a.guardian_name}</p>
                <p>Phone: {a.phone}</p>
                <p>Class: {a.class_name} | Batch: {a.batch_preference}</p>
                <p>Payment: {a.payment_method} | {a.payment_status}</p>
                <p>Status: {a.status}</p>

                {a.status === "pending" && (
                  <div style={{ display: "flex", gap: 8 }}>
                    <button
                      style={{ ...primary, background: "#16845b" }}
                      onClick={() => updateApplication(a.id, "approved")}
                    >
                      Approve
                    </button>
                    <button
                      style={{ ...primary, background: "#b42318" }}
                      onClick={() => updateApplication(a.id, "rejected")}
                    >
                      Reject
                    </button>
                  </div>
                )}
              </article>
            ))}
          </section>
        )}

        {/* STUDENTS PAGE */}
        {page === "Students" && isAdmin && (
          <section style={panel}>
            <h2>Student Management</h2>

            <div style={{
              display: "flex", gap: 10, flexWrap: "wrap",
              marginBottom: 18
            }}>
              <button style={primary} onClick={openNewStudent}>
                + Add New Student
              </button>
              <button style={primary} onClick={() => {
                loadStudents();
                loadBatches();
              }}>
                Refresh
              </button>
            </div>

            {showStudentForm && (
              <div style={{
                ...panel, background: "#f5f9ff",
                border: "1px solid #b9d4f2"
              }}>
                <h3>
                  {editingStudent ? "Edit Student" : "Add New Student"}
                </h3>

                <form onSubmit={saveStudent}>
                  <label>Student Name *</label>
                  <input
                    style={field}
                    value={studentForm.full_name}
                    onChange={e => setStudentForm({
                      ...studentForm, full_name: e.target.value
                    })}
                    required
                  />

                  <label>Guardian Name</label>
                  <input
                    style={field}
                    value={studentForm.guardian_name}
                    onChange={e => setStudentForm({
                      ...studentForm, guardian_name: e.target.value
                    })}
                  />

                  <label>Guardian Phone</label>
                  <input
                    style={field}
                    type="tel"
                    value={studentForm.guardian_phone}
                    onChange={e => setStudentForm({
                      ...studentForm, guardian_phone: e.target.value
                    })}
                  />

                  <label>Student Phone</label>
                  <input
                    style={field}
                    type="tel"
                    value={studentForm.student_phone}
                    onChange={e => setStudentForm({
                      ...studentForm, student_phone: e.target.value
                    })}
                  />

                  <label>Address</label>
                  <textarea
                    style={field}
                    rows="2"
                    value={studentForm.address}
                    onChange={e => setStudentForm({
                      ...studentForm, address: e.target.value
                    })}
                  />

                  <label>Email</label>
                  <input
                    style={field}
                    type="email"
                    value={studentForm.email}
                    onChange={e => setStudentForm({
                      ...studentForm, email: e.target.value
                    })}
                  />

                  <label>Batch</label>
                  <select
                    style={field}
                    value={studentForm.batch_id}
                    onChange={e => setStudentForm({
                      ...studentForm, batch_id: e.target.value
                    })}
                  >
                    <option value="">Select Batch</option>
                    {batches.map(b => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>

                  <label>Monthly Fee (BDT)</label>
                  <input
                    style={field}
                    type="number"
                    min="0"
                    value={studentForm.monthly_fee}
                    onChange={e => setStudentForm({
                      ...studentForm, monthly_fee: e.target.value
                    })}
                  />

                  <label>Admission Date</label>
                  <input
                    style={field}
                    type="date"
                    value={studentForm.admission_date}
                    onChange={e => setStudentForm({
                      ...studentForm, admission_date: e.target.value
                    })}
                  />

                  <label>Account User ID (Optional)</label>
                  <input
                    style={field}
                    value={studentForm.user_id}
                    onChange={e => setStudentForm({
                      ...studentForm, user_id: e.target.value
                    })}
                    placeholder="Supabase User UUID"
                  />

                  <label>Status</label>
                  <select
                    style={field}
                    value={studentForm.status}
                    onChange={e => setStudentForm({
                      ...studentForm, status: e.target.value
                    })}
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>

                  <div style={{
                    display: "flex", gap: 8, flexWrap: "wrap"
                  }}>
                    <button style={primary} disabled={busy}>
                      {busy ? "Saving..." : "Save Student"}
                    </button>
                    <button
                      type="button"
                      style={{ ...primary, background: "#64748b" }}
                      onClick={() => {
                        setShowStudentForm(false);
                        setEditingStudent(null);
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}

            <h3>Total Students: {students.length}</h3>

            {students.length === 0 && (
              <p>এখনো কোনো শিক্ষার্থী যোগ করা হয়নি।</p>
            )}

            {students.map(s => {
              const batch = batches.find(b => b.id === s.batch_id);

              return (
                <article key={s.id} style={{
                  padding: 15,
                  borderBottom: "1px solid #ddd",
                  marginBottom: 10
                }}>
                  <h3 style={{ marginBottom: 5 }}>{s.full_name}</h3>
                  <p>
                    <b>Student Code:</b> {s.student_code || "Not assigned"}
                  </p>
                  <p><b>Guardian:</b> {s.guardian_name || "—"}</p>
                  <p><b>Guardian Phone:</b> {s.guardian_phone || "—"}</p>
                  <p><b>Student Phone:</b> {s.student_phone || "—"}</p>
                  <p><b>Batch:</b> {batch?.name || "Not assigned"}</p>
                  <p><b>Monthly Fee:</b> ৳{s.monthly_fee || 0}</p>
                  <p>
                    <b>Status:</b>{" "}
                    {s.status === "inactive" ? "Inactive" : "Active"}
                  </p>

                  <div style={{
                    display: "flex", gap: 8, flexWrap: "wrap"
                  }}>
                    <button
                      style={primary}
                      onClick={() => editStudent(s)}
                    >
                      Edit
                    </button>

                    {s.status === "inactive" ? (
                      <button
                        style={{ ...primary, background: "#16845b" }}
                        onClick={() => changeStudentStatus(s, "active")}
                        disabled={busy}
                      >
                        Activate
                      </button>
                    ) : (
                      <button
                        style={{ ...primary, background: "#b42318" }}
                        onClick={() => changeStudentStatus(s, "inactive")}
                        disabled={busy}
                      >
                        Deactivate
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        )}

        {/* BATCHES PAGE */}
        {page === "Batches" && isAdmin && (
          <section style={panel}>
            <h2>Batches</h2>
            <button style={primary} onClick={loadBatches}>Refresh</button>

            {batches.length === 0 && <p>কোনো Batch পাওয়া যায়নি।</p>}

            {batches.map(b => (
              <div key={b.id} style={{
                padding: 14, borderBottom: "1px solid #ddd"
              }}>
                <b>{b.name}</b>
                <p><small>{b.id}</small></p>
              </div>
            ))}
          </section>
        )}

        {page === "My Results" && user && (
          <section style={panel}>
            <h2>My Published Results</h2>
            {results.length === 0 && <p>এখনো কোনো প্রকাশিত ফলাফল নেই।</p>}

            {results.map(r => (
              <div key={r.id} style={{
                padding: 12, borderBottom: "1px solid #ddd"
              }}>
                <b>{r.exam_name}</b>
                <p>{r.subject}: {r.marks} / {r.full_marks}</p>
              </div>
            ))}
          </section>
        )}

      </main>

      <footer style={{
        textAlign: "center", padding: 20, color: "#64748b"
      }}>
        © 2027 BRAINBOX Coaching Center
      </footer>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);

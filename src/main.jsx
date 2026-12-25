
import React, { useEffect, useState } from "react";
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
  const [results, setResults] = useState([]);
const [users, setUsers] = useState([]);
  const [form, setForm] = useState({
    full_name: "",
    guardian_name: "",
    phone: "",
    address: "",
    class_name: "",
    batch_preference: "",
    monthly_fee: "",
    payment_method: "direct",
    payment_number: "",
    transaction_id: "",
    payment_amount: ""
  });
  const [photo, setPhoto] = useState(null);
{page === "Admin Management" &&
 profile?.role === "super_admin" && (
  <section style={panel}>
    <h2>Admin Management</h2>

    <p>Super Admin: You</p>

    <p>
      Current Role: {profile.role}
    </p>

    <p>
      দ্বিতীয় Admin নিয়োগের ব্যবস্থা পরবর্তী ধাপে
      নিরাপদভাবে যুক্ত করা হবে।
    </p>
  </section>
)}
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
        email: user?.email || null,
        monthly_fee: Number(form.monthly_fee || 0),
        payment_amount: Number(form.payment_amount || 0),
        payment_status:
          form.payment_method === "direct" ? "pending" :
          form.transaction_id ? "submitted" : "pending",
        ...(photoPath ? { photo_url: photoPath } : {})
      };

      const { data, error } = await supabase
        .from("admission_applications")
        .insert(payload)
        .select("application_no")
        .single();

      if (error) throw error;

      setMessage(
        `আবেদন সফলভাবে জমা হয়েছে। আবেদন নম্বর: ${data.application_no}`
      );

      setForm({
        full_name: "", guardian_name: "", phone: "",
        address: "", class_name: "", batch_preference: "",
        monthly_fee: "", payment_method: "direct",
        payment_number: "", transaction_id: "",
        payment_amount: ""
      });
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

  async function updateApplication(id, status) {
    const { error } = await supabase
      .from("admission_applications")
      .update({ status })
      .eq("id", id);

    if (error) setMessage(error.message);
    else {
      setMessage("আবেদনের অবস্থা পরিবর্তন হয়েছে।");
      loadApplications();
    }
  }
async function loadUsers() {
  setBusy(true);

  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, role")
    .order("full_name");

  if (error) {
    setMessage(error.message);
  } else {
    setUsers(data || []);
  }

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

  function go(name) {
    setPage(name);
    setMessage("");
    if (name === "Admissions List" && isAdmin) loadApplications();
    if (name === "My Results") loadResults();
  }

  const input = (label, key, type = "text", required = true) => (
    <label style={{ display: "block", marginBottom: 5 }}>
      <span style={{ display: "block", marginBottom: 6 }}>
        {label}
      </span>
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
        background: "#102e59", color: "white",
        padding: "18px 22px"
      }}>
        <h2 style={{ margin: 0, letterSpacing: 2 }}>BRAINBOX</h2>
        <small>A Competitive Modern Coaching Center</small>
        <div style={{ marginTop: 7, fontSize: 12 }}>
          We Help You, You Help the Nation
        </div>
      </header>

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
    <button style={primary} onClick={() => go("Dashboard")}>
      Admin Dashboard
    </button>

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
              <h1 style={{ color: "#123b6a" }}>
                Welcome to BRAINBOX
              </h1>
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
              {input("Student Name", "full_name")}
              {input("Guardian Name", "guardian_name")}
              {input("Mobile Number", "phone", "tel")}
              {input("Address", "address")}
              {input("Class", "class_name")}
              {input("Preferred Batch", "batch_preference", "text", false)}
              {input("Monthly Fee (BDT)", "monthly_fee", "number", false)}

              <label style={{ display: "block", marginBottom: 6 }}>
                Payment Method
              </label>
              <select
                style={field}
                value={form.payment_method}
                onChange={e => setForm({
                  ...form, payment_method: e.target.value
                })}
              >
                <option value="direct">Direct Cash</option>
                <option value="bkash">bKash</option>
                <option value="nagad">Nagad</option>
              </select>

              {form.payment_method !== "direct" && (
                <>
                  {input("Sender Mobile Number", "payment_number", "tel", false)}
                  {input("Transaction ID", "transaction_id", "text", false)}
                </>
              )}

              {input("Payment Amount (BDT)", "payment_amount", "number", false)}

              <label style={{ display: "block", marginBottom: 6 }}>
                Student Photo (Optional)
              </label>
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
              </>
            ) : (
              <p>তুমি একজন General User / Student হিসেবে লগইন করেছ।</p>
            )}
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
        padding: 14,
        borderBottom: "1px solid #ddd"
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
        © 2026 BRAINBOX Coaching Center
      </footer>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);

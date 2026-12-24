
import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

function App() {
  const [page, setPage] = useState("home");
  const [students, setStudents] = useState([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [cls, setCls] = useState("");

  function register(e) {
    e.preventDefault();
    setStudents([...students, { name, phone, cls }]);
    setName("");
    setPhone("");
    setCls("");
    alert("ভর্তির আবেদন গ্রহণ করা হয়েছে!");
  }

  return (
    <div className="app">
      <header>
        <h1>BRAINBOX</h1>
        <p>A Competitive Modern Coaching Center</p>
        <b>We Help You, You Help the Nation</b>
      </header>

      <nav>
        <button onClick={() => setPage("home")}>Home</button>
        <button onClick={() => setPage("admission")}>Admission</button>
        <button onClick={() => setPage("admin")}>Admin</button>
      </nav>

      {page === "home" && (
        <main>
          <h2>Welcome to BRAINBOX</h2>
          <p>আপনার সন্তানের সুন্দর ভবিষ্যৎ গড়তে আমরা প্রতিশ্রুতিবদ্ধ।</p>
          <button onClick={() => setPage("admission")}>
            Apply for Admission
          </button>
        </main>
      )}

      {page === "admission" && (
        <main>
          <h2>Student Admission Form</h2>
          <form onSubmit={register}>
            <input
              placeholder="শিক্ষার্থীর নাম"
              value={name}
              onChange={e => setName(e.target.value)}
              required
            />
            <input
              placeholder="মোবাইল নম্বর"
              value={phone}
              onChange={e => setPhone(e.target.value)}
              required
            />
            <input
              placeholder="শ্রেণি"
              value={cls}
              onChange={e => setCls(e.target.value)}
              required
            />
            <button type="submit">Submit Application</button>
          </form>
        </main>
      )}

      {page === "admin" && (
        <main>
          <h2>Admin Dashboard</h2>
          <h3>মোট আবেদন: {students.length}</h3>
          {students.map((s, i) => (
            <div key={i} className="student">
              <b>{s.name}</b>
              <p>মোবাইল: {s.phone}</p>
              <p>শ্রেণি: {s.cls}</p>
              <p>অবস্থা: আবেদন জমা হয়েছে</p>
            </div>
          ))}
        </main>
      )}

      <footer>
        © 2026 BRAINBOX Coaching Center
      </footer>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);

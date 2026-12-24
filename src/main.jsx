
import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

const menu = [
  ["Dashboard", "▦"],
  ["Students", "♙"],
  ["Admissions", "✚"],
  ["Batches", "▤"],
  ["Attendance", "✓"],
  ["Fees & Payments", "৳"],
  ["Exams & Results", "★"]
];

function App() {
  const [page, setPage] = useState("Dashboard");
  const [students, setStudents] = useState([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [cls, setCls] = useState("");

  const card = (title, value, color) => (
    <div style={{
      background: "white", padding: 20, borderRadius: 14,
      border: "1px solid #e5eaf2", minWidth: 120, flex: 1
    }}>
      <div style={{color:"#64748b",fontSize:13}}>{title}</div>
      <h2 style={{color:color,margin:"12px 0 0"}}>{value}</h2>
    </div>
  );

  function addStudent(e) {
    e.preventDefault();
    setStudents([...students, {name, phone, cls}]);
    setName("");
    setPhone("");
    setCls("");
    alert("আবেদন গ্রহণ করা হয়েছে");
  }

  return (
    <div style={{
      minHeight:"100vh", background:"#f1f5fb",
      fontFamily:"Arial, sans-serif", color:"#1e293b"
    }}>
      <div style={{
        background:"#102e59",color:"white",padding:"18px 22px"
      }}>
        <h2 style={{margin:0,letterSpacing:2}}>BRAINBOX</h2>
        <small>A Competitive Modern Coaching Center</small>
      </div>

      <div style={{display:"flex",minHeight:"90vh"}}>
        <aside style={{
          width:190,background:"#173c6b",padding:12,
          flexShrink:0
        }}>
          <p style={{color:"#bcd1ed",fontSize:12}}>MAIN MENU</p>
          {menu.map(([label,icon]) => (
            <button key={label} onClick={()=>setPage(label)}
              style={{
                display:"block",width:"100%",padding:12,
                marginBottom:7,border:0,borderRadius:8,
                textAlign:"left",cursor:"pointer",
                color:"white",
                background:page===label?"#3479c5":"transparent"
              }}>
              {icon}　{label}
            </button>
          ))}
        </aside>

        <main style={{padding:20,flex:1,minWidth:0}}>
          <h2>{page}</h2>
          <p style={{color:"#64748b"}}>
            Welcome to BRAINBOX Management System
          </p>

          {page==="Dashboard" && (
            <>
              <div style={{display:"flex",gap:12,flexWrap:"wrap"}}>
                {card("Total Students",students.length,"#1765b0")}
                {card("Active Batches","0","#16845b")}
                {card("Pending Fees","0","#d97706")}
                {card("New Applications",students.length,"#8b5cf6")}
              </div>
              <div style={{
                background:"white",padding:20,borderRadius:14,
                marginTop:20
              }}>
                <h3>Welcome to BRAINBOX</h3>
                <p>We Help You, You Help the Nation</p>
                <button onClick={()=>setPage("Admissions")}
                  style={{background:"#1765b0",color:"white",
                  border:0,padding:12,borderRadius:8}}>
                  New Admission
                </button>
              </div>
            </>
          )}

          {page==="Admissions" && (
            <div style={{background:"white",padding:20,borderRadius:12}}>
              <h3>Student Admission Form</h3>
              <form onSubmit={addStudent}>
                <input required placeholder="Student Name"
                  value={name} onChange={e=>setName(e.target.value)}
                  style={field}/>
                <input required placeholder="Mobile Number"
                  value={phone} onChange={e=>setPhone(e.target.value)}
                  style={field}/>
                <input required placeholder="Class"
                  value={cls} onChange={e=>setCls(e.target.value)}
                  style={field}/>
                <button style={primary}>Submit Application</button>
              </form>
            </div>
          )}

          {page==="Students" && (
            <div style={{background:"white",padding:15,borderRadius:12}}>
              <h3>Student List</h3>
              {students.length===0?"No students added yet":
                students.map((s,i)=>(
                  <div key={i} style={{padding:12,borderBottom:"1px solid #ddd"}}>
                    <b>{s.name}</b>
                    <p>{s.phone} | Class: {s.cls}</p>
                  </div>
                ))
              }
            </div>
          )}

          {page!=="Dashboard" && page!=="Admissions" &&
           page!=="Students" && (
            <div style={{background:"white",padding:25,borderRadius:12}}>
              <h3>{page}</h3>
              <p>This module is ready for the next development step.</p>
            </div>
          )}
        </main>
      </div>
      <footer style={{textAlign:"center",padding:15,color:"#64748b"}}>
        © 2026 BRAINBOX Coaching Center
      </footer>
    </div>
  );
}

const field = {
  display:"block",width:"100%",boxSizing:"border-box",
  padding:13,marginBottom:12,border:"1px solid #cbd5e1",
  borderRadius:8,fontSize:15
};

const primary = {
  background:"#1765b0",color:"white",padding:13,
  border:0,borderRadius:8,cursor:"pointer"
};

createRoot(document.getElementById("root")).render(<App />);

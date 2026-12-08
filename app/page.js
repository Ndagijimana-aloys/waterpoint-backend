"use client";
import { useEffect, useState } from "react";
import { supabase } from "../utils/supabase";
import { useRouter } from "next/navigation";

export default function Home() {
  const [points, setPoints] = useState([]);
  const [faults, setFaults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [user, setUser] = useState(null);
  const router = useRouter();

  // UI STATE
  const [darkMode, setDarkMode] = useState(false);
  const [role, setRole] = useState("resident");
  const [searchTerm, setSearchTerm] = useState("");
  const [activityLog, setActivityLog] = useState([]);

  // Form state
  const [selectedPoint, setSelectedPoint] = useState("");
  const [description, setDescription] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newSector, setNewSector] = useState("");

  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push("/login");
      } else {
        setUser(session.user);
        fetchData();
        addLog("User logged in successfully.");
      }
    };
    checkUser();
  }, [router]);

  const addLog = (msg) => {
    const time = new Date().toLocaleTimeString();
    setActivityLog(prev => [`[${time}] ${msg}`, ...prev].slice(0, 5)); // Keep last 5 logs
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const resPoints = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/points/`);
      if (!resPoints.ok) throw new Error("Failed to fetch data");
      const dataPoints = await resPoints.json();
      setPoints(dataPoints);

      const resFaults = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/faults/`);
      if (resFaults.ok) {
        const dataFaults = await resFaults.json();
        setFaults(dataFaults);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleReportFault = async (e) => {
    e.preventDefault();
    setMessage("");
    setIsSubmitting(true);

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/report-fault/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          point_id: parseInt(selectedPoint),
          description: description,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setMessage(`❌ Error: ${data.error}`);
        addLog(`Failed to report fault: ${data.error}`);
      } else {
        setMessage("✅ Success! Fault reported.");
        const ptName = points.find(p => p.id === parseInt(selectedPoint))?.name || "Unknown";
        addLog(`Resident reported a fault at ${ptName}.`);
        setDescription("");
        setSelectedPoint("");
        fetchData();
      }
    } catch (err) {
      setMessage("❌ Something went wrong.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddPoint = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/points/add/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName, sector: newSector }),
      });
      if (res.ok) {
        addLog(`New water point added: ${newName} (${newSector}).`);
        setNewName("");
        setNewSector("");
        setShowAddForm(false);
        fetchData();
      } else {
        alert("Failed to add point");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleFixFault = async (pointId, pointName) => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/points/${pointId}/resolve/`, {
        method: "PUT",
      });
      if (res.ok) {
        addLog(`Technician fixed the pipe at ${pointName}.`);
        fetchData(); 
      } else {
        alert("Failed to fix the fault.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const downloadCSV = () => {
    const headers = ["Name", "Sector", "Status", "Current Fault"];
    const csvRows = points.map(point => {
      const fault = faults.find(f => f.point_id === point.id);
      const issue = fault ? `"${fault.description}"` : "None";
      return `"${point.name}","${point.sector}","${point.status}",${issue}`;
    });
    
    const csvContent = [headers.join(","), ...csvRows].join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "water_points_report.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addLog(`Exported data to CSV.`);
  };

  if (!user) {
    return (
      <div className={`min-h-screen flex justify-center items-center ${darkMode ? "bg-slate-900" : "bg-slate-200"}`}>
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const filteredPoints = points.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.sector.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <main className={`min-h-screen font-sans flex flex-col transition-colors duration-300 ${darkMode ? "bg-slate-900 text-slate-100 selection:bg-blue-900" : "bg-slate-200 text-slate-800 selection:bg-blue-200"}`}>
      
      {/* Navigation Bar */}
      <nav className="bg-slate-950 shadow-md relative z-50">
        <div className="max-w-6xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 p-2 rounded-lg text-white font-bold text-xl shadow-md">💧</div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white">
              WaterPoint <span className="text-blue-400">System</span>
            </h1>
          </div>
          
          <div className="flex items-center gap-6">
             
             <button onClick={() => setDarkMode(!darkMode)} className="text-2xl hover:scale-110 transition">
               {darkMode ? "☀️" : "🌙"}
             </button>

             <div className={`rounded-lg p-1 flex text-sm font-semibold ${darkMode ? "bg-slate-800" : "bg-slate-700"}`}>
                <button 
                  onClick={() => setRole("resident")}
                  className={`px-3 py-1 rounded-md transition ${role === "resident" ? "bg-blue-600 text-white shadow" : "text-slate-300 hover:text-white"}`}
                >
                  Resident
                </button>
                <button 
                  onClick={() => setRole("technician")}
                  className={`px-3 py-1 rounded-md transition ${role === "technician" ? "bg-emerald-600 text-white shadow" : "text-slate-300 hover:text-white"}`}
                >
                  Technician
                </button>
             </div>

             <div className="relative group">
                <button className="flex items-center gap-2 focus:outline-none">
                  <div className="bg-blue-500 hover:bg-blue-400 transition text-white w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg border-2 border-slate-700 shadow-sm">
                    {user.email.charAt(0).toUpperCase()}
                  </div>
                </button>
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-slate-200 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 transform origin-top-right scale-95 group-hover:scale-100">
                  <div className="p-4 border-b border-slate-100">
                    <p className="text-xs text-slate-500 uppercase font-bold tracking-wider mb-1">Logged in as</p>
                    <p className="text-sm font-semibold text-slate-800 truncate">{user.email}</p>
                  </div>
                  <div className="p-2">
                    <button onClick={handleLogout} className="w-full text-left px-4 py-2 text-sm text-rose-600 hover:bg-rose-50 rounded-lg font-semibold transition">
                      Sign out
                    </button>
                  </div>
                </div>
             </div>
          </div>
        </div>
      </nav>

      <div className="flex-grow max-w-6xl w-full mx-auto p-6 md:p-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          <div className="lg:col-span-7">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-6 gap-4">
              <h2 className="text-xl font-bold">Live Status Board</h2>
              
              <div className="flex items-center gap-2 w-full md:w-auto">
                <input 
                  type="text" 
                  placeholder="🔍 Search name or sector..." 
                  className={`border px-4 py-2 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-full md:w-64 shadow-sm transition-colors ${darkMode ? "bg-slate-800 border-slate-700 text-white placeholder-slate-400" : "bg-white border-slate-300 text-slate-800"}`}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                <button onClick={downloadCSV} className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-bold transition shadow-sm active:scale-95 whitespace-nowrap">
                  📥 CSV
                </button>
              </div>
            </div>
            
            {loading && (
              <div className={`flex justify-center items-center h-40 rounded-2xl shadow-sm border transition-colors ${darkMode ? "bg-slate-800 border-slate-700" : "bg-white border-slate-300"}`}>
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              </div>
            )}
            
            {error && <div className="bg-red-50 text-red-600 p-4 rounded-xl border border-red-200">Error: {error}</div>}

            <div className="grid gap-4">
              {filteredPoints.length === 0 && !loading && (
                <div className={`text-center py-10 rounded-2xl border border-dashed transition-colors ${darkMode ? "text-slate-400 bg-slate-800 border-slate-700" : "text-slate-500 bg-white border-slate-300"}`}>
                  No water points found matching "{searchTerm}"
                </div>
              )}
              
              {filteredPoints.map((point) => {
                const activeFault = faults.find(f => f.point_id === point.id);
                
                return (
                  <div key={point.id} className={`p-5 rounded-2xl shadow-sm border hover:shadow-lg transition-all duration-300 flex flex-col justify-between ${darkMode ? "bg-slate-800 border-slate-700" : "bg-white border-slate-300"}`}>
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-bold text-lg">{point.name}</h3>
                        <p className={`text-sm flex items-center gap-1 mt-1 ${darkMode ? "text-slate-400" : "text-slate-500"}`}>📍 {point.sector} Sector</p>
                      </div>
                      <span className={`px-4 py-1.5 rounded-full text-xs font-bold tracking-wider uppercase shadow-sm ${point.status === "working" ? "bg-emerald-100 text-emerald-700 border border-emerald-300" : "bg-rose-100 text-rose-700 border border-rose-300"}`}>
                        {point.status}
                      </span>
                    </div>
                    
                    {point.status === "broken" && activeFault && (
                      <div className={`mt-4 border p-3 rounded-lg text-sm flex justify-between items-center ${darkMode ? "bg-rose-950/50 border-rose-900 text-rose-200" : "bg-rose-50 border-rose-200 text-rose-800"}`}>
                        <div>
                          <strong>Issue:</strong> {activeFault.description}
                        </div>
                        
                        {role === "technician" && (
                          <button onClick={() => handleFixFault(point.id, point.name)} className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-xs font-bold shadow-sm transition active:scale-95 ml-4 shrink-0">
                            🔧 Fix Pipe
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className={`p-6 md:p-8 rounded-2xl shadow-lg border sticky top-6 transition-colors ${darkMode ? "bg-slate-800 border-slate-700" : "bg-white border-slate-300"}`}>
              
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold">Report a Fault</h2>
                <button onClick={() => setShowAddForm(!showAddForm)} className={`text-sm font-semibold px-3 py-1 rounded-lg border transition ${darkMode ? "bg-slate-700 border-slate-600 hover:bg-slate-600 text-slate-200" : "bg-slate-100 border-slate-300 hover:bg-slate-200 text-slate-700"}`}>
                  {showAddForm ? "Cancel" : "+ Add New Point"}
                </button>
              </div>

              {showAddForm ? (
                <form onSubmit={handleAddPoint} className={`space-y-4 mb-6 p-4 border rounded-xl ${darkMode ? "bg-slate-900/50 border-blue-900" : "bg-blue-50 border-blue-200"}`}>
                  <h3 className={`font-bold text-sm mb-2 ${darkMode ? "text-blue-400" : "text-blue-800"}`}>Add a New Water Point</h3>
                  <input type="text" required placeholder="Point Name" className={`w-full border p-2 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${darkMode ? "bg-slate-800 border-slate-700 text-white" : "bg-white border-slate-300"}`} value={newName} onChange={(e) => setNewName(e.target.value)} />
                  <input type="text" required placeholder="Sector" className={`w-full border p-2 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${darkMode ? "bg-slate-800 border-slate-700 text-white" : "bg-white border-slate-300"}`} value={newSector} onChange={(e) => setNewSector(e.target.value)} />
                  <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg text-sm font-bold shadow-sm transition">Save New Point</button>
                </form>
              ) : (
                <form onSubmit={handleReportFault} className="space-y-5">
                  <div>
                    <label className="block text-sm font-semibold mb-2">Select Water Point</label>
                    <select required className={`w-full border p-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all ${darkMode ? "bg-slate-900 border-slate-700 text-white" : "bg-slate-50 border-slate-300 text-slate-800"}`} value={selectedPoint} onChange={(e) => setSelectedPoint(e.target.value)}>
                      <option value="">-- Choose a water point --</option>
                      {points.map((p) => (
                        <option key={p.id} value={p.id}>{p.name} - {p.sector} Sector</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold mb-2">Fault Description</label>
                    <textarea required className={`w-full border p-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all resize-none ${darkMode ? "bg-slate-900 border-slate-700 text-white" : "bg-slate-50 border-slate-300 text-slate-800"}`} rows="4" placeholder="Describe the issue..." value={description} onChange={(e) => setDescription(e.target.value)}></textarea>
                  </div>
                  <button type="submit" disabled={isSubmitting} className={`w-full py-3.5 px-4 rounded-xl font-bold text-white transition-all shadow-md hover:shadow-lg ${isSubmitting ? "bg-slate-500 cursor-not-allowed" : "bg-blue-600 hover:bg-blue-700 active:scale-95"}`}>
                    {isSubmitting ? "Submitting..." : "Submit Report"}
                  </button>
                </form>
              )}

              {message && (
                <div className={`mt-6 p-4 rounded-xl text-sm font-medium border ${message.includes("❌") ? "bg-rose-50 text-rose-700 border-rose-200" : "bg-emerald-50 text-emerald-700 border-emerald-200"}`}>
                  {message}
                </div>
              )}
            </div>
          </div>

        </div>
      </div>

      {/* DATA SCIENCE & ANALYTICS SECTION */}
      <div className="max-w-6xl w-full mx-auto px-6 md:px-10 pb-8">
        
        {/* Analytics Metric */}
        <div className="bg-slate-800 text-white p-6 rounded-2xl shadow-lg mb-6 flex flex-col md:flex-row items-center justify-between border border-slate-700">
          <div>
            <h3 className="text-lg font-bold text-blue-400">Live System Analytics</h3>
            <p className="text-slate-300 text-sm mt-1">Real-time data processing of water infrastructure.</p>
          </div>
          <div className="flex gap-8 mt-4 md:mt-0">
            <div className="text-center">
              <p className="text-3xl font-extrabold text-emerald-400">
                {points.length > 0 ? Math.round(((points.length - points.filter(p => p.status === 'broken').length) / points.length) * 100) : 0}%
              </p>
              <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Operational Rate</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-extrabold text-rose-400">
                {points.filter(p => p.status === 'broken').length}
              </p>
              <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Active Faults</p>
            </div>
          </div>
        </div>

        {/* Future Scope Text */}
        <div className={`p-6 md:p-8 rounded-2xl shadow-sm border transition-colors ${darkMode ? "bg-slate-800 border-slate-700" : "bg-white border-slate-300"}`}>
          <h3 className="text-xl font-bold mb-3 flex items-center gap-2">
            🚀 Future Enhancements & Data Science Integration
          </h3>
          <p className={`text-sm leading-relaxed ${darkMode ? "text-slate-300" : "text-slate-600"}`}>
            While the current MVP successfully handles real-time reporting and fault tracking via Django, Next.js, and Supabase, the system is designed to scale. The data collected by the <code className={`px-1 rounded ${darkMode ? "bg-slate-900 text-blue-300" : "bg-slate-100 text-blue-600"}`}>faults</code> table serves as a foundation for <strong>Big Data analytics</strong> and <strong>Machine Learning</strong>. In the future, historical repair data can be fed into <strong>predictive ML models</strong> to forecast pipe failures before they happen, reducing water loss and saving municipality funds. Additionally, <strong>Natural Language Processing (NLP)</strong> can be used to automatically categorize user descriptions, and <strong>Big Data tools</strong> can analyze district-level failure rates to help the government prioritize infrastructure investments.
          </p>
        </div>
      </div>

      {/* SYSTEM ACTIVITY LOG */}
      <div className="max-w-6xl w-full mx-auto px-6 md:px-10 pb-8">
        <div className={`p-6 rounded-2xl shadow-lg border transition-colors ${darkMode ? "bg-slate-800 border-slate-700" : "bg-white border-slate-300"}`}>
          <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
            📊 System Activity Log
          </h3>
          <div className={`space-y-2 text-sm font-mono p-4 rounded-xl max-h-48 overflow-y-auto ${darkMode ? "bg-slate-900 text-slate-300" : "bg-slate-50 text-slate-600"}`}>
            {activityLog.length === 0 ? (
              <p className="text-slate-500">No activity yet. Try reporting a fault!</p>
            ) : (
              activityLog.map((log, i) => (
                <p key={i} className={`border-b pb-1 last:border-0 ${darkMode ? "border-slate-700" : "border-slate-200"}`}>
                  {log}
                </p>
              ))
            )}
          </div>
        </div>
      </div>

      <footer className="bg-slate-950 py-6 mt-auto">
        <div className="max-w-6xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center text-slate-400 text-sm">
          <p className="mb-2 md:mb-0">&copy; {new Date().getFullYear()} WaterPoint System. All rights reserved.</p>
          <div className="text-center md:text-right">
            <p className="font-semibold text-slate-200">Aloys NDAGIJIMANA</p>
            <p>Reg No: 223017789</p>
            <p className="text-blue-400">School of Business</p>
          </div>
        </div>
      </footer>
    </main>
  );
}
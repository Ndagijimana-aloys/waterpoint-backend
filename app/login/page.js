"use client";
import { useState } from "react";
import { supabase } from "../../utils/supabase";
import { useRouter } from "next/navigation";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLogin, setIsLogin] = useState(true); // Toggle between Login and Signup
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleAuth = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    if (isLogin) {
      // Log In
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setMessage(`❌ ${error.message}`);
      else router.push("/"); // Go to dashboard on success
    } else {
      // Sign Up
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) setMessage(`❌ ${error.message}`);
      else setMessage("✅ Check your email for the confirmation link!");
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-slate-200 flex items-center justify-center p-4">
      <div className="bg-white p-8 rounded-2xl shadow-xl border border-slate-300 w-full max-w-md">
        
        {/* Header Section */}
        <div className="text-center mb-8">
          <div className="bg-blue-600 w-12 h-12 rounded-lg text-white font-bold text-2xl flex items-center justify-center mx-auto mb-4 shadow-md">
            💧
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            {isLogin ? "Welcome Back" : "Create an Account"}
          </h1>
          <p className="text-slate-500 mt-2">WaterPoint Management System</p>
        </div>

        {/* Form Section */}
        <form onSubmit={handleAuth} className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Email Address</label>
            <input
              type="email"
              required
              className="w-full bg-slate-50 border border-slate-300 p-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-slate-800"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Password</label>
            <input
              type="password"
              required
              className="w-full bg-slate-50 border border-slate-300 p-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-slate-800"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 transition-all shadow-md active:scale-95"
          >
            {loading ? "Processing..." : isLogin ? "Log In" : "Sign Up"}
          </button>
        </form>

        {/* Message Section */}
        {message && (
          <div className={`mt-4 p-3 rounded-xl text-sm font-medium ${message.includes("❌") ? "bg-red-50 text-red-700 border border-red-200" : "bg-green-50 text-green-700 border border-green-200"}`}>
            {message}
          </div>
        )}

        {/* Toggle Section */}
        <div className="mt-6 text-center">
          <button
            onClick={() => setIsLogin(!isLogin)}
            className="text-blue-600 font-semibold hover:underline text-sm"
          >
            {isLogin ? "Don't have an account? Sign up" : "Already have an account? Log in"}
          </button>
        </div>

      </div>
    </div>
  );
}
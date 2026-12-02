"use client";
import { signIn } from "next-auth/react";
import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";

export default function Login() {
  const [email, setEmail] = useState("ali@shewa.com");
  const [password, setPassword] = useState("Ali12345");
  const router = useRouter();

  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const res = await signIn("credentials", { email, password, redirect: false });
    if (res?.ok) router.push("/admin");
    else alert("Incorrect Email or Password");
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#111", padding: 16 }}>
      <form onSubmit={login} style={{ background: "#fff", padding: 28, borderRadius: 16, width: 340, display: "flex", flexDirection: "column", gap: 12 }}>
        <h2 style={{ textAlign: "center", margin: 0 }}>ALI IMPORTED SHOES<br /><small style={{ fontWeight: "normal", color: "#666" }}>Admin Login</small></h2>
        <input value={email} onChange={e => setEmail(e.target.value)} placeholder="Email" style={{ padding: 12, borderRadius: 10, border: "1px solid #ddd" }} />
        <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" style={{ padding: 12, borderRadius: 10, border: "1px solid #ddd" }} />
        <button style={{ background: "#111", color: "#fff", padding: 12, borderRadius: 10, fontWeight: "bold", cursor: "pointer" }}>Login →</button>
        <a href="/" style={{ textAlign: "center", fontSize: 13, color: "#666" }}>← Back to Website</a>
      </form>
    </div>
  );
}
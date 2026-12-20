"use client";
import { useState } from "react";
export default function Login() {
  const [signup, set] = useState(false),
    [message, say] = useState("");
  return (
    <main className="panel">
      <a href="/" className="brand">
        ✧ EverMoment
      </a>
      <h2>{signup ? "Create account" : "Welcome back"}</h2>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const data = Object.fromEntries(new FormData(e.currentTarget));
          const res = await fetch(
            "/api/auth/sign-" + (signup ? "up" : "in") + "/email",
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(data),
            },
          );
          if (res.ok && (await res.json()).token) location.assign("/dashboard");
          else
            say(
              res.ok
                ? "Check your email to verify your account."
                : "Check your details and try again.",
            );
        }}
      >
        {signup && (
          <label>
            Name
            <input name="name" required />
          </label>
        )}
        <label>
          Email
          <input name="email" type="email" required />
        </label>
        <label>
          Password
          <input name="password" type="password" minLength={10} required />
        </label>
        <button>{signup ? "Sign up" : "Sign in"}</button>
        <p role="status">{message}</p>
      </form>
      <button className="link" onClick={() => set(!signup)}>
        {signup ? "Already registered? Sign in" : "Create an account"}
      </button>
    </main>
  );
}

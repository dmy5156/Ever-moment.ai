"use client";
import { useState } from "react";
export default function Unlock() {
  const [invalid, set] = useState(false);
  return (
    <main className="panel">
      <h2>Private invitation</h2>
      <button
        onClick={async () => {
          const token = location.hash.slice(1);
          history.replaceState(null, "", "/unlock");
          const r = await fetch("/api/v1/access/redeem", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ token }),
          });
          if (!r.ok) {
            set(true);
            return;
          }
          location.replace("/i/" + (await r.json()).slug);
        }}
      >
        View invitation
      </button>
      {invalid && <p>This link is invalid or expired.</p>}
    </main>
  );
}

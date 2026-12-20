"use client";
import { useState } from "react";
export function RSVP({ slug, ceremony }: { slug: string; ceremony: string }) {
  const [status, set] = useState("");
  return (
    <section>
      <h3>Will you join us?</h3>
      {status === "Received" ? (
        "Thank you for responding."
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            set("Sending");
            const res = await fetch("/api/v1/rsvp", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                slug,
                ceremony,
                name: data.get("name"),
                count: Number(data.get("count")),
              }),
            }).catch(() => null);
            set(res?.ok ? "Received" : "Please check your name or try later.");
          }}
        >
          <label>
            Your name
            <input name="name" required maxLength={80} />
          </label>
          <label>
            Party size
            <select name="count" defaultValue="1">
              {Array.from({ length: 11 }, (_, i) => (
                <option value={i} key={i}>
                  {i || "Unable to attend"}
                </option>
              ))}
            </select>
          </label>
          <p>Only the host can see your response.</p>
          <button disabled={status === "Sending"}>Send RSVP</button>
          <p role="status">{status}</p>
        </form>
      )}
    </section>
  );
}
export function Guests({ id }: { id: string }) {
  const [rows, set] = useState<
    { name: string; count: number; ceremony: string }[]
  >([]);
  const endpoint = "/api/v1/guests?id=" + id;
  return (
    <details>
      <summary>Guest responses</summary>
      <button
        onClick={async () => {
          const r = await fetch(endpoint);
          if (r.ok) set(await r.json());
        }}
      >
        Refresh
      </button>
      {rows.map((a, i) => (
        <p key={i}>
          {a.ceremony} · {a.name} · {a.count || "Declined"}
        </p>
      ))}
      <a className="link" href={endpoint + "&csv"}>
        Download CSV
      </a>
      <button
        onClick={async () => {
          const res = await fetch("/api/v1/orders", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ projectId: id }),
          });
          if (!res.ok) {
            alert("Sandbox unavailable or order already processed.");
            return;
          }
          const { key, id: order_id } = await res.json();
          const script = document.createElement("script");
          script.src = "https://checkout.razorpay.com/v1/checkout.js";
          script.onload = () =>
            new (window as any).Razorpay({
              key,
              order_id,
              name: "EverMoment test",
              handler: () =>
                alert(
                  "Awaiting payment verification. Retry download after confirmation.",
                ),
            }).open();
          document.head.append(script);
        }}
      >
        Test CSV unlock · ₹49
      </button>
    </details>
  );
}

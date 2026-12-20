"use client";
import { useState } from "react";
export function Access({
  id,
  restricted,
  live,
}: {
  id: string;
  restricted: boolean;
  live: number | null;
}) {
  const [value, set] = useState("");
  async function act(action: string) {
    if (
      action !== "issue" &&
      !confirm("Existing invitation links will stop working. Continue?")
    )
      return;
    const r = await fetch("/api/v1/access", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action }),
    });
    if (!r.ok) {
      set("Unable to update access");
      return;
    }
    if (action === "issue")
      set(location.origin + "/unlock#" + (await r.json()).token);
    else location.reload();
  }
  return (
    <details>
      <summary>Access · {restricted ? "Private" : "Unlisted"}</summary>
      <button onClick={() => act(restricted ? "unlisted" : "private")}>
        {restricted ? "Switch to unlisted" : "Require a private link"}
      </button>
      {restricted && live && (
        <>
          <button onClick={() => act("issue")}>Create 7-day guest link</button>
          <button className="link" onClick={() => act("revoke")}>
            Revoke all links
          </button>
          {value && (
            <input
              aria-label="Guest link"
              readOnly
              onFocus={(a) => a.target.select()}
              value={value}
            />
          )}
        </>
      )}
    </details>
  );
}

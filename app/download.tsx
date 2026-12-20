"use client";
import { useState } from "react";
export default function Download(props: {
  projectId: string;
  revision: number;
  ceremony: string;
}) {
  const [status, set] = useState("");
  async function run(format: string) {
    set("Rendering…");
    try {
      const url = "/api/v1/exports",
        res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...props, format }),
        });
      if (!res.ok) throw Error();
      const { id } = await res.json();
      for (let n = 0; n < 60; n++) {
        await new Promise((r) => setTimeout(r, 1500));
        const file = await fetch(url + "?id=" + id);
        if (!file.ok) throw Error();
        if (file.status === 200) {
          const a = document.createElement("a");
          a.download = "invitation." + format;
          a.href = URL.createObjectURL(await file.blob());
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 10000);
          set("Downloaded");
          return;
        }
      }
      throw Error();
    } catch {
      set("Export unavailable. Check the worker or use local export.");
    }
  }
  return (
    <div className="row">
      {["png", "pdf"].map((f) => (
        <button
          key={f}
          disabled={status === "Rendering…"}
          onClick={() => run(f)}
        >
          Render v{props.revision} {f.toUpperCase()}
        </button>
      ))}
      <span role="status">{status}</span>
    </div>
  );
}

"use client";
export default function Logout() {
  return (
    <button
      onClick={async () => {
        await fetch("/api/auth/sign-out", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: "{}",
        });
        location.assign("/");
      }}
    >
      Sign out
    </button>
  );
}

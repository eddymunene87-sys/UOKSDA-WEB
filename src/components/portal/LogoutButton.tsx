
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type LogoutButtonProps = {
  variant?: "dark" | "light";
};

export default function LogoutButton({
  variant = "light",
}: LogoutButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogout() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
      });

      if (!response.ok) {
        throw new Error("Unable to log out. Please try again.");
      }

      router.replace("/portal/login");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred."
      );
      setLoading(false);
    }
  }

  const buttonStyle =
    variant === "dark"
      ? "border border-white/40 text-white hover:bg-white hover:text-[#243B5A]"
      : "bg-[#243B5A] text-white hover:bg-[#D99B16]";

  return (
    <div className="flex flex-col items-start gap-2">
      <button
        type="button"
        onClick={handleLogout}
        disabled={loading}
        className={`rounded-lg px-5 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${buttonStyle}`}
      >
        {loading ? "Logging out..." : "Logout"}
      </button>

      {error && (
        <p
          role="alert"
          className={`text-sm ${
            variant === "dark" ? "text-red-200" : "text-red-600"
          }`}
        >
          {error}
        </p>
      )}
    </div>
  );
}

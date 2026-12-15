
import Link from "next/link";

export default function AccessDeniedPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F4F6FA] px-5">
      <section className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <h1 className="text-2xl font-bold text-[#243B5A]">
          Portal access unavailable
        </h1>

        <p className="mt-4 leading-7 text-slate-600">
          Your account does not currently have an active
          leadership appointment or System Administrator
          authorization.
        </p>

        <Link
          href="/portal/login"
          className="mt-7 inline-flex rounded-lg bg-[#243B5A] px-6 py-3 font-semibold text-white transition hover:bg-[#1B2D45]"
        >
          Return to login
        </Link>
      </section>
    </main>
  );
}

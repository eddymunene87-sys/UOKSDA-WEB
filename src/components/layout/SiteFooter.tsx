
export default function SiteFooter() {
  return (
    <footer className="bg-[#243B5A] text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-14 md:grid-cols-3">

        <div>
          <h2 className="text-3xl font-extrabold">UOKSDA</h2>

          <p className="mt-3 text-sm text-slate-300">
            University of Kabianga Seventh-day Adventist Church.
          </p>

          <p className="mt-4 font-semibold text-[#F2B632]">
            Growing in Christ. Serving Together.
          </p>
        </div>

        <div>
          <h3 className="mb-4 text-lg font-bold">Quick Links</h3>

          <div className="flex flex-col gap-3 text-sm text-slate-300">
            <a href="/about">About Us</a>
            <a href="/ministries">Ministries</a>
            <a href="/events">Events</a>
            <a href="/contact">Contact Us</a>
          </div>
        </div>

        <div>
          <h3 className="mb-4 text-lg font-bold">Connect With Us</h3>

          <p className="text-sm text-slate-300">
            Join our community and stay connected with UOKSDA.
          </p>

          <a
            href="/contact"
            className="mt-5 inline-block rounded-full bg-[#F2B632] px-6 py-3 font-bold text-[#243B5A]"
          >
            Contact Us
          </a>
        </div>

      </div>

        <div className="border-t border-white/20 py-5 text-center text-sm text-slate-300">
        © 2026 UOKSDA. All Rights Reserved.
        </div>
    </footer>
  );
}

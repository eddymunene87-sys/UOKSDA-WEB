
"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";

const navigationLinks = [
  { name: "Home", href: "/" },
  { name: "About", href: "/about" },
  { name: "Ministries", href: "/ministries" },
  { name: "Events", href: "/events" },
  { name: "Resources", href: "/announcements" },
  { name: "Livestream", href: "/livestream" },
  { name: "Contact", href: "/contact" },
];

export default function SiteHeader() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b bg-white shadow-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        {/* CHURCH LOGO AND BRANDING */}
        <Link href="/" className="flex items-center gap-3">
          <img
            src="/sda logo.jpg"
            alt="Seventh-day Adventist Church logo"
            className="h-14 w-14 object-contain"
          />

          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#243B5A]">
              UOKSDA
            </h1>
            <p className="text-xs text-slate-500">
              University of Kabianga SDA Church
            </p>
            <p className="text-xs text-slate-500">
              Kericho County, Kenya
            </p>
          </div>
        </Link>

        {/* DESKTOP NAVIGATION */}
        <nav className="hidden items-center gap-8 text-sm font-semibold lg:flex">
          {navigationLinks.map((link) => (
            <Link
              key={link.name}
              href={link.href}
              className="transition hover:text-[#D99B16]"
            >
              {link.name}
            </Link>
          ))}
        </nav>

        {/* DESKTOP LEADERSHIP PORTAL */}
        <Link
          href="/portal/login"
          className="hidden rounded-full bg-[#F2B632] px-6 py-3 text-sm font-bold text-[#243B5A] transition hover:bg-[#DEA21C] md:block"
        >
          Leadership Portal
        </Link>

        {/* MOBILE MENU BUTTON */}
        <button
          type="button"
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          aria-label={
            isMenuOpen
              ? "Close navigation menu"
              : "Open navigation menu"
          }
          aria-expanded={isMenuOpen}
          aria-controls="mobile-navigation"
          className="rounded-lg p-2 text-[#243B5A] transition hover:bg-slate-100 lg:hidden"
        >
          {isMenuOpen ? <X size={27} /> : <Menu size={27} />}
        </button>
      </div>

      {/* MOBILE NAVIGATION */}
      {isMenuOpen && (
        <nav
          id="mobile-navigation"
          className="border-t border-slate-100 bg-white px-6 py-5 shadow-lg lg:hidden"
        >
          <div className="mx-auto flex max-w-7xl flex-col gap-1">
            {navigationLinks.map((link) => (
              <Link
                key={link.name}
                href={link.href}
                onClick={() => setIsMenuOpen(false)}
                className="rounded-lg px-4 py-3 font-semibold text-[#243B5A] transition hover:bg-[#F8F9FC] hover:text-[#D99B16]"
              >
                {link.name}
              </Link>
            ))}

            <Link
              href="/portal/login"
              onClick={() => setIsMenuOpen(false)}
              className="mt-3 rounded-full bg-[#F2B632] px-6 py-3 text-center font-bold text-[#243B5A] transition hover:bg-[#DEA21C]"
            >
              Leadership Portal
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}

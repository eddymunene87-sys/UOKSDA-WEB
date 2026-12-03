import SiteHeader from "@/components/layout/SiteHeader";
import {
  BookOpen,
  Heart,
  Eye,
  Church,
  MapPin,
  Users,
  ArrowRight,
} from "lucide-react";

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-[#F8F9FC] text-[#243B5A]">
      {/* NAVIGATION */}
      {/* REUSABLE SITE HEADER */}
      <SiteHeader />

      {/* PAGE HERO */}
      <section className="relative overflow-hidden bg-[#243B5A] py-24 text-white">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute -right-20 -top-20 h-96 w-96 rounded-full border-[40px] border-[#F2B632]" />
          <div className="absolute -bottom-40 -left-20 h-96 w-96 rounded-full border-[40px] border-white" />
        </div>

        <div className="relative mx-auto max-w-7xl px-6">
          <p className="font-bold uppercase tracking-[4px] text-[#F2B632]">
            Discover Our Church
          </p>

          <h1 className="mt-5 text-5xl font-extrabold md:text-6xl">
            About UOKSDA
          </h1>

          <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-200">
            Get to know our church, our story, our faith and
            our commitment to growing in Christ and serving together.
          </p>

          <p className="mt-8 text-sm text-slate-300">
            Home / About Us
          </p>
        </div>
      </section>

      {/* INTRODUCTION */}
      <section className="bg-white py-20">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 md:grid-cols-2">

          <div>
            <p className="font-bold uppercase tracking-widest text-[#D99B16]">
              Who We Are
            </p>

            <h2 className="mt-4 text-4xl font-extrabold">
              Welcome to UOKSDA
            </h2>

            <p className="mt-6 leading-8 text-slate-600">
              The University of Kabianga Seventh-day Adventist Church
              is a church community based at the University of Kabianga
              in Kericho County, Kenya.
            </p>

            <p className="mt-4 leading-8 text-slate-600">
              This section will introduce our church, its identity,
              activities, spiritual purpose and contribution to the
              university community.
            </p>

            <div className="mt-8 rounded-xl border-l-4 border-[#F2B632] bg-[#F8F9FC] p-5">
              <p className="font-semibold text-[#243B5A]">
                Growing in Christ. Serving Together.
              </p>
            </div>
          </div>

          <div className="flex h-[380px] items-center justify-center rounded-2xl bg-[#EDF2F9]">
            <div className="text-center">
              <Church size={65} className="mx-auto text-[#243B5A]" />
              <p className="mt-4 font-semibold">
                UOKSDA Church Photograph
              </p>
              <p className="mt-2 text-sm text-slate-500">
                Image placeholder
              </p>
            </div>
          </div>

        </div>
      </section>

      {/* OUR HISTORY */}
      <section className="py-20">
        <div className="mx-auto max-w-5xl px-6">

          <div className="mb-10 text-center">
            <BookOpen className="mx-auto text-[#D99B16]" size={42} />

            <p className="mt-4 font-bold uppercase tracking-widest text-[#D99B16]">
              Our Journey
            </p>

            <h2 className="mt-3 text-4xl font-extrabold">
              Our History
            </h2>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm md:p-12">
            <p className="text-lg leading-8 text-slate-600">
              The history of UOKSDA will be presented here.
              This section will document the establishment of the
              church, its early beginnings, important milestones,
              growth and the people who contributed to its development.
            </p>

            <div className="mt-8 rounded-xl bg-[#F8F9FC] p-6">
              <p className="font-bold text-[#243B5A]">
                History Content Pending
              </p>
              <p className="mt-2 text-sm leading-7 text-slate-500">
                Official historical information will be added
                after consultation with the church leadership.
              </p>
            </div>
          </div>

        </div>
      </section>

      {/* MISSION AND VISION */}
      <section className="bg-white py-20">
        <div className="mx-auto max-w-7xl px-6">

          <div className="mb-12 text-center">
            <p className="font-bold uppercase tracking-widest text-[#D99B16]">
              Our Purpose
            </p>

            <h2 className="mt-3 text-4xl font-extrabold">
              Our Mission and Vision
            </h2>
          </div>

          <div className="grid gap-8 md:grid-cols-2">

            {/* MISSION */}
            <article className="rounded-2xl bg-[#243B5A] p-9 text-white">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#F2B632] text-[#243B5A]">
                <Heart size={32} />
              </div>

              <h3 className="mt-7 text-3xl font-bold">
                Our Mission
              </h3>

              <p className="mt-5 leading-8 text-slate-200">
                Our official church mission statement will be
                published here.
              </p>

              <p className="mt-6 text-sm font-semibold text-[#F2B632]">
                Official statement pending approval.
              </p>
            </article>

            {/* VISION */}
            <article className="rounded-2xl border border-slate-100 bg-[#F8F9FC] p-9">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#F2B632] text-[#243B5A]">
                <Eye size={32} />
              </div>

              <h3 className="mt-7 text-3xl font-bold">
                Our Vision
              </h3>

              <p className="mt-5 leading-8 text-slate-600">
                Our official church vision statement will be
                published here.
              </p>

              <p className="mt-6 text-sm font-semibold text-[#D99B16]">
                Official statement pending approval.
              </p>
            </article>

          </div>
        </div>
      </section>

      {/* OUR FAITH */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-6">

          <div className="grid items-center gap-12 md:grid-cols-2">

            <div>
              <p className="font-bold uppercase tracking-widest text-[#D99B16]">
                Our Beliefs
              </p>

              <h2 className="mt-3 text-4xl font-extrabold">
                Our Faith and Identity
              </h2>

              <p className="mt-6 leading-8 text-slate-600">
                This section will introduce the Seventh-day Adventist
                faith, our biblical foundation and the beliefs that
                guide our church community.
              </p>

              <p className="mt-4 leading-8 text-slate-600">
                Official information about our beliefs and spiritual
                identity will be added here.
              </p>

              <a
                href="https://www.adventist.org/beliefs/"
                target="_blank"
                rel="noreferrer"
                className="mt-8 inline-flex items-center gap-2 font-bold text-[#D99B16]"
              >
                Explore Adventist Beliefs
                <ArrowRight size={18} />
              </a>
            </div>

            <div className="rounded-2xl bg-[#EDF2F9] p-10 text-center">
              <BookOpen size={65} className="mx-auto text-[#243B5A]" />

              <h3 className="mt-6 text-2xl font-bold">
                Faith. Fellowship. Service.
              </h3>

              <p className="mt-4 leading-7 text-slate-600">
                Learning, growing and serving through our
                shared Christian faith.
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* LOCATION */}
      <section className="bg-[#243B5A] py-20 text-white">
        <div className="mx-auto max-w-7xl px-6 text-center">

          <MapPin className="mx-auto text-[#F2B632]" size={45} />

          <p className="mt-5 font-bold uppercase tracking-widest text-[#F2B632]">
            Find Us
          </p>

          <h2 className="mt-3 text-4xl font-extrabold">
            Our Location
          </h2>

          <p className="mx-auto mt-5 max-w-xl leading-8 text-slate-200">
            University of Kabianga,
            Kericho County, Kenya.
          </p>

          <div className="mt-8">
            <a
              href="https://www.google.com/maps/search/?api=1&query=University+of+Kabianga%2C+Kenya"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#F2B632] px-8 py-4 font-bold text-[#243B5A] transition hover:bg-white"
            >
              View Location
              <MapPin size={18} />
            </a>
          </div>

        </div>
      </section>

    </main>
  );
}

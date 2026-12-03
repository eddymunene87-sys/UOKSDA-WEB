import SiteHeader from "@/components/layout/SiteHeader";
import {
  BookOpen,
  Users,
  Music,
  Heart,
  Baby,
  HandHeart,
  BriefcaseBusiness,
  Stethoscope,
  GraduationCap,
  MessageCircle,
  Church,
  ArrowRight,
  Sparkles,
} from "lucide-react";

const departments = [
  {
    name: "Sabbath School",
    description:
      "Promoting Bible study, spiritual growth, fellowship and Christian learning.",
    icon: BookOpen,
  },
  {
    name: "Personal Ministries",
    description:
      "Encouraging members to share the gospel and participate in community outreach.",
    icon: HandHeart,
  },
  {
    name: "Youth Ministries",
    description:
      "Supporting young people through spiritual development, leadership and service.",
    icon: Users,
  },
  {
    name: "Children's Ministries",
    description:
      "Helping children develop a strong foundation in Christian faith and values.",
    icon: Baby,
  },
  {
    name: "Women's Ministries",
    description:
      "Encouraging women through fellowship, spiritual development and service.",
    icon: Heart,
  },
  {
    name: "Family Ministries",
    description:
      "Strengthening relationships and promoting healthy Christian families.",
    icon: Users,
  },
  {
    name: "Health Ministries",
    description:
      "Promoting healthy living and wellbeing through health education and outreach.",
    icon: Stethoscope,
  },
  {
    name: "Stewardship Ministries",
    description:
      "Encouraging faithful management of time, talents, resources and responsibilities.",
    icon: BriefcaseBusiness,
  },
  {
    name: "Communication",
    description:
      "Sharing church information, announcements, media and important updates.",
    icon: MessageCircle,
  },
];

const ministryGroups = [
  {
    name: "Music Ministry",
    description:
      "Using music and worship to inspire, encourage and bring people closer to God.",
    icon: Music,
  },
  {
    name: "Community Outreach",
    description:
      "Serving the university and surrounding community through acts of kindness and support.",
    icon: HandHeart,
  },
  {
    name: "Education and Development",
    description:
      "Encouraging learning, personal development and responsible Christian leadership.",
    icon: GraduationCap,
  },
];

export default function MinistriesPage() {
  return (
    <main className="min-h-screen bg-[#F8F9FC] text-[#243B5A]">
      {/* NAVIGATION */}
      {/* REUSABLE SITE HEADER */}
      <SiteHeader />

      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-[#243B5A] py-24 text-white">
        <div className="absolute -right-20 -top-24 h-96 w-96 rounded-full border-[40px] border-white/10" />

        <div className="relative mx-auto max-w-7xl px-6">
          <p className="font-bold uppercase tracking-[4px] text-[#F2B632]">
            Serve Together
          </p>

          <h1 className="mt-5 text-5xl font-extrabold md:text-6xl">
            Departments & Ministries
          </h1>

          <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-200">
            Discover the different areas of service, fellowship and
            spiritual growth within the University of Kabianga
            Seventh-day Adventist Church.
          </p>

          <p className="mt-8 text-sm text-slate-300">
            Home / Departments & Ministries
          </p>
        </div>
      </section>

      {/* INTRODUCTION */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-5xl px-6 text-center">
          <Sparkles className="mx-auto text-[#D99B16]" size={40} />

          <h2 className="mt-5 text-3xl font-extrabold md:text-4xl">
            Growing Through Service
          </h2>

          <p className="mx-auto mt-6 max-w-3xl text-lg leading-8 text-slate-600">
            Every department and ministry contributes to the spiritual
            life and mission of our church. Through worship, fellowship,
            evangelism and community service, we create opportunities
            for people to discover their gifts and serve others.
          </p>
        </div>
      </section>

      {/* DEPARTMENTS */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-6">

          <div className="mb-12">
            <p className="font-bold uppercase tracking-widest text-[#D99B16]">
              Our Church Structure
            </p>

            <h2 className="mt-3 text-4xl font-extrabold">
              Church Departments
            </h2>

            <p className="mt-4 max-w-2xl leading-7 text-slate-500">
              Explore the departments that support church programmes,
              spiritual development and community engagement.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {departments.map((department) => {
              const Icon = department.icon;

              return (
                <article
                  key={department.name}
                  className="group rounded-2xl border border-slate-100 bg-white p-7 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#EDF2F9] text-[#243B5A] transition group-hover:bg-[#F2B632]">
                    <Icon size={30} />
                  </div>

                  <h3 className="mt-6 text-xl font-bold">
                    {department.name}
                  </h3>

                  <p className="mt-3 min-h-20 leading-7 text-slate-600">
                    {department.description}
                  </p>

                  <div className="mt-5 flex items-center gap-2 text-sm font-bold text-[#D99B16]">
                    Learn More
                    <ArrowRight size={17} />
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* MINISTRY GROUPS */}
      <section className="bg-white py-20">
        <div className="mx-auto max-w-7xl px-6">

          <div className="mb-12 text-center">
            <p className="font-bold uppercase tracking-widest text-[#D99B16]">
              Opportunities to Participate
            </p>

            <h2 className="mt-3 text-4xl font-extrabold">
              Our Ministry Groups
            </h2>

            <p className="mx-auto mt-4 max-w-2xl leading-7 text-slate-500">
              Find an area where your interests, abilities and
              passion for service can make a difference.
            </p>
          </div>

          <div className="grid gap-7 md:grid-cols-3">
            {ministryGroups.map((ministry) => {
              const Icon = ministry.icon;

              return (
                <article
                  key={ministry.name}
                  className="rounded-2xl bg-[#F8F9FC] p-8 transition hover:shadow-md"
                >
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#243B5A] text-[#F2B632]">
                    <Icon size={30} />
                  </div>

                  <h3 className="mt-6 text-2xl font-bold">
                    {ministry.name}
                  </h3>

                  <p className="mt-4 leading-7 text-slate-600">
                    {ministry.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* GET INVOLVED */}
      <section className="bg-[#243B5A] py-20 text-white">
        <div className="mx-auto max-w-4xl px-6 text-center">

          <Church className="mx-auto text-[#F2B632]" size={48} />

          <p className="mt-5 font-bold uppercase tracking-widest text-[#F2B632]">
            Be Part of the Mission
          </p>

          <h2 className="mt-4 text-4xl font-extrabold">
            Get Involved
          </h2>

          <p className="mx-auto mt-5 max-w-2xl leading-8 text-slate-200">
            Your time, talents and participation can help strengthen
            our church community. Connect with us to learn more about
            opportunities to serve.
          </p>

          <a
            href="/contact"
            className="mt-8 inline-flex items-center gap-3 rounded-full bg-[#F2B632] px-8 py-4 font-bold text-[#243B5A] transition hover:bg-white"
          >
            Connect With Us
            <ArrowRight size={18} />
          </a>

        </div>
      </section>

    </main>
  );
}


"use client";
import SiteHeader from "@/components/layout/SiteHeader";
import { useState } from "react";
import {
  MapPin,
  Mail,
  Phone,
  Clock,
  Send,
  MessageCircle,
  //Facebook,
  //Instagram,
  //Youtube,
  ArrowUpRight,
  Church,
  CheckCircle2,
} from "lucide-react";

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });

  const [submitted, setSubmitted] = useState(false);

  function handleChange(
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    setFormData({
      ...formData,
      [event.target.name]: event.target.value,
    });
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    // Temporary frontend demonstration.
    // We will connect this form to the backend later.
    setSubmitted(true);
  }

  return (
    <main className="min-h-screen bg-[#F8F9FC]">
      <SiteHeader />
      {/* Hero Section */}
      <section className="bg-[#243B5A] px-6 py-20 text-white">
        <div className="mx-auto max-w-7xl">
          <p className="mb-4 text-sm font-bold uppercase tracking-[0.2em] text-[#F2B632]">
            We Would Love to Hear From You
          </p>

          <h1 className="text-4xl font-extrabold md:text-5xl">
            Contact UOKSDA
          </h1>

          <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-200">
            Have a question, prayer request, or want to know more about
            our church? Reach out to us. We would be happy to connect
            with you.
          </p>
        </div>
      </section>

      {/* Contact Information */}
      <section className="px-6 py-16">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 text-center">
            <p className="font-bold uppercase tracking-widest text-[#D99B16]">
              Get in Touch
            </p>

            <h2 className="mt-3 text-3xl font-extrabold text-[#243B5A]">
              We Are Here for You
            </h2>

            <p className="mt-4 text-slate-600">
              Connect with the University of Kabianga SDA Church.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-100 bg-white p-8 text-center shadow-sm">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-[#E9EEF5] text-[#243B5A]">
                <MapPin size={27} />
              </div>

              <h3 className="mt-5 text-lg font-bold text-[#243B5A]">
                Our Location
              </h3>

              <p className="mt-3 text-sm leading-7 text-slate-600">
                University of Kabianga,
                <br />
                Kericho County, Kenya.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-white p-8 text-center shadow-sm">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-[#E9EEF5] text-[#243B5A]">
                <Mail size={27} />
              </div>

              <h3 className="mt-5 text-lg font-bold text-[#243B5A]">
                Email Us
              </h3>

              <p className="mt-3 text-sm leading-7 text-slate-600">
                Official church email address
                <br />
                To be provided.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-white p-8 text-center shadow-sm">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-[#E9EEF5] text-[#243B5A]">
                <Phone size={27} />
              </div>

              <h3 className="mt-5 text-lg font-bold text-[#243B5A]">
                Call Us
              </h3>

              <p className="mt-3 text-sm leading-7 text-slate-600">
                Official church telephone number
                <br />
                To be provided.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Contact Form and Visit Information */}
      <section className="bg-white px-6 py-16">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-2">
          {/* Contact Form */}
          <div>
            <p className="font-bold uppercase tracking-widest text-[#D99B16]">
              Send a Message
            </p>

            <h2 className="mt-3 text-3xl font-extrabold text-[#243B5A]">
              Let's Talk
            </h2>

            <p className="mt-4 leading-7 text-slate-600">
              Complete the form below and share your question,
              feedback, or message with us.
            </p>

            {submitted ? (
              <div className="mt-8 rounded-2xl border border-green-200 bg-green-50 p-8">
                <CheckCircle2
                  size={40}
                  className="text-green-600"
                />

                <h3 className="mt-4 text-xl font-bold text-green-800">
                  Demonstration Successful
                </h3>

                <p className="mt-3 leading-7 text-green-700">
                  Your form has been validated on this page. Message
                  delivery is not yet configured. We will connect the
                  form to the church communication system later.
                </p>

                <button
                  onClick={() => {
                    setSubmitted(false);
                    setFormData({
                      name: "",
                      email: "",
                      subject: "",
                      message: "",
                    });
                  }}
                  className="mt-6 rounded-full bg-[#243B5A] px-6 py-3 font-bold text-white hover:bg-[#324F75]"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="mt-8 space-y-5"
              >
                <div>
                  <label
                    htmlFor="name"
                    className="mb-2 block text-sm font-semibold text-[#243B5A]"
                  >
                    Your Name
                  </label>

                  <input
                    id="name"
                    name="name"
                    type="text"
                    required
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Enter your full name"
                    className="w-full rounded-xl border border-slate-200 bg-[#F8F9FC] px-5 py-4 outline-none transition focus:border-[#243B5A] focus:ring-2 focus:ring-[#243B5A]/10"
                  />
                </div>

                <div>
                  <label
                    htmlFor="email"
                    className="mb-2 block text-sm font-semibold text-[#243B5A]"
                  >
                    Email Address
                  </label>

                  <input
                    id="email"
                    name="email"
                    type="email"
                    required
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="Enter your email address"
                    className="w-full rounded-xl border border-slate-200 bg-[#F8F9FC] px-5 py-4 outline-none transition focus:border-[#243B5A] focus:ring-2 focus:ring-[#243B5A]/10"
                  />
                </div>

                <div>
                  <label
                    htmlFor="subject"
                    className="mb-2 block text-sm font-semibold text-[#243B5A]"
                  >
                    Subject
                  </label>

                  <input
                    id="subject"
                    name="subject"
                    type="text"
                    required
                    value={formData.subject}
                    onChange={handleChange}
                    placeholder="What would you like to discuss?"
                    className="w-full rounded-xl border border-slate-200 bg-[#F8F9FC] px-5 py-4 outline-none transition focus:border-[#243B5A] focus:ring-2 focus:ring-[#243B5A]/10"
                  />
                </div>

                <div>
                  <label
                    htmlFor="message"
                    className="mb-2 block text-sm font-semibold text-[#243B5A]"
                  >
                    Your Message
                  </label>

                  <textarea
                    id="message"
                    name="message"
                    required
                    rows={5}
                    value={formData.message}
                    onChange={handleChange}
                    placeholder="Write your message here..."
                    className="w-full resize-y rounded-xl border border-slate-200 bg-[#F8F9FC] px-5 py-4 outline-none transition focus:border-[#243B5A] focus:ring-2 focus:ring-[#243B5A]/10"
                  />
                </div>

                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-3 rounded-full bg-[#243B5A] px-7 py-4 font-bold text-white transition hover:bg-[#324F75]"
                >
                  Send Message <Send size={18} />
                </button>
              </form>
            )}
          </div>

          {/* Visit Information */}
          <div>
            <p className="font-bold uppercase tracking-widest text-[#D99B16]">
              Visit Our Church
            </p>

            <h2 className="mt-3 text-3xl font-extrabold text-[#243B5A]">
              Worship With Us
            </h2>

            <p className="mt-4 leading-7 text-slate-600">
              We welcome students, university staff, visitors,
              and friends to join us for worship and fellowship.
            </p>

            <div className="mt-8 rounded-3xl bg-[#E9EEF5] p-8">
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#243B5A] text-[#F2B632]">
                <Church size={28} />
              </div>

              <h3 className="mt-6 text-xl font-bold text-[#243B5A]">
                University of Kabianga SDA Church
              </h3>

              <p className="mt-3 leading-7 text-slate-600">
                University of Kabianga,
                <br />
                Kericho County, Kenya.
              </p>

              <div className="mt-6 flex items-start gap-3 border-t border-slate-300 pt-6">
                <Clock
                  size={21}
                  className="mt-1 text-[#D99B16]"
                />

                <div>
                  <p className="font-bold text-[#243B5A]">
                    Sabbath Worship
                  </p>
                  <p className="mt-1 text-sm text-slate-600">
                    Saturday programme details to be confirmed.
                  </p>
                </div>
              </div>

              <a
                href="https://www.google.com/maps/search/?api=1&query=University+of+Kabianga+Kericho+Kenya"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#F2B632] px-6 py-3 font-bold text-[#243B5A] transition hover:bg-[#DEA21C]"
              >
                Get Directions <ArrowUpRight size={18} />
              </a>
            </div>

            {/* Social Media */}
            <div className="mt-8 rounded-2xl border border-slate-100 bg-white p-7">
              <h3 className="text-lg font-bold text-[#243B5A]">
                Connect With Us
              </h3>

              <p className="mt-2 text-sm leading-6 text-slate-600">
                Follow our official platforms for church updates
                and programmes.
              </p>

              {/*<div className="mt-6 flex gap-4">
                <a
                  href="https://www.facebook.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="flex h-12 w-12 items-center justify-center rounded-full bg-[#E9EEF5] text-[#243B5A] transition hover:bg-[#243B5A] hover:text-white"
                >
                  <Facebook size={21} />
                </a>

                <a
                  href="https://www.instagram.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="flex h-12 w-12 items-center justify-center rounded-full bg-[#E9EEF5] text-[#243B5A] transition hover:bg-[#243B5A] hover:text-white"
                >
                  <Instagram size={21} />
                </a>

                <a
                  href="https://www.youtube.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube"
                  className="flex h-12 w-12 items-center justify-center rounded-full bg-[#E9EEF5] text-[#243B5A] transition hover:bg-[#243B5A] hover:text-white"
                >
                  <Youtube size={21} />
                </a>

                <a
                  href="mailto:"
                  aria-label="Email"
                  className="flex h-12 w-12 items-center justify-center rounded-full bg-[#E9EEF5] text-[#243B5A] transition hover:bg-[#243B5A] hover:text-white"
                >
                  <MessageCircle size={21} />
                </a>
              </div>*/}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

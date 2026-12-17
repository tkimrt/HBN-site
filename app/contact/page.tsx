import { PageShell } from "../components";
import { ContactForm } from "./form";

export const metadata = {
  title: "Contact",
  description:
    "Talk to Home Builders Network about consulting, land planning, home plans or design services. Call 800 823 4344 or send us a note.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return <PageShell>
    <section className="contact-page">
      <div className="contact-intro">
        <p className="eyebrow light">Start a conversation</p>
        <h1>Tell us what’s<br />keeping you<br /><em>up at night.</em></h1>
        <p>No pitch deck, no pressure. Just two builders talking.</p>
        <div className="contact-direct">
          <a href="tel:18008234344">800 823 4344</a>
          <a href="mailto:admin@hbnnet.com">admin@hbnnet.com</a>
        </div>
      </div>
      <ContactForm />
    </section>
  </PageShell>;
}

import Link from "next/link";
import { Section, SectionHeader, Eyebrow } from "@/components/Section";
import { SERVICES as services } from "@/lib/business";
import { PageHeroPhoto } from "@/components/PageHeroPhoto";
import { SERVICES_PAGE } from "@/lib/content";
import { pageAlternates } from "@/lib/publicPages";

// Regenerate hourly so the hero photograph rotates through the library.
export const revalidate = 3600;

export const metadata = { alternates: pageAlternates("/services") };


export default function Services() {
  return (
    <>
      <section className="bg-[color:var(--foreground)] text-[color:var(--surface)] relative overflow-hidden isolate">
        <PageHeroPhoto seed="services" />
        <div
          className="absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              "radial-gradient(circle at 70% 30%, rgba(201,180,140,0.5), transparent 50%)",
          }}
        />
        <div className="max-w-7xl mx-auto px-6 lg:px-10 py-24 md:py-32 relative">
          <p className="eyebrow !text-[color:var(--accent-soft)]">{SERVICES_PAGE.eyebrow}</p>
          <h1 className="font-display text-5xl md:text-7xl mt-4 max-w-4xl leading-[1.02]">
            {SERVICES_PAGE.heading}
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-[color:var(--surface)]/80 leading-relaxed">
            {SERVICES_PAGE.intro}
          </p>
          <div className="mt-10 flex flex-wrap gap-4">
            <Link href="/contact" className="btn btn-primary">Discover More</Link>
            <a
              href="https://photos.app.goo.gl/nanyeNbDvnaD7ujd7"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-light"
            >
              See Past Work
            </a>
          </div>
        </div>
      </section>

      <Section>
        <SectionHeader
          eyebrow="What I Build"
          title={SERVICES_PAGE.listTitle}
          intro={SERVICES_PAGE.listIntro}
        />
        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((s) => (
            <article
              key={s.title}
              className="bg-[color:var(--surface)] border border-[color:var(--border)] rounded-2xl p-7 hover:shadow-lg hover:border-[color:var(--accent)] transition-all"
            >
              <Eyebrow>Service</Eyebrow>
              <h3 className="font-display text-2xl mt-2">{s.title}</h3>
              <p
                className="mt-3 text-[color:var(--muted)] leading-relaxed text-sm"
                dangerouslySetInnerHTML={{ __html: s.body }}
              />
            </article>
          ))}
        </div>
      </Section>

      <Section className="!pt-0">
        <div className="rounded-3xl bg-[color:var(--accent-deep)] text-[color:var(--surface)] p-12 md:p-16 grid md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-8">
            <Eyebrow>Get in Touch</Eyebrow>
            <h2 className="font-display text-4xl md:text-5xl mt-3 leading-[1.05]">
              {SERVICES_PAGE.ctaTitle}
            </h2>
            <p className="mt-4 max-w-xl text-[color:var(--surface)]/85">
              {SERVICES_PAGE.ctaBody}
            </p>
          </div>
          <div className="md:col-span-4 flex md:justify-end">
            <Link href="/contact" className="btn btn-light">Start a Project</Link>
          </div>
        </div>
      </Section>
    </>
  );
}

// section นี้ใช้พื้น "กระดาษ" เต็มความกว้าง เพื่อตัดจังหวะของหน้า และย้ำคอนเซปต์ เครื่อง → คน
const features = [
  {
    title: "Matches your voice",
    body: "Train Shiplog on past updates. Playful or formal, it writes like your team.",
  },
  {
    title: "One release, two audiences",
    body: "Technical notes for developers and plain-English notes for customers, from the same PRs.",
  },
  {
    title: "Skips the noise",
    body: "Dependency bumps, refactors, and internal tooling stay out of public notes.",
  },
  {
    title: "Hosted changelog page",
    body: "A fast, SEO-friendly page at yourapp.com/changelog, on your own domain.",
  },
  {
    title: "In-app widget",
    body: "A \"What's new\" badge that shows users updates right inside your product.",
  },
  {
    title: "Works with your stack",
    body: "GitHub, GitLab, Linear, Jira, Slack, and Notion.",
  },
];

export default function Features() {
  return (
    <section className="bg-paper text-paper-ink">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 py-28 lg:grid-cols-[1fr_2fr]">
        <h2 className="font-serif text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl">
          Everything your changelog was missing
        </h2>
        <dl className="grid gap-x-12 sm:grid-cols-2">
          {features.map((f) => (
            <div key={f.title} className="border-t border-paper-ink/15 py-6">
              <dt className="text-lg font-bold">{f.title}</dt>
              <dd className="mt-2 leading-relaxed text-paper-ink/70">{f.body}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

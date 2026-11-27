// 3 ขั้นนี้เป็นลำดับจริง (ทำก่อน-หลัง) เลยใช้ตัวเลขกำกับได้
const steps = [
  {
    title: "Connect",
    body: "Link GitHub or GitLab. Shiplog watches the branches you choose.",
  },
  {
    title: "Draft",
    body: "Every release, Shiplog groups changes, skips the noise, and writes notes in your product's voice.",
  },
  {
    title: "Publish",
    body: "Approve in Slack, then push to your changelog page, in-app widget, and email in one click.",
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="border-t border-line/60">
      <div className="mx-auto max-w-6xl px-5 py-24">
        <h2 className="max-w-xl text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
          From merged PR to published update in three steps
        </h2>

        <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
          {steps.map((step, i) => (
            <li key={step.title} className="border-t border-line pt-6">
              <span className="font-mono text-sm text-marigold">{i + 1}</span>
              <h3 className="mt-3 text-xl font-semibold">{step.title}</h3>
              <p className="mt-2 max-w-[38ch] leading-relaxed text-fog">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

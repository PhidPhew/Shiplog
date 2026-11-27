// ใช้ <details> ของ HTML เอง ไม่ต้องเขียน state, ใช้คีย์บอร์ดได้ทันที
const faqs = [
  {
    q: "Does Shiplog read my source code?",
    a: "No. It reads PR titles, descriptions, labels, and commit messages. Your code never leaves GitHub.",
  },
  {
    q: "Can I edit drafts before publishing?",
    a: "Always. Nothing goes public until someone on your team approves it.",
  },
  {
    q: "What if our commit messages are messy?",
    a: "Shiplog reads PR descriptions and labels too, so it fills in what short commit messages leave out.",
  },
  {
    q: "Which languages are supported?",
    a: "Notes can be published in 20+ languages, including Japanese, German, and Thai.",
  },
  {
    q: "Can I cancel anytime?",
    a: "Yes. Your changelog page and history stay exportable.",
  },
];

export default function Faq() {
  return (
    <section className="border-t border-line/60">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 py-24 lg:grid-cols-[1fr_2fr]">
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Questions</h2>
        <div>
          {faqs.map((f) => (
            <details key={f.q} className="group border-t border-line py-5 last:border-b">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-lg font-semibold">
                {f.q}
                <span
                  aria-hidden
                  className="text-2xl font-normal text-fog transition-transform group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="mt-3 max-w-[60ch] leading-relaxed text-fog">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

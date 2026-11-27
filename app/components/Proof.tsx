// โลโก้และ testimonial เป็นของสมมติ (concept project)
// โลโก้แต่ละเจ้าใช้ตัวอักษรคนละสไตล์ ให้ดูเหมือนแบรนด์จริงที่ต่างกัน ไม่ใช่ placeholder
const logos = [
  { name: "Northwind", className: "font-serif text-2xl italic" },
  { name: "lumen", className: "font-mono text-xl lowercase tracking-tight" },
  { name: "Parcel", className: "text-xl font-extrabold tracking-[-0.04em]" },
  { name: "orbitly", className: "text-2xl font-light tracking-wide" },
  { name: "KITEBASE", className: "text-base font-bold tracking-[0.2em]" },
  { name: "Fernhill", className: "font-serif text-2xl font-semibold" },
];

const featured = {
  text: "We get a developer changelog and a customer changelog from the same PR, and nobody on the team writes either one.",
  name: "Daniel Okafor",
  role: "Engineering Lead, Parcel",
};

const others = [
  {
    text: "We went from skipping release notes to publishing every Friday. Support tickets asking 'is this new?' dropped noticeably.",
    name: "Maya Chen",
    role: "Head of Product, Lumen",
  },
  {
    text: "Shiplog writes better release notes than I do, and it does it before my standup.",
    name: "Sofia Reyes",
    role: "Founder, Kitebase",
  },
];

export default function Proof() {
  return (
    <section>
      <div className="mx-auto max-w-6xl px-5 py-28">
        <p className="text-fog">Used by 1,200+ product teams who ship weekly</p>
        <ul className="mt-6 flex flex-wrap items-center gap-x-12 gap-y-5 text-chalk/55">
          {logos.map((l) => (
            <li key={l.name} className={l.className}>
              {l.name}
            </li>
          ))}
        </ul>

        {/* testimonial หลัก 1 อันตัวใหญ่ อีก 2 อันเล็กกว่า สร้างลำดับความสำคัญ */}
        <figure className="mt-20 max-w-4xl">
          <blockquote className="font-serif text-3xl leading-snug sm:text-4xl">
            &ldquo;{featured.text}&rdquo;
          </blockquote>
          <figcaption className="mt-6">
            <span className="font-semibold">{featured.name}</span>
            <span className="text-fog">, {featured.role}</span>
          </figcaption>
        </figure>

        <div className="mt-16 grid gap-10 border-t border-line pt-10 md:grid-cols-2">
          {others.map((q) => (
            <figure key={q.name}>
              <blockquote className="font-serif text-xl leading-snug text-chalk/90">
                &ldquo;{q.text}&rdquo;
              </blockquote>
              <figcaption className="mt-4 text-sm">
                <span className="font-semibold">{q.name}</span>
                <span className="text-fog">, {q.role}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

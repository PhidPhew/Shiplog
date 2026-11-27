export default function FinalCta() {
  return (
    <section id="changelog" className="border-t border-line/60">
      <div className="mx-auto max-w-6xl px-5 py-28">
        <h2 className="max-w-3xl text-4xl font-extrabold leading-[1] tracking-[-0.03em] sm:text-6xl">
          You ship it. Shiplog tells everyone.
        </h2>
        <p className="mt-6 max-w-[48ch] text-lg text-fog">
          Connect your first repo in two minutes. Free forever for small teams.
        </p>
        <a
          href="#pricing"
          className="mt-9 inline-block rounded-xl bg-marigold px-6 py-3.5 font-semibold text-ink transition hover:brightness-110"
        >
          Connect GitHub, it&apos;s free
        </a>
      </div>
    </section>
  );
}

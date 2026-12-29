export default function CallToAction() {
  return (
    <section className="border-t border-transparent">
      <div className="section-wrap py-16 text-center sm:py-20 lg:py-24">
        <p className="text-xs font-bold tracking-[0.2em] text-green">
          YOUR NEXT ROUND STARTS HERE
        </p>
        <h2 className="wide mx-auto mt-4 max-w-4xl text-4xl font-extrabold leading-[1.05] tracking-[-0.045em] sm:text-6xl">
          Bring your football knowledge.
          <span className="text-green"> Make your call.</span>
        </h2>
        <p className="mx-auto mt-5 max-w-xl leading-7 text-muted">
          Create a free account and join a prediction round with the community.
        </p>
        <a
          href="/signup"
          className="mt-8 inline-flex items-center gap-3 rounded-full bg-red px-7 py-4 text-sm font-bold text-white shadow-xl shadow-red/20 transition hover:-translate-y-0.5 hover:shadow-red/30"
        >
          Get started
          <span aria-hidden="true">→</span>
        </a>
      </div>
    </section>
  );
}
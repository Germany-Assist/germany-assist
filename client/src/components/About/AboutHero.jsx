import React from "react";

const AboutHero = () => {
  return (
    <section className="relative pt-32 pb-20 px-6 max-w-7xl mx-auto text-center">
      <span className="px-4 py-1.5 rounded-full bg-ink-100 text-ink-900 text-[10px] font-semibold uppercase tracking-[0.3em] mb-8 inline-block border border-ink-200">
        Our Mission
      </span>
      <h1 className="text-5xl md:text-8xl font-semibold text-ink-950 mb-8 tracking-tight italic uppercase">
        Your Bridge To <br /> <span className="text-ink-900">Germany.</span>
      </h1>
      <p className="max-w-2xl mx-auto text-lg text-ink-600 font-light leading-relaxed">
        Founded by Amr, Amer, and Hadi, Germany Assist was born from a simple
        realization: the path from the Middle East to a career in Germany
        shouldn't be a maze. We simplify the complex, connecting ambitious
        talent with world-class employers.
      </p>
    </section>
  );
};

export default AboutHero;

import React from "react";
import { Globe, Briefcase, Rocket } from "lucide-react";

const AboutValues = () => {
  const values = [
    {
      icon: <Globe className="text-ink-900" />,
      label: "Region Focused",
      desc: "Tailored support for Middle Eastern professionals.",
    },
    {
      icon: <Briefcase className="text-ink-900" />,
      label: "Verified Jobs",
      desc: "Direct partnerships with Germany's top-tier firms.",
    },
    {
      icon: <Rocket className="text-ink-900" />,
      label: "End-to-End",
      desc: "From visa assistance to your first day at work.",
    },
  ];

  return (
    <section className="py-20 bg-paper-subtle border-y border-paper-line ">
      <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-3 gap-12">
        {values.map((item, i) => (
          <div
            key={i}
            className="flex flex-col items-center text-center space-y-4"
          >
            <div className="p-4 bg-white rounded-2xl border border-paper-line shadow-xl">
              {item.icon}
            </div>
            <h3 className="text-xl font-bold text-ink-950 ">{item.label}</h3>
            <p className="text-ink-500 text-sm">{item.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
};

export default AboutValues;

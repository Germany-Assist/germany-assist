import React from "react";
import Hero from "../features/home/Hero";
import ServiceGrid from "../features/home/ServiceGrid";
import PartnerMarquee from "../components/ui/PartnerMarquee";
import NavigationBar from "../components/ui/NavigationBar";
import FooterSection from "../components/ui/FooterSection";

const HomePage = () => {
  return (
    <div className="min-h-screen bg-white text-left transition-colors selection:bg-sky-200/60 dark:bg-slate-950 dark:selection:bg-sky-500/30">
      <NavigationBar />
      <main id="main-content" className="scroll-mt-16 lg:scroll-mt-20">
        <Hero />
        <PartnerMarquee />
        <ServiceGrid />
      </main>
      <FooterSection />
    </div>
  );
};

export default HomePage;

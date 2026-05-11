import React, { useEffect } from "react";
import "../../index.css";
import Navbar from "./Navbar";
import Hero from "./Hero";
import WhyGhost from "./WhyGhost";
import DemoFlow from "./DemoFlow";
import About from "./About";
import WhoItIsFor from "./WhoItIsFor";
import SampleStories from "./SampleStories";
import HowItWorks from "./HowItWorks";
import Pricing from "./Pricing";
import Footer from "./Footer";
import { trackViewContent } from "../../utils/metaPixel";

import SmoothScroll from "./SmoothScroll";

const Homee = () => {

  // Track homepage view for Meta Pixel
  useEffect(() => {
    trackViewContent({ content_name: 'Homepage', content_type: 'landing_page' });
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('reveal-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
      }
    );

    const elements = document.querySelectorAll('.reveal-hidden');
    elements.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, []);

  return (
    <SmoothScroll>
      <div className="bg-black font-sans overflow-x-hidden">
        <Navbar />
        <main className="w-full">
          <Hero />
          <WhyGhost />
          <About />
          <DemoFlow />
          <WhoItIsFor />
          <SampleStories />
          <HowItWorks />
          <Pricing />
        </main>
        <Footer />
      </div>
    </SmoothScroll>
  );
};

export default Homee;

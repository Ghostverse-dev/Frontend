import React from "react";
import { Sparkles } from "lucide-react";
import Curious from "../../assets/images/Curious.png"
import Books from "../../assets/images/Booksfall.png"
import Anil from "../../assets/images/Anil.png"

const HowItWorks = () => {
  const steps = [
    {
      num: "01",
      title: "You Begin",
      desc: "You answer a few curated questions a name, a moment, a feeling. Ghost listens carefully.",
    },
    {
      num: "02",
      title: "The Story Takes Shape",
      desc: "As you continue, Ghost connects memories, notices patterns, and shapes a narrative that feels true to your life.",
    },
    {
      num: "03",
      title: "You Shape It. Then Hold It",
      desc: "You can revisit, refine, and personalise adjusting tone, details, and moments as the story takes shape. Ghost supports each change thoughtfully, helping everything remain consistent and true.",
    },
  ];

  return (
    <section
      id="how-it-works"
      className="bg-charcoalBlack py-20 sm:py-28 md:py-36 lg:py-48 border-y border-white/5 overflow-hidden perspective-container"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 lg:px-12">
        <div className="grid lg:grid-cols-2 gap-12 sm:gap-16 md:gap-20 lg:gap-24 items-center">

          {/* LEFT — Steps */}
          <div className="reveal-hidden space-y-8 sm:space-y-12 md:space-y-16">
            <h2 className="font-serif text-3xl sm:text-4xl md:text-5xl lg:text-7xl text-ghostWhite">
              How it works
            </h2>

            <div className="space-y-8 sm:space-y-12 md:space-y-16">
              {steps.map((s, i) => (
                <div
                  key={i}
                  className="flex gap-6 sm:gap-8 md:gap-10 group reveal-hidden"
                  style={{ transitionDelay: `${i * 100}ms` }}
                >
                  <div className="font-serif text-4xl sm:text-5xl md:text-6xl text-polishedPurple/20 group-hover:text-polishedPurple transition-all duration-700 shrink-0 transform group-hover:scale-110 group-hover:rotate-12">
                    {s.num}
                  </div>

                  <div className="space-y-2 sm:space-y-3 pt-1 sm:pt-2">
                    <h3 className="text-xl sm:text-2xl font-medium text-ghostWhite group-hover:text-polishedPurple transition-colors">
                      {s.title}
                    </h3>
                    <p className="text-ghostWhite/40 leading-relaxed text-base sm:text-lg font-light">
                      {s.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* RIGHT — 3D Collage - Simplified for mobile */}
          <div className="relative reveal-hidden flex items-center justify-center" style={{ transitionDelay: "400ms" }}>

            {/* MOBILE: Simple Stacked Cards */}
            <div className="lg:hidden space-y-6 w-full max-w-sm mx-auto">
              <div className="w-full aspect-[4/5] rounded-2xl sm:rounded-3xl overflow-hidden shadow-xl border border-white/5">
                <img
                  src={Curious}
                  alt="Writing desk"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-polishedPurple/10" />
              </div>

              <div className="w-full aspect-[4/5] rounded-2xl sm:rounded-3xl overflow-hidden shadow-xl border border-white/5">
                <img
                  src={Books}
                  alt="A child exploring books"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-polishedPurple/40 to-transparent" />
                <div className="absolute bottom-6 left-6 right-6 flex items-center gap-3 text-ghostWhite z-20">
                  <Sparkles className="w-6 h-6 shrink-0" />
                  <span className="font-serif italic text-lg">
                    The Magic of Memory
                  </span>
                </div>
              </div>
            </div>

            {/* DESKTOP: 3D Collage */}
            <div className="hidden lg:block relative h-[700px] w-full">
              {/* Top Card */}
              <div className="absolute top-0 right-0 w-72 h-96 rounded-3xl overflow-hidden shadow-[0_30px_60px_rgba(0,0,0,0.5)] rotate-12 z-10 border border-white/5 transition-all duration-1000 hover:rotate-0">
                <img
                  src={Curious}
                  alt="Writing desk"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-polishedPurple/10 z-10" />
              </div>

              {/* Bottom Card */}
              <div className="absolute bottom-0 left-0 w-80 h-[500px] rounded-3xl overflow-hidden shadow-[0_30px_60px_rgba(0,0,0,0.5)] -rotate-6 z-20 border border-white/5 transition-all duration-1000 hover:rotate-0">
                <img
                  src={Anil}
                  alt="Library atmosphere"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-polishedPurple/10 z-10" />
              </div>

              {/* Center Card */}
              <div className="relative w-96 h-[600px] rounded-3xl overflow-hidden shadow-[0_30px_100px_rgba(0,0,0,0.7)] z-30 transition-all duration-1000 hover:scale-105 mx-auto">
                <img
                  src={Books}
                  alt="A child exploring books"
                  className="w-full h-full object-cover"
                />

                {/* Gradient Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-polishedPurple/40 to-transparent z-10" />

                {/* Text — ALWAYS ABOVE OVERLAY */}
                <div className="absolute bottom-10 left-10 right-10 flex items-center gap-4 text-ghostWhite z-20">
                  <Sparkles className="w-8 h-8 shrink-0" />
                  <span className="font-serif italic text-xl">
                    The Magic of Memory
                  </span>
                </div>
              </div>

              {/* Ambient Glow */}
              <div className="absolute inset-0 bg-polishedPurple/5 rounded-full blur-[160px] -z-10" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;
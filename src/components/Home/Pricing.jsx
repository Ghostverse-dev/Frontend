import React, { useState } from "react";
import {
  ArrowRight,
  Check,
  Sparkles,
  BookOpen,
  Crown,
  Download,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

const Pricing = () => {
  const navigate = useNavigate();
  const [activeIndex, setActiveIndex] = useState(1);

  const plans = [
    // {
    //   name: "Digital Storybook",
    //   price: "₹499",
    //   icon: Download,
    //   tagline: "Your story, instantly yours",
    //   emotionalHook: "Your story, in your hands, today.",
    //   features: [
    //     "Instant digital download",
    //     "High-resolution illustrations",
    //     "Lifetime digital access",
    //     "Shareable with family & friends",
    //   ],
    // },
    {
      name: "Keepsake Edition",
      price: "Starting ₹999",
      icon: BookOpen,
      tagline: "A beautiful personal copy to revisit your memories",
      emotionalHook: "Something to place on a shelf and reach for again.",
      features: [
        "22-page storybook – ₹999",
        "34-page storybook – ₹1,199",
        "46-page storybook – ₹1,399",
        "Premium softcover print",
        // "Includes digital copy",
      ],
    },
    {
      name: "Legacy Edition",
      price: "Starting ₹3,499",
      icon: Crown,
      tagline: "A timeless book crafted to be passed down",
      emotionalHook: "A book that will be read by people who haven't been born yet.",
      features: [
        <span>22-pages – <span className="line-through text-white/50 text-xs mr-1 font-light">₹4,999</span>₹3,499</span>,
        <span>34-pages – <span className="line-through text-white/50 text-xs mr-1 font-light">₹5,999</span>₹4,099</span>,
        <span>46-pages – <span className="line-through text-white/50 text-xs mr-1 font-light">₹6,999</span>₹4,599</span>,
        "Luxury hardcover binding",
        "Premium archival paper",
        // "Includes digital copy",
      ],
      featured: true,
      badge: "Most Treasured",
    },
  ];

  return (
    <section
      id="pricing"
      className="relative min-h-screen py-16 sm:py-20 md:py-28 bg-charcoalBlack text-white border-t border-white/10 flex items-center overflow-hidden perspective-container"
    >
      {/* Ambient background glows */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/3 -left-24 w-[500px] h-[500px] bg-polishedPurple/5 rounded-full blur-[160px] animate-pulse-slow" />
        <div className="absolute bottom-1/4 -right-24 w-[400px] h-[400px] bg-polishedPurple/5 rounded-full blur-[140px]" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[200px] bg-polishedPurple/5 blur-[180px]" />
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 w-full relative z-10">
        {/* Header */}
        <div
          className="text-center mb-12 sm:mb-16 md:mb-20 space-y-3 sm:space-y-4 reveal-hidden"
          style={{ transitionDelay: "100ms" }}
        >
          {/* Pill badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-polishedPurple/10 border border-polishedPurple/20 text-polishedPurple text-xs font-bold tracking-widest uppercase mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            Choose Your Edition
          </div>

          <h2 className="font-serif text-3xl sm:text-4xl md:text-5xl lg:text-6xl text-white leading-tight">
            Choose Your{" "}
            <span className="italic magic-shine">Story</span>
          </h2>
          <p className="text-white/40 max-w-lg mx-auto text-base sm:text-lg italic font-light">
            Investment in the stories that truly matter.
          </p>
        </div>

        {/* Cards */}
       <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6 lg:gap-8 items-stretch max-w-3xl mx-auto w-full">
          {plans.map((plan, index) => {
            const isActive = activeIndex === index;
            const Icon = plan.icon;

            return (
              <div
                key={index}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => setActiveIndex(index)}
                className={`pricing-card relative p-6 sm:p-7 lg:p-8 rounded-2xl sm:rounded-3xl border transition-all duration-700 cursor-pointer flex flex-col ${isActive
                    ? "bg-gradient-to-b from-polishedPurple/20 to-polishedPurple/5 border-polishedPurple/60 scale-[1.03] sm:scale-105 shadow-[0_20px_60px_rgba(147,51,234,0.3)]"
                    : "bg-white/[0.03] border-white/10 hover:border-white/20 hover:scale-[1.01]"
                  }`}
                style={{ transitionDelay: `${index * 120}ms` }}
              >
                {/* Glow ring on active */}
                {isActive && (
                  <div className="absolute inset-0 rounded-2xl sm:rounded-3xl pricing-glow-ring pointer-events-none" />
                )}

                {/* Badge */}
                {plan.featured && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-gradient-to-r from-purple-600 to-purple-800 px-5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider text-white shadow-[0_4px_20px_rgba(147,51,234,0.4)] whitespace-nowrap flex items-center gap-1.5 z-50">
                    <Crown className="w-3 h-3" />
                    {plan.badge}
                  </div>
                )}

                {/* Icon */}
                <div
                  className={`w-12 h-12 sm:w-14 sm:h-14 rounded-xl flex items-center justify-center mb-5 transition-all duration-500 ${isActive
                      ? "bg-polishedPurple/40 shadow-[0_0_24px_rgba(147,51,234,0.3)]"
                      : "bg-white/[0.06]"
                    }`}
                >
                  <Icon
                    className={`w-5 h-5 sm:w-6 sm:h-6 transition-colors duration-500 ${isActive ? "text-white" : "text-polishedPurple"
                      }`}
                  />
                </div>

                {/* Name */}
                <h3
                  className={`font-serif text-xl sm:text-2xl mb-1.5 transition-colors duration-500 ${isActive ? "text-white" : "text-purple-300"
                    }`}
                >
                  {plan.name}
                </h3>

                {/* Tagline */}
                <p className="text-white/40 text-sm italic mb-4 leading-snug font-light">
                  {plan.tagline}
                </p>

                {/* Price */}
                <div
                  className={`text-3xl sm:text-4xl font-serif mb-5 transition-colors duration-500 ${isActive ? "text-white" : "text-white/80"
                    }`}
                >
                  {plan.price}
                </div>

                {/* Divider */}
                <div
                  className={`h-px mb-5 transition-all duration-500 ${isActive
                      ? "bg-gradient-to-r from-transparent via-polishedPurple/50 to-transparent"
                      : "bg-white/10"
                    }`}
                />

                {/* Emotional Hook */}
                {plan.emotionalHook && (
                  <p
                    className={`font-serif italic text-[0.95rem] mb-4 leading-relaxed transition-colors duration-500 ${isActive ? "text-white/90" : "text-white/50"
                      }`}
                  >
                    {plan.emotionalHook}
                  </p>
                )}

                {/* Features */}
                <ul className="space-y-3 mb-7 flex-1">
                  {plan.features.map((f, i) => (
                    <li
                      key={i}
                      className={`flex gap-2.5 text-sm transition-colors duration-500 ${isActive ? "text-white/90" : "text-white/60"
                        }`}
                    >
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 transition-all duration-500 ${isActive
                            ? "bg-polishedPurple/40"
                            : "bg-white/[0.06]"
                          }`}
                      >
                        <Check
                          className={`w-3 h-3 transition-colors duration-500 ${isActive ? "text-white" : "text-purple-400"
                            }`}
                        />
                      </span>
                      <span className="leading-snug">{f}</span>
                    </li>
                  ))}
                </ul>

                {/* CTA */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate("/signup");
                  }}
                  className={`group w-full py-3.5 sm:py-4 rounded-full font-serif text-base sm:text-lg flex justify-center items-center gap-2.5 transition-all duration-500 min-h-[48px] ${isActive
                      ? "bg-white text-black hover:shadow-[0_0_30px_rgba(255,255,255,0.2)]"
                      : "bg-polishedPurple/20 text-white border border-polishedPurple/30 hover:bg-polishedPurple hover:border-polishedPurple"
                    }`}
                >
                  Choose This
                  <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Bottom trust line */}
        {/* <div
          className="text-center mt-10 sm:mt-14 reveal-hidden"
          style={{ transitionDelay: "500ms" }}
        >
          <p className="text-white/30 text-sm italic font-light">
            Every edition includes a story crafted uniquely for your family.
          </p>
        </div> */}
      </div>
    </section>
  );
};

export default Pricing;
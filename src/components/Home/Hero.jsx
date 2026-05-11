import React from "react";
import { Sparkles, ArrowRight, Play } from "lucide-react";
import { FaGhost } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import logo from "../../assets/images/purple.png";

const Hero = () => {
  const navigate = useNavigate();

  return (
    <section
      id="home"
      className="relative min-h-screen flex items-center justify-center overflow-hidden pt-20 sm:pt-24 pb-12 sm:pb-16 perspective-container bg-gradient-to-b from-black via-[#1E1E1E] to-black text-white"
    >
      {/* Background Atmosphere */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/2 -left-16 sm:-left-32 w-[400px] sm:w-[600px] md:w-[850px] h-[400px] sm:h-[600px] md:h-[850px] bg-polishedPurple/10 rounded-full blur-[120px] sm:blur-[180px] animate-pulse-slow" />
        <div className="absolute bottom-1/4 -right-16 sm:-right-32 w-[400px] sm:w-[600px] md:w-[850px] h-[400px] sm:h-[600px] md:h-[850px] bg-polishedPurple/5 rounded-full blur-[120px] sm:blur-[180px]" />
      </div>

      {/* Floating Ghosts - Responsive positioning */}
      <FaGhost className="absolute top-24 sm:top-32 left-4 sm:left-8 md:left-16 text-white/20 text-xl sm:text-2xl md:text-3xl animate-bounce" />
      <FaGhost className="absolute top-24 sm:top-32 right-4 sm:right-8 md:right-16 text-white/20 text-lg sm:text-xl md:text-2xl animate-bounce" />
      <FaGhost className="absolute bottom-12 sm:bottom-20 left-6 sm:left-16 md:left-32 text-white/20 text-lg sm:text-xl md:text-2xl animate-bounce" />
      <FaGhost className="absolute bottom-12 sm:bottom-20 right-6 sm:right-16 md:right-32 text-white/20 text-xl sm:text-2xl md:text-3xl animate-bounce" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 lg:px-12 grid lg:grid-cols-2 gap-12 sm:gap-16 lg:gap-20 items-center relative z-10">

        {/* LEFT — Text */}
        <div className="space-y-4 sm:space-y-5 md:space-y-6 reveal-hidden text-center lg:text-left">
          <div className="inline-flex items-center gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full bg-polishedPurple/10 border border-polishedPurple/20 text-polishedPurple text-xs sm:text-sm font-bold tracking-widest uppercase">
            <Sparkles className="w-3 h-3 sm:w-4 sm:h-4" />
            Every memory is a story
          </div>

          <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl lg:text-6xl leading-[1.1] font-bold tracking-tighter">
            Every life is a <br />
            <span className="italic magic-shine">story waiting</span> <br />
            to be told.
          </h1>

          <p className="text-base sm:text-xl md:text-2xl text-white/60 max-w-xl mx-auto lg:mx-0 leading-relaxed font-light">
            Ghost guides you through your memories and crafts them into a printed storybook - built to be passed down, not scrolled past. Shape your memories to meaning
          </p>

          <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 pt-4 items-center justify-center lg:justify-start w-full">
            <button
              onClick={() => navigate("/signup")}
              className="w-full sm:w-[260px] h-[64px] sm:h-[72px] md:h-[80px] bg-polishedPurple text-white rounded-full font-serif text-lg sm:text-xl hover:bg-white hover:text-black transition-all duration-700 shadow-[0_0_30px_rgba(147,51,234,0.35)] sm:shadow-[0_0_50px_rgba(147,51,234,0.35)] group flex items-center justify-center gap-3 flex-shrink-0"
            >
              <span className="group-hover:text-black transition-colors">Begin Your Story</span>
              <ArrowRight className="w-5 h-5 sm:w-6 sm:h-6 group-hover:translate-x-1 group-hover:text-black transition-all" />
            </button>

            <button onClick={() => window.open("https://ghostverse-images-prod.s3.us-east-1.amazonaws.com/WhatsApp+Video+2026-05-03+at+4.38.42+PM.mp4", "_blank")}
              className="w-full sm:w-[260px] h-[64px] sm:h-[72px] md:h-[80px] bg-polishedPurple text-white rounded-full font-serif text-lg sm:text-xl hover:bg-white hover:text-black transition-all duration-700 shadow-[0_0_30px_rgba(147,51,234,0.35)] sm:shadow-[0_0_50px_rgba(147,51,234,0.35)] group flex items-center justify-center gap-3 flex-shrink-0"
            >
              <span className="w-10 h-10 sm:w-12 sm:h-12 rounded-full border border-white/20 group-hover:border-black/20 flex items-center justify-center transition-all">
                <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-current group-hover:text-black ml-1 transition-colors" />
              </span>
              <span className="group-hover:text-black transition-colors">Walkthrough</span>
            </button>
          </div>
        </div>

        {/* RIGHT — 3D Book */}
        <div className="relative reveal-hidden reveal-delay-400 mt-8 lg:mt-0">
          <div className="relative z-20 transform md:rotate-y-12 md:rotate-x-6 animate-3d-float group">
            <div className="absolute inset-0 bg-polishedPurple/20 blur-[80px] sm:blur-[120px] group-hover:bg-polishedPurple/40 transition-all" />

            <div className="relative rounded-2xl sm:rounded-3xl md:rounded-[3rem] overflow-hidden border border-white/10 shadow-[0_30px_80px_rgba(0,0,0,0.7)] sm:shadow-[0_50px_120px_rgba(0,0,0,0.7)] aspect-[3/4] sm:aspect-[4/5] bg-black max-w-md mx-auto lg:max-w-none">
              <img
                src={logo}
                alt="Emotional storytelling"
                className="w-full h-full object-cover grayscale-[0.25] group-hover:grayscale-0 transition-all duration-1000 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent" />
              <div className="absolute bottom-6 sm:bottom-8 md:bottom-12 left-6 sm:left-8 md:left-10 right-6 sm:right-8 md:right-10">
                <p className="font-serif italic text-xl sm:text-2xl md:text-3xl text-white leading-snug">
                  "Ghost helps you preserve stories before they fade."
                </p>
              </div>
            </div>
          </div>

          {/* Floating Secondary Card - Hidden on mobile, visible on larger screens */}
          {/* <div
            className="hidden md:block absolute -bottom-16 -left-16 w-48 h-60 lg:w-56 lg:h-72 rounded-2xl lg:rounded-3xl overflow-hidden border-4 border-black shadow-2xl z-30 animate-3d-float"
            style={{ animationDelay: "2s" }}
          >
            <img
              src="https://images.unsplash.com/photo-1516979187457-637abb4f9353?q=80&w=800&auto=format&fit=crop"
              alt="Story book close up"
              className="w-full h-full object-cover"
            />
          </div> */}

          {/* Sparkle Glow */}
          <div className="absolute top-0 -right-4 sm:-right-8 w-16 h-16 sm:w-24 sm:h-24 bg-gold/10 rounded-full blur-2xl animate-pulse" />
        </div>
      </div>
    </section>
  );
};

export default Hero;
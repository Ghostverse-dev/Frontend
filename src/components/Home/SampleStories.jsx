import React, { useState, useCallback, useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Image1 from "../../assets/images/Dance.png";
import Image2 from "../../assets/images/meow.png";
import Image3 from "../../assets/images/Rahim.png";
import Image4 from "../../assets/images/Aftermonths.jpeg";


const stories = [
  // {
  //   titlePrefix: "Dance of",
  //   titleItalic: "Unseen Love",
  //   quote: "Two souls moving through distance, silence, and time yet always connected.",
  //   floatingQuote: "Even silence has a shape when felt by two.",
  //   description:
  //     "A story about quiet longing, invisible bonds, and the emotions that exist even when words are never spoken.",
  //   image: Image1,
  // },
  {
    titlePrefix: "Meow",
    titleItalic: "& Me",
    quote: "For love is a circle, unbroken, it seems with Meow in her spirit, he lingers in dreams.",
    floatingQuote: "Some bonds don't need words just a purr and a heartbeat.",
    description:
      "A tender story of User and her white Persian cat Meow gifted with love in Hyderabad, a companion through grief and joy, and a presence that time and distance could never erase.",
    image: Image2,
  },
  {
    titlePrefix: "Rahim Sahab -",
    titleItalic: "Before the Final Whistle",
    quote: "A life measured not in trophies, but in the hearts of those who watched him play.",
    floatingQuote: "Every game ends. Not every story does.",
    description:
      "The story of Rahim Sahab a man who gave everything to the beautiful game, and now, standing at the edge of dusk, looks back at a field full of memories, lessons, and love.",
    image: Image3,
  },
  {
    titlePrefix: "After Months",
    titleItalic: "of Silence",
    quote: "He didn't know what to say so he said everything he had been holding for months. ",
    floatingQuote: "Silence isn't empty. It's full of everything unsaid.",
    description:
      "A story about the courage it takes to speak after a long stillness of reconnection, of words finally finding their way home, and of a heart learning to be heard again.",
    image: Image4,
  },
];

const SampleStories = () => {
  const [current, setCurrent] = useState(0);
  const [direction, setDirection] = useState(0);
  const [hovered, setHovered] = useState(false);
  const autoTimerRef = useRef(null);
  const pauseTimerRef = useRef(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    autoTimerRef.current = setInterval(() => {
      setDirection(1);
      setCurrent((prev) => (prev + 1) % stories.length);
    }, 6000);
    return () => clearInterval(autoTimerRef.current);
  }, [paused]);

  const pauseAutoSlide = useCallback(() => {
    setPaused(true);
    clearTimeout(pauseTimerRef.current);
    pauseTimerRef.current = setTimeout(() => setPaused(false), 10000);
  }, []);

  const goTo = useCallback((index) => {
    if (index === current) return;
    pauseAutoSlide();
    setDirection(index > current ? 1 : -1);
    setCurrent(index);
  }, [current, pauseAutoSlide]);

  const goNext = useCallback(() => {
    pauseAutoSlide();
    setDirection(1);
    setCurrent((prev) => (prev + 1) % stories.length);
  }, [pauseAutoSlide]);

  const goPrev = useCallback(() => {
    pauseAutoSlide();
    setDirection(-1);
    setCurrent((prev) => (prev - 1 + stories.length) % stories.length);
  }, [pauseAutoSlide]);

  const story = stories[current];

  return (
    <section className="bg-charcoalBlack overflow-hidden py-20 sm:py-24 md:py-32 lg:py-48">

      {/* Section Header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 lg:px-12 text-center mb-16 md:mb-24 space-y-6">
        <div className="inline-block px-4 sm:px-6 py-2 bg-polishedPurple/10 text-polishedPurple text-xs sm:text-sm font-bold tracking-[0.3em] uppercase rounded-full border border-polishedPurple/20">
          Sample Stories
        </div>
        <h2 className="font-serif text-3xl sm:text-4xl md:text-5xl lg:text-7xl text-ghostWhite leading-tight">
          Stories that begin as moments <br className="hidden md:block" />
          and become something{" "}
          <span className="italic magic-shine">timeless.</span>
        </h2>
        <p className="text-ghostWhite/40 max-w-2xl mx-auto italic text-lg sm:text-xl font-light leading-relaxed">
          Three glimpses into how memories, imagination, and love become stories worth keeping.
        </p>
      </div>

      {/* Slider */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 lg:px-12">
        <div
          key={current}
          className="relative w-full"
          style={{
            animation: `${direction >= 0 ? "slideInRight" : "slideInLeft"} 0.7s cubic-bezier(0.22, 1, 0.36, 1) both`,
          }}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
        >
          <div className="relative w-full overflow-hidden rounded-2xl sm:rounded-3xl md:rounded-[2.5rem] border border-white/[0.07] shadow-[0_40px_120px_rgba(0,0,0,0.8)] group"
           style={{ height: "clamp(600px, 95vh, 1050px)" }}
          >

            {/* Image — full visible, no crop */}
            <img
              src={story.image}
              alt={story.titlePrefix}
              className="absolute inset-0 w-full h-full transition-all duration-1000 ease-out group-hover:scale-[1.04]"
              style={{
                objectFit: "cover",
                objectPosition: "center 20%",
                filter: hovered ? "brightness(0.45)" : "brightness(0.75)",
                transition: "filter 0.7s ease, transform 1s ease",
              }}
              />

            {/* Subtle vignette always present */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: "radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,0.55) 100%)",
              }}
            />

            {/* Bottom-up overlay deepens on hover */}
            <div
              className="absolute inset-0 pointer-events-none transition-all duration-700"
              style={{
                background: hovered
                  ? "linear-gradient(to top, rgba(5,3,15,0.96) 0%, rgba(5,3,15,0.75) 45%, rgba(5,3,15,0.20) 75%, transparent 100%)"
                  : "linear-gradient(to top, rgba(5,3,15,0.70) 0%, rgba(5,3,15,0.10) 50%, transparent 100%)",
              }}
            />

            {/* Luxury corner brackets */}
            {["top-8 left-8 border-t border-l","top-8 right-8 border-t border-r","bottom-8 left-8 border-b border-l","bottom-8 right-8 border-b border-r"].map((pos, i) => (
              <div
                key={i}
                className={`absolute w-10 h-10 ${pos} transition-all duration-700`}
                style={{ borderColor: hovered ? "rgba(167,139,250,0.6)" : "transparent" }}
              />
            ))}

            {/* Floating quote — drifts in from top */}
            <div
              className="absolute top-10 left-0 right-0 flex justify-center px-8 pointer-events-none transition-all duration-700"
              style={{
                opacity: hovered ? 1 : 0,
                transform: hovered ? "translateY(0)" : "translateY(-18px)",
              }}
            >
              <p className="font-serif italic text-white/70 text-base sm:text-lg md:text-xl tracking-wide text-center drop-shadow-[0_2px_12px_rgba(0,0,0,1)]">
                "{story.floatingQuote}"
              </p>
            </div>

            {/* Bottom content */}
            <div className="absolute bottom-0 left-0 right-0 z-10 p-8 sm:p-10 md:p-14 lg:p-16 space-y-4 sm:space-y-5">

              {/* Accent rule */}
              <div
                className="h-[1.5px] bg-violet-400 transition-all duration-700 ease-out origin-left"
                style={{ width: hovered ? "72px" : "32px", opacity: 0.8 }}
              />

              {/* Title — always visible, white */}
              <h3 className="font-serif leading-tight font-medium tracking-tight drop-shadow-[0_2px_20px_rgba(0,0,0,1)]"
                style={{ fontSize: "clamp(2rem, 5vw, 4.5rem)", color: "#f5f3ff" }}
              >
                {story.titlePrefix}{" "}
                <span className="italic magic-shine">{story.titleItalic}</span>
              </h3>

              {/* Description + Quote — revealed on hover */}
              <div
                className="overflow-hidden transition-all duration-700 ease-out space-y-4"
                style={{
                  maxHeight: hovered ? "320px" : "0px",
                  opacity: hovered ? 1 : 0,
                  transform: hovered ? "translateY(0)" : "translateY(20px)",
                }}
              >
                <p
                  className="font-light leading-relaxed max-w-2xl drop-shadow-[0_1px_8px_rgba(0,0,0,1)]"
                  style={{ fontSize: "clamp(0.95rem, 1.5vw, 1.15rem)", color: "rgba(245,243,255,0.75)" }}
                >
                  {story.description}
                </p>

                <p
                  className="font-serif italic border-l-2 border-violet-400 pl-5 leading-relaxed max-w-xl drop-shadow-[0_1px_8px_rgba(0,0,0,1)]"
                  style={{ fontSize: "clamp(1rem, 1.8vw, 1.35rem)", color: "rgba(245,243,255,0.90)" }}
                >
                  {story.quote}
                </p>
              </div>
            </div>

            {/* Purple ambient glow */}
            <div
              className="absolute bottom-0 left-1/2 -translate-x-1/2 w-3/4 h-48 rounded-full pointer-events-none transition-opacity duration-700"
              style={{
                background: "radial-gradient(ellipse, rgba(139,92,246,0.3) 0%, transparent 70%)",
                opacity: hovered ? 1 : 0.3,
                filter: "blur(60px)",
              }}
            />
          </div>
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-center gap-6 mt-10 md:mt-14">
          <button
            onClick={goPrev}
            className="w-12 h-12 rounded-full border border-white/10 bg-charcoalBlack/80 backdrop-blur-sm flex items-center justify-center text-ghostWhite/60 hover:text-white hover:border-polishedPurple/50 hover:bg-polishedPurple/10 transition-all duration-300 active:scale-90"
            aria-label="Previous story"
          >
            <ChevronLeft size={20} />
          </button>

          <div className="flex items-center gap-3">
            {stories.map((_, idx) => (
              <button
                key={idx}
                onClick={() => goTo(idx)}
                className={`rounded-full transition-all duration-500 ${
                  current === idx
                    ? "w-8 h-2.5 bg-polishedPurple shadow-lg shadow-polishedPurple/30"
                    : "w-2.5 h-2.5 bg-white/20 hover:bg-white/40"
                }`}
                aria-label={`Go to story ${idx + 1}`}
              />
            ))}
          </div>

          <button
            onClick={goNext}
            className="w-12 h-12 rounded-full border border-white/10 bg-charcoalBlack/80 backdrop-blur-sm flex items-center justify-center text-ghostWhite/60 hover:text-white hover:border-polishedPurple/50 hover:bg-polishedPurple/10 transition-all duration-300 active:scale-90"
            aria-label="Next story"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>

      {/* Closing Line */}
      <div className="text-center mt-28 md:mt-36 px-4">
        <p className="text-ghostWhite font-serif italic text-2xl sm:text-4xl">
          Every life holds stories worth remembering.
        </p>
      </div>

      <style>{`
        @keyframes slideInRight {
          from { opacity: 0; transform: translateX(60px); }
          to   { opacity: 1; transform: translateX(0); }
        }
        @keyframes slideInLeft {
          from { opacity: 0; transform: translateX(-60px); }
          to   { opacity: 1; transform: translateX(0); }
        }
      `}</style>
    </section>
  );
};

export default SampleStories;
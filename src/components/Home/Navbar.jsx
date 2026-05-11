
import React, { useState, useEffect } from "react";
import { ArrowRight, Menu, X } from "lucide-react";
import "../../styles/Hero.css";
import logoImg from "../../assets/images/Ghostlogo1.png";
import { useNavigate } from "react-router-dom";

const Navbar = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState("home");
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);

      // Detect active section
      const sections = ["home", "about", "who-it-is-for", "pricing"];
      for (const id of sections.reverse()) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= 120) {
          setActiveSection(id);
          break;
        }
      }
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Lock body when menu open
  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [menuOpen]);

  const handleNavClick = (href) => {
    setMenuOpen(false);
    const element = document.querySelector(href);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  };

  const navLinks = [
    { label: "HOME", href: "#home", id: "home" },
    { label: "WHAT IS GHOST", href: "#about", id: "about" },
    { label: "WHO'S IT FOR", href: "#who-it-is-for", id: "who-it-is-for" },
    { label: "PRICING", href: "#pricing", id: "pricing" },
  ];

  return (
    <>
      <nav
        className={`fixed top-0 left-0 w-full z-[100] transition-all duration-500 ${
          isScrolled
            ? "py-2 sm:py-2.5"
            : "py-3 sm:py-4"
        }`}
        style={{
          background: isScrolled
            ? "rgba(10, 5, 20, 0.75)"
            : "transparent",
          backdropFilter: isScrolled ? "blur(20px) saturate(180%)" : "none",
          WebkitBackdropFilter: isScrolled ? "blur(20px) saturate(180%)" : "none",
          borderBottom: isScrolled ? "1px solid rgba(147, 51, 234, 0.12)" : "1px solid transparent",
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12 lg:px-16 flex justify-between items-center text-white">

          {/* LOGO */}
          <div
            className="flex items-center cursor-pointer group"
            onClick={() => navigate("/")}
          >
            <img
              src={logoImg}
              alt="Ghostverse.ai Logo"
              className="h-7 sm:h-9 transition-transform duration-300 group-hover:scale-105"
            />
            <span className="ml-[-0.5px] text-xl sm:text-2xl font-bold logoFont hidden xs:inline transition-colors duration-300 group-hover:text-purple-400">
              hostverse.ai
            </span>
            <span className="ml-[-0.5px] text-xl sm:text-2xl font-bold logoFont xs:hidden transition-colors duration-300 group-hover:text-purple-400">
              host
            </span>
          </div>

          {/* DESKTOP MENU + BUTTON */}
          <div className="hidden md:flex items-center gap-2 lg:gap-3">
            {/* Nav links with active indicator */}
            <div className="flex items-center bg-white/[0.04] rounded-full px-1.5 py-1 border border-white/[0.06]">
              {navLinks.map((link) => (
                <a
                  key={link.id}
                  href={link.href}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavClick(link.href);
                  }}
                  className={`relative px-4 lg:px-5 py-2 rounded-full text-sm lg:text-[15px] font-medium transition-all duration-300
                    ${activeSection === link.id
                      ? "text-white bg-purple-600/20 shadow-[0_0_12px_rgba(147,51,234,0.15)]"
                      : "text-gray-400 hover:text-white"
                    }`}
                >
                  {link.label}
                  {activeSection === link.id && (
                    <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-4 h-[2px] rounded-full bg-purple-500" />
                  )}
                </a>
              ))}
            </div>

            {/* CTA Button */}
            <button
              className="relative ml-2 lg:ml-3 flex items-center gap-2 px-5 lg:px-6 py-2.5 rounded-full text-sm lg:text-[15px] font-semibold text-white overflow-hidden group transition-all duration-300 hover:shadow-[0_0_25px_rgba(147,51,234,0.35)]"
              style={{
                background: "linear-gradient(135deg, #7c3aed 0%, #9333ea 50%, #a855f7 100%)",
              }}
              onClick={() => navigate("/signup")}
            >
              <span className="relative z-10">START STORY</span>
              <ArrowRight className="relative z-10 w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5" />
              {/* Shimmer effect */}
              <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
            </button>
          </div>

          {/* MOBILE HAMBURGER */}
          <button
            className="md:hidden z-[110] min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg hover:bg-white/10 transition-colors"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle menu"
          >
            {menuOpen ? (
              <X size={22} className="text-white" />
            ) : (
              <Menu size={22} className="text-white" />
            )}
          </button>
        </div>
      </nav>

      {/* MOBILE MENU BACKDROP */}
      <div
        className={`fixed inset-0 bg-black/60 backdrop-blur-sm z-[90] md:hidden transition-opacity duration-300 ${
          menuOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        onClick={() => setMenuOpen(false)}
      />

      {/* MOBILE DROPDOWN MENU */}
      <div
        className={`fixed top-0 right-0 h-full w-72 sm:w-80 z-[95] md:hidden transition-transform duration-300 ease-out ${
          menuOpen ? "translate-x-0" : "translate-x-full"
        }`}
        style={{
          background: "linear-gradient(180deg, rgba(10, 5, 20, 0.98) 0%, rgba(15, 8, 30, 0.98) 100%)",
          backdropFilter: "blur(24px)",
          borderLeft: "1px solid rgba(147, 51, 234, 0.15)",
        }}
      >
        <div className="flex flex-col h-full pt-20 px-6 pb-8">
          {/* Nav links */}
          <div className="flex flex-col gap-1">
            {navLinks.map((link) => (
              <a
                key={link.id}
                href={link.href}
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick(link.href);
                }}
                className={`flex items-center gap-3 px-4 py-3.5 rounded-xl text-base font-medium transition-all duration-300 ${
                  activeSection === link.id
                    ? "text-white bg-purple-600/15 border border-purple-500/20"
                    : "text-gray-400 hover:text-white hover:bg-white/5"
                }`}
              >
                {activeSection === link.id && (
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-500 shadow-[0_0_6px_rgba(147,51,234,0.6)]" />
                )}
                {link.label}
              </a>
            ))}
          </div>

          {/* Divider */}
          <div className="my-6 h-px bg-gradient-to-r from-transparent via-purple-500/20 to-transparent" />

          {/* CTA */}
          <button
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl text-white font-semibold transition-all duration-300 hover:shadow-[0_0_20px_rgba(147,51,234,0.3)]"
            style={{
              background: "linear-gradient(135deg, #7c3aed 0%, #9333ea 50%, #a855f7 100%)",
            }}
            onClick={() => {
              setMenuOpen(false);
              navigate("/signup");
            }}
          >
            START STORY
            <ArrowRight size={16} />
          </button>

          {/* Footer */}
          <p className="mt-auto text-center text-gray-600 text-xs">
            © Ghostverse.ai
          </p>
        </div>
      </div>
    </>
  );
};

export default Navbar;
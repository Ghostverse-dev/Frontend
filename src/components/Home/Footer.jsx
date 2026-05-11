import React from "react";
import { MessageCircle, Send } from "lucide-react";
import { FaGoogle, FaInstagram, FaYoutube, FaFacebook } from "react-icons/fa";
import { FaXTwitter, FaWhatsapp } from "react-icons/fa6";
import { Link, useNavigate } from "react-router-dom";

const Footer = () => {
  const navigate = useNavigate();

  const handleSignUpClick = () => {
    navigate("/signup");
  };

  const socialLinks = [
    { Icon: FaFacebook, href: "https://www.facebook.com/profile.php?id=61574395065364" },
    { Icon: FaXTwitter, href: "https://x.com/GhostverseAi" },
    { Icon: FaGoogle, href: "https://ghostverse.ai/" },
    { Icon: FaInstagram, href: "https://www.instagram.com/ghostverse.studio/" },
    // { Icon: FaYoutube, href: "#" },
  ];

  return (
    <footer className="relative bg-charcoalBlack text-ghostWhite/40 py-32 border-t border-ghostWhite/5 overflow-hidden">
      {/* Ambient Glow */}
      <div className="absolute bottom-0 right-0 w-[600px] h-[600px] bg-polishedPurple/5 rounded-full blur-[140px]" />

      <div className="max-w-7xl mx-auto px-6 md:px-12 relative z-10">
        {/* TOP GRID */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-16 md:gap-24 mb-32">
          {/* BRAND */}
          <div className="space-y-8">
            <h2 className="font-serif text-4xl text-ghostWhite">
              Ghostverse.ai
            </h2>
            <p className="text-2xl italic leading-relaxed max-w-lg font-light">
              One day, your child will ask, <br />
              <span className="text-ghostWhite font-medium">
                "Tell me a story about when I was little."
              </span>{" "}
              <br />
              Ghost helps you answer beautifully.
            </p>
          </div>

          {/* NAVIGATION */}
          <div>
            <h3 className="text-xs uppercase tracking-[0.35em] text-ghostWhite mb-8 font-bold">
              Navigation
            </h3>
            <ul className="space-y-5 text-lg font-light">
              <li>
                <a href="#home" className="hover:text-polishedPurple transition-colors">
                  Home
                </a>
              </li>
              <li>
                <a href="#about" className="hover:text-polishedPurple transition-colors">
                  About Us
                </a>
              </li>
              <li>
                <a href="#pricing" className="hover:text-polishedPurple transition-colors">
                  Pricing
                </a>
              </li>
            </ul>
          </div>

          {/* CONTACT */}
          <div>
            <h3 className="text-xs uppercase tracking-[0.35em] text-ghostWhite mb-8 font-bold">
              Contact
            </h3>
            <div className="space-y-4 text-lg font-light mb-8">
              <p className="text-ghostWhite/60">support@ghostverse.ai</p>
            </div>

            <a 
              href="https://wa.me/919717111009" 
              target="_blank" 
              rel="noopener noreferrer"
              className="inline-flex items-center gap-3 px-6 py-3 rounded-full bg-green-600/20 text-green-400 border border-green-500/30 hover:bg-green-600 hover:text-white transition-all"
            >
              <FaWhatsapp className="w-5 h-5" />
              <span className="font-medium tracking-wide text-[0.9rem]">Chat on WhatsApp</span>
            </a>
          </div>

          {/* LOCATION & SOCIAL */}
          <div>
            {/* <h3 className="text-xs uppercase tracking-[0.35em] text-ghostWhite mb-8 font-bold">
              Location
            </h3>
            <p className="text-lg font-light leading-relaxed mb-10">
              B block, <br />
              Cyber Gateways, <br />
              Hitech City <br />
              Hyderabad, Telangana <br />
              India
            </p> */}

            <h3 className="text-xs uppercase tracking-[0.35em] text-ghostWhite mb-8 font-bold">
              Follow
            </h3>
            <div className="flex gap-4">
              {socialLinks.map(({ Icon, href }, i) => (
                <a
                  key={i}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-11 h-11 rounded-full border border-ghostWhite/20 flex items-center justify-center hover:bg-ghostWhite hover:text-charcoalBlack transition-all"
                >
                  <Icon size={18} />
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* LEGAL LINKS */}
        <div className="border-t border-ghostWhite/5 w-full">
          <div className="flex items-center justify-between w-full min-h-[80px] px-6 text-sm">
            <p className="flex items-center h-full" style={{ marginLeft: "-24px" }}>
              © 2026 Ghostverse. All rights reserved
            </p>
            <div className="flex items-center gap-3 h-full" style={{ marginRight: "-24px" }}>
              <Link to="/privacy-policy" className="hover:text-polishedPurple transition-colors">
                Privacy Policy
              </Link>
              <span>|</span>
              <Link to="/terms-conditions" className="hover:text-polishedPurple transition-colors">
                Terms & Conditions
              </Link>
            </div>
          </div>
        </div>

        {/* BOTTOM BAR */}
        <div className="pt-16 border-t border-ghostWhite/5 flex flex-col md:flex-row justify-between items-center gap-10 text-xs uppercase tracking-[0.4em]">
          <p>© 2026 — GHOSTVERSE.AI</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
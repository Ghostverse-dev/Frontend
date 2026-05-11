import React from "react";
import {
  Baby,
  Heart,
  Home,
  User,
  PenTool,
  Gift,
} from "lucide-react";

const WhoItIsFor = () => {
  const personas = [
    {
      icon: Baby,
      title: "For Parents",
      description: "Capture fleeting childhood moments.",
    },
    {
      icon: Heart,
      title: "For Partners",
      description: "Retell love in a form that lasts.",
    },
    {
      icon: Home,
      title: "For Families",
      description: "Keep memories alive across generations.",
    },
    {
      icon: User,
      title: "For Individuals",
      description: "Make your story feel tangible.",
    },
    {
      icon: PenTool,
      title: "For Creators",
      description: "Build stories with meaning, not templates.",
    },
    {
      icon: Gift,
      title: "For Anyone",
      description: "Turn moments, people, and memories into keepsakes.",
    },
  ];

  return (
    <section id="who-it-is-for" className="py-24 md:py-32 bg-[#070713] text-white">
      <div className="max-w-6xl mx-auto px-6">

        {/* Header */}
        <div className="text-center mb-20">
          <h2 className="text-4xl md:text-5xl font-serif font-medium text-white">
            Who Ghost is for
          </h2>

          <p className="mt-6 text-lg text-white/60 max-w-2xl mx-auto leading-relaxed">
            Stories that preserve what matters for every kind of bond, memory, and milestone.
          </p>
        </div>

        {/* Grid */}
        <div className="grid md:grid-cols-3 gap-8">
          {personas.map((item, i) => {
            const Icon = item.icon;
            return (
              <div
                key={i}
                className="
                  group
                  p-10
                  rounded-2xl
                  border border-white/10
                  bg-white/[0.02]
                  backdrop-blur-md
                  text-center
                  transition-all duration-500
                  hover:border-purple-400/30
                  hover:shadow-[0_0_40px_rgba(139,92,246,0.15)]
                "
              >
                {/* Icon */}
                <div className="flex justify-center mb-6">
                  <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/20">
                    <Icon
                      size={36}
                      className="text-purple-400 drop-shadow-[0_0_12px_rgba(168,85,247,0.8)]"
                    />
                  </div>
                </div>

                {/* Title */}
                <h3 className="text-xl font-semibold mb-3 text-white">
                  {item.title}
                </h3>

                {/* Description */}
                <p className="text-white/60 leading-relaxed text-base">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
};

export default WhoItIsFor;
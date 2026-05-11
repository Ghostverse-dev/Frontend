import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ZoomIn, X } from 'lucide-react';

import twoDCartoon from '../../assets/images/Art-styles/2D-Cartoon.jpg';
import anime from '../../assets/images/Art-styles/Anime.jpg';
import arcaneInspiredPainterly from '../../assets/images/Art-styles/Arcane-inspired-painterly.jpg';
import boldSoviet from '../../assets/images/Art-styles/Bold Soviet.jpg';
import charcoalInkNoirSketch from '../../assets/images/Art-styles/Charcoal&Ink-Noir-Sketch.jpg';
import darkFantasy from '../../assets/images/Art-styles/Dark-Fantasy.jpg';
import epicFantasyOilPainting from '../../assets/images/Art-styles/Epic-Fantasy-Oil-Painting.jpg';
import hyperrealistic from '../../assets/images/Art-styles/hyperrealistic.png';
import mixedMedia from '../../assets/images/Art-styles/mixed-media.png';
import playfulCartoonWhimsy from '../../assets/images/Art-styles/playful-cartoon-whimsy.png';
import sketch from '../../assets/images/Art-styles/sketch.png';
import softWatercolor from '../../assets/images/Art-styles/soft-watercolor.png';

const artStyleMap = {
  "2D Cartoon": twoDCartoon,
  "Anime": anime,
  "Arcane-inspired painterly": arcaneInspiredPainterly,
  "Bold Soviet": boldSoviet,
  "Charcoal & Ink Noir Sketch": charcoalInkNoirSketch,
  "Dark Fantasy": darkFantasy,
  "Epic Fantasy Oil Painting": epicFantasyOilPainting,
  "hyperrealistic": hyperrealistic,
  "mixed media": mixedMedia,
  "playful cartoon & whimsy": playfulCartoonWhimsy,
  "sketch": sketch,
  "soft watercolor": softWatercolor,
};

const ArtStyleSelector = ({ artStyles, selectedArtStyle, setSelectedArtStyle, loading }) => {
  const [zoomedImage, setZoomedImage] = useState(null);

  React.useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setZoomedImage(null);
      }
    };
    if (zoomedImage) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [zoomedImage]);

  return (
    <>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {artStyles.map((style) => {
          const isSelected = selectedArtStyle === style;
          const imageSrc = artStyleMap[style] || artStyleMap["2D Cartoon"]; // fallback

          return (
            <motion.div
              key={style}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => !loading && setSelectedArtStyle(style)}
              className={`relative h-32 md:h-40 w-full rounded-xl overflow-hidden cursor-pointer transition-all duration-300 ${
                isSelected 
                  ? 'border-2 border-[#1C4D8D] shadow-[0_0_15px_rgba(28,77,141,0.5)]' 
                  : 'border border-gray-800/60 hover:border-gray-500/50'
              } ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {/* Background Image */}
              <img 
                src={imageSrc} 
                alt={style} 
                className={`w-full h-full object-cover transition-transform duration-500 hover:scale-110 ${isSelected ? 'scale-105' : ''}`}
              />
              
              {/* Overlay Gradient */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent pointer-events-none" />

              {/* Label Chip */}
              <div className="absolute bottom-2 left-2 z-10 max-w-[80%]">
                <div className={`px-2.5 py-1 rounded-full backdrop-blur-md text-[10px] sm:text-[11px] font-medium transition-colors truncate ${
                  isSelected ? 'bg-[#1C4D8D]/90 text-white border border-[#1C4D8D]' : 'bg-black/50 text-gray-200 border border-gray-700/50'
                }`}>
                  {style}
                </div>
              </div>

              {/* Zoom Icon */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setZoomedImage({ src: imageSrc, alt: style });
                }}
                disabled={loading}
                className="absolute top-2 right-2 p-1.5 rounded-full bg-black/40 text-gray-300 hover:text-white hover:bg-black/60 transition-all backdrop-blur-sm z-10"
              >
                <ZoomIn size={14} />
              </button>
            </motion.div>
          );
        })}
      </div>

      {/* Zoom Modal */}
      <AnimatePresence>
        {zoomedImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setZoomedImage(null)}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-sm p-4"
          >
            <button 
              className="absolute top-4 right-4 sm:top-8 sm:right-8 p-2 rounded-full bg-gray-900/50 text-white hover:bg-gray-800 transition-colors z-[101]"
              onClick={() => setZoomedImage(null)}
            >
              <X size={24} />
            </button>
            
            <motion.img
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              src={zoomedImage.src}
              alt={zoomedImage.alt}
              className="max-w-full max-h-[85vh] object-contain rounded-xl shadow-2xl relative z-[100]"
              onClick={(e) => e.stopPropagation()} 
            />
            
            <motion.div 
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.1 }}
              className="absolute bottom-8 left-1/2 -translate-x-1/2 bg-black/70 px-6 py-2 rounded-full backdrop-blur-md z-[100]"
            >
              <span className="text-white font-medium capitalize">{zoomedImage.alt}</span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default ArtStyleSelector;

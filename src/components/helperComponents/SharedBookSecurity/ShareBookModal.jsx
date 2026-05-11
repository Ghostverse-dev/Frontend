import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  FacebookIcon,
  WhatsappIcon,
  EmailIcon,
  TelegramIcon,
  LinkedinIcon,
  PinterestIcon,
  RedditIcon,
  TwitterIcon
} from 'react-share';
import { Copy, Check, X, Download, Share } from 'lucide-react';

export default function ShareBookModal({ showModal, setShowModal, shareUrl }) {
  const [copied, setCopied] = useState(false);
  
  const shareMessage = "Check out this amazing book from Ghostverse! 📖✨";
  const fullShareText = `${shareMessage}\n\nRead it here: ${shareUrl}`;

  if (!showModal) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={() => setShowModal(false)}>
      <div 
        className="bg-gray-900 border border-gray-700 rounded-2xl p-5 md:p-6 w-full max-w-md max-h-[90vh] overflow-y-auto shadow-2xl relative custom-scrollbar"
        onClick={(e) => e.stopPropagation()}
      >
        <button 
          onClick={() => setShowModal(false)}
          className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors"
        >
          <X size={20} />
        </button>
        
        <h3 className="text-xl font-bold text-white mb-6 text-center">Share Your Book</h3>

        <div className="flex flex-col items-center justify-center mb-6">
          <div className="bg-white p-3 rounded-xl mb-3 shadow-md">
            <QRCodeSVG 
              id="qr-code-svg"
              value={shareUrl} 
              size={140}
              bgColor={"#ffffff"}
              fgColor={"#000000"}
              level={"Q"}
              includeMargin={false}
            />
          </div>
          
          <div className="flex flex-wrap justify-center gap-2 md:gap-3 mt-2">
            <button 
              onClick={() => {
                const svg = document.getElementById("qr-code-svg");
                const svgData = new XMLSerializer().serializeToString(svg);
                const canvas = document.createElement("canvas");
                const ctx = canvas.getContext("canvas");
                const img = new Image();
                
                img.onload = () => {
                  canvas.width = img.width;
                  canvas.height = img.height;
                  const canvasCtx = canvas.getContext("2d");
                  canvasCtx.fillStyle = "#ffffff";
                  canvasCtx.fillRect(0, 0, canvas.width, canvas.height);
                  const padding = 20;
                  canvas.width = img.width + padding * 2;
                  canvas.height = img.height + padding * 2;
                  canvasCtx.fillStyle = "#ffffff";
                  canvasCtx.fillRect(0, 0, canvas.width, canvas.height);
                  canvasCtx.drawImage(img, padding, padding);

                  const pngFile = canvas.toDataURL("image/png");
                  const downloadLink = document.createElement("a");
                  downloadLink.download = "ghostverse-book-qr.png";
                  downloadLink.href = `${pngFile}`;
                  downloadLink.click();
                };
                img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgData)));
              }}
              className="flex items-center gap-2 text-xs text-purple-400 hover:text-purple-300 transition-colors font-medium bg-purple-500/10 hover:bg-purple-500/20 px-3 py-1.5 rounded-full"
            >
              <Download size={14} />
              Download Image
            </button>

            {/* Native share for supported browsers to attach the image */}
            <button 
              onClick={async () => {
                const svg = document.getElementById("qr-code-svg");
                const svgData = new XMLSerializer().serializeToString(svg);
                const canvas = document.createElement("canvas");
                const img = new Image();
                
                img.onload = () => {
                  canvas.width = img.width;
                  canvas.height = img.height;
                  const canvasCtx = canvas.getContext("2d");
                  canvasCtx.fillStyle = "#ffffff";
                  canvasCtx.fillRect(0, 0, canvas.width, canvas.height);
                  const padding = 20;
                  canvas.width = img.width + padding * 2;
                  canvas.height = img.height + padding * 2;
                  canvasCtx.fillStyle = "#ffffff";
                  canvasCtx.fillRect(0, 0, canvas.width, canvas.height);
                  canvasCtx.drawImage(img, padding, padding);

                  canvas.toBlob(async (blob) => {
                    if (!blob) return;
                    const file = new File([blob], "ghostverse-book-qr.png", { type: "image/png" });
                    
                    const shareData = {
                      title: "Ghostverse Book",
                      text: fullShareText,
                      files: [file]
                    };

                    // Check if native share with files is supported
                    if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
                      try {
                        await navigator.share(shareData);
                      } catch (err) {
                        console.error("Error sharing natively:", err);
                      }
                    } else {
                      alert("Your browser does not support attaching images directly to apps. Please use 'Download Image' instead.");
                    }
                  }, "image/png");
                };
                img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgData)));
              }}
              className="flex items-center gap-2 text-xs text-blue-400 hover:text-blue-300 transition-colors font-medium bg-blue-500/10 hover:bg-blue-500/20 px-3 py-1.5 rounded-full"
              title="Share with QR image attached (Mobile / Supported Browsers)"
            >
              <Share size={14} />
              Share with App
            </button>
          </div>
        </div>
        
        <p className="text-gray-400 text-xs text-center mb-3">Or share full message via link:</p>
        <div className="flex flex-wrap justify-center gap-3 md:gap-4 mb-6 md:mb-8">
          <a
            href={`https://api.whatsapp.com/send?text=${encodeURIComponent(fullShareText)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:scale-110 transition-transform w-[40px] h-[40px] md:w-[48px] md:h-[48px]"
          >
            <WhatsappIcon size="100%" round />
          </a>

          <a
            href={`https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareMessage)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:scale-110 transition-transform w-[40px] h-[40px] md:w-[48px] md:h-[48px]"
          >
            <TelegramIcon size="100%" round />
          </a>

          <a
            href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:scale-110 transition-transform w-[40px] h-[40px] md:w-[48px] md:h-[48px]"
          >
            <LinkedinIcon size="100%" round />
          </a>

          <a
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:scale-110 transition-transform w-[40px] h-[40px] md:w-[48px] md:h-[48px]"
          >
            <FacebookIcon size="100%" round />
          </a>

          <a
            href={`https://reddit.com/submit?url=${encodeURIComponent(shareUrl)}&title=${encodeURIComponent(shareMessage)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:scale-110 transition-transform w-[40px] h-[40px] md:w-[48px] md:h-[48px]"
          >
            <RedditIcon size="100%" round />
          </a>

          <a
            href={`https://pinterest.com/pin/create/button/?url=${encodeURIComponent(shareUrl)}&description=${encodeURIComponent(shareMessage)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:scale-110 transition-transform w-[40px] h-[40px] md:w-[48px] md:h-[48px]"
          >
            <PinterestIcon size="100%" round />
          </a>

          <a
            href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareMessage)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:scale-110 transition-transform w-[40px] h-[40px] md:w-[48px] md:h-[48px]"
          >
            <TwitterIcon size="100%" round />
          </a>

          <a
            href={`mailto:?subject=${encodeURIComponent("Check out this amazing book from Ghostverse!")}&body=${encodeURIComponent(fullShareText)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:scale-110 transition-transform w-[40px] h-[40px] md:w-[48px] md:h-[48px]"
          >
            <EmailIcon size="100%" round />
          </a>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-2 bg-gray-800 p-2 rounded-lg border border-gray-700">
          <input 
            type="text" 
            value={shareUrl} 
            readOnly 
            className="w-full sm:flex-1 bg-transparent text-gray-300 text-[10px] sm:text-sm outline-none px-2 overflow-hidden text-ellipsis whitespace-nowrap text-center sm:text-left py-1 sm:py-0"
          />
          <button
            onClick={handleCopy}
            className="w-full sm:w-auto flex justify-center items-center gap-1.5 bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-md transition-colors text-sm font-medium shrink-0"
          >
            {copied ? <><Check size={16} /> Copied!</> : <><Copy size={16} /> Copy</>}
          </button>
        </div>
      </div>
    </div>
  );
}

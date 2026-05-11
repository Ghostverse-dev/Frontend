import { useState } from "react";
import { X, Loader } from "lucide-react";
import api from "../../../services/axiosInstance";
import Ghostlogo from "../../../assets/images/Ghostlogo1.png";

const CoverImagePickerModal = ({ storyData, storyId, onClose, onUpdated }) => {
  const [saving, setSaving] = useState(false);
  const [selectedId, setSelectedId] = useState(null);

  const characterImages = (storyData?.pages || [])
    .filter(p => p.characterImage?.s3Url)
    .map(p => ({
      imageId: p.characterImage._id,
      url: p.characterImage.s3Url,
      pageNumber: p.pageNumber,
    }));

  const handleSelect = async (imageId) => {
    try {
      setSaving(true);
      setSelectedId(imageId);
      const res = await api.put(`/api/v1/story/${storyId}/cover-image`, { imageId });
      if (res.data?.success) {
        await onUpdated();
        onClose();
      }
    } catch (err) {
      console.error('Failed to set cover image:', err);
      alert(err.response?.data?.message || 'Failed to update cover image');
    } finally {
      setSaving(false);
      setSelectedId(null);
    }
  };

  // Full-screen generating overlay
  if (saving) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/80">
        <div className="relative mb-6">
          <img src={Ghostlogo} alt="Ghost Logo" className="w-20 h-20 animate-bounce" />
        </div>
        <p className="text-white text-xl font-semibold">Creating cover with title…</p>
        <p className="text-gray-400 text-sm mt-2">This may take a moment. Please wait.</p>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70">
      <div className="bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl w-full max-w-2xl mx-4 max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-700">
          <div>
            <h2 className="text-white text-lg font-bold">Choose Cover Image</h2>
            <p className="text-gray-400 text-xs mt-1">The title will be added to the selected image</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition p-1"
          >
            <X size={22} />
          </button>
        </div>

        {/* Grid */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {characterImages.length === 0 ? (
            <p className="text-gray-400 text-center py-8">No character images found in this story.</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {characterImages.map((img) => (
                <button
                  key={img.imageId}
                  onClick={() => handleSelect(img.imageId)}
                  disabled={saving}
                  className={`relative group rounded-xl overflow-hidden border-2 transition-all hover:scale-[1.03] border-gray-700 hover:border-purple-500`}
                >
                  <img
                    src={img.url}
                    alt={`Page ${img.pageNumber}`}
                    className="w-full aspect-[3/4] object-cover"
                  />
                  {/* Overlay label */}
                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent px-3 py-2">
                    <span className="text-white text-xs font-semibold">Page {img.pageNumber}</span>
                  </div>
                  {/* Hover overlay */}
                  <div className="absolute inset-0 bg-purple-600/0 group-hover:bg-purple-600/20 transition-colors flex items-center justify-center">
                    <span className="text-white text-sm font-semibold opacity-0 group-hover:opacity-100 transition-opacity">Set as Cover</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CoverImagePickerModal;

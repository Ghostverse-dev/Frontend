import React, { useState, useRef } from "react";
import api from "../../services/axiosInstance";
import { X, Upload, ImagePlus, Sparkles, Type } from "lucide-react";
import Logo from "../../assets/images/Ghostlogo1.png";

// Edit Modal Component with optional reference image + cover title editing
const EditModal = ({ page, usageLeft, isCoverPage, isBackCoverPage, storyId, currentTitle, onClose, onUpdated, onSubscriptionError }) => {
  const [prompt, setPrompt] = useState("");
  const [title, setTitle] = useState(currentTitle || "");
  const [loading, setLoading] = useState(false);
  const [titleSaving, setTitleSaving] = useState(false);
  const [titleSaved, setTitleSaved] = useState(false);
  const [error, setError] = useState("");
  const [referenceFile, setReferenceFile] = useState(null);
  const [referencePreview, setReferencePreview] = useState(null);
  const refFileInput = useRef(null);

  const handleReferenceSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setReferenceFile(file);
    setReferencePreview(URL.createObjectURL(file));
  };

  const removeReference = () => {
    setReferenceFile(null);
    setReferencePreview(null);
    if (refFileInput.current) refFileInput.current.value = "";
  };

  // Save title only (no credits consumed)
  const handleSaveTitle = async () => {
    if (!title.trim()) {
      setError("Title cannot be empty.");
      return;
    }
    try {
      setTitleSaving(true);
      setError("");
      await api.patch(`/api/v1/story/${storyId}/field`, {
        field: "title",
        value: title.trim(),
      });
      setTitleSaved(true);
      setTimeout(() => setTitleSaved(false), 5000);
      await onUpdated?.();
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to update title.");
    } finally {
      setTitleSaving(false);
    }
  };

  // Apply image edit (consumes credits)
  const handleApply = async () => {
    try {
      setLoading(true);
      setError("");

      const ImageID = page.characterImage._id;

      let res;

      let finalPrompt = prompt;
      if (isCoverPage && prompt.trim() !== "") {
        finalPrompt = `${prompt}. replace the title with this '${title}' onto the image, selecting typography that matches the image's tone, atmosphere, and artistic style for a cohesive visual look.`;
      }
      if (isBackCoverPage && prompt.trim() !== "") {
        finalPrompt = `${prompt} without changing the logo ghostverse and the line with the qr`;
      }

      if (referenceFile) {
        // Use the new edit-with-reference endpoint (multipart)
        const fd = new FormData();
        fd.append("characterImageId", ImageID);
        fd.append("prompt", finalPrompt);
        fd.append("reference", referenceFile);

        res = await api.post("/api/v1/images/edit-with-reference", fd, {
          headers: { "Content-Type": "multipart/form-data" },
          timeout: 600000, // 10 minutes
        });
      } else {
        // Use the original edit endpoint (JSON)
        res = await api.post("/api/v1/images/edit", {
          characterImageId: ImageID,
          prompt: finalPrompt,
        });
      }

      if (res.data?.success) {
        await onUpdated?.();
        onClose();
      } else {
        setError(res.data?.message);
      }
    } catch (err) {
      console.error(err);
      // Handle subscription/credit errors
      if (err.response?.status === 402 && err.response?.data?.subscriptionState) {
        onSubscriptionError?.({
          message: err.response.data.message,
          subscriptionState: err.response.data.subscriptionState,
        });
      } else {
        setError(err.response?.data?.message || "Edit failed");
      }
    } finally {
      setLoading(false);
    }
  };



  const currentImageUrl = page.characterImage?.s3Url;

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
      <div className="bg-gray-900 text-white rounded-2xl w-full max-w-2xl p-6 relative max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-white">
          <X size={20} />
        </button>

        <h2 className="text-2xl font-bold mb-4">
          {isCoverPage ? "Edit Cover Page" : `Edit Image (Page ${page.pageNumber})`}
        </h2>

        {/* Cover Title Edit Section */}
        {isCoverPage && (
          <div className="mb-5 p-4 rounded-xl border border-purple-500/30 bg-purple-950/10">
            <label className="flex items-center gap-2 mb-1 text-sm font-medium text-purple-300">
              <Type size={16} />
              Edit Cover Title
              {/* <span className="text-gray-500 font-normal text-xs ml-1">(no credits used)</span> */}
            </label>
            <p className="text-xs text-gray-400 mb-2 ml-1">Change the title and save</p>
            <div className="flex gap-2">
              <input
                type="text"
                value={title}
                onChange={(e) => { setTitle(e.target.value); setTitleSaved(false); }}
                disabled={titleSaving || loading}
                placeholder="Enter new title..."
                className="flex-1 px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:border-purple-500 text-sm disabled:opacity-50"
              />
              <button
                onClick={handleSaveTitle}
                disabled={titleSaving || loading || !title.trim() || title.trim() === (currentTitle || "").trim()}
                className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-sm font-semibold disabled:opacity-40 transition-all whitespace-nowrap"
              >
                {titleSaving ? "Saving..." : titleSaved ? "✓ Saved" : "Save Title"}
              </button>
            </div>
            {titleSaved && (
              <p className="text-xs text-green-400 mt-2 ml-1 animate-pulse">✅ Title saved! Now write a prompt "change" to change the cover image and click Apply Edits.</p>
            )}
          </div>
        )}

        <div className="mb-4">
          <p className="mb-2 text-sm text-gray-300">Current image:</p>
          {currentImageUrl ? (
            <div className="relative">
              <img
                src={currentImageUrl}
                alt={`Page ${page.pageNumber}`}
                className="w-full max-h-64 object-contain rounded-lg bg-black/40"
              />
              {loading && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/70 rounded-lg">
                  <img
                    src={Logo}
                    alt="Loading..."
                    className="w-24 h-24 animate-bounce"
                  />
                </div>
              )}
            </div>
          ) : (
            <div className="w-full h-48 rounded-lg bg-gray-800 flex items-center justify-center text-gray-500">
              No character image on this page.
            </div>
          )}
        </div>

        {/* Reference Image Upload (Optional) */}
        <div className="mb-4">
          <label className="block mb-2 text-sm font-medium">
            Reference Image <span className="text-gray-500 font-normal">(optional — style guide for the edit)</span>
          </label>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            ref={refFileInput}
            onChange={handleReferenceSelect}
          />
          {referencePreview ? (
            <div className="relative inline-block">
              <img
                src={referencePreview}
                alt="Reference"
                className="max-h-36 rounded-lg border border-purple-500/50 object-contain bg-black/40"
              />
              <button
                onClick={removeReference}
                className="absolute -top-2 -right-2 w-6 h-6 bg-red-600 hover:bg-red-500 rounded-full flex items-center justify-center z-10"
                title="Remove reference"
              >
                <X size={14} className="text-white" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => refFileInput.current?.click()}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg border-2 border-dashed border-gray-700 hover:border-purple-500 bg-gray-800/50 hover:bg-gray-800 text-gray-400 hover:text-purple-400 transition-all text-sm disabled:opacity-50"
            >
              <ImagePlus size={18} />
              Upload Reference Image
            </button>
          )}
        </div>

        <div className="mb-4">
          <label className="block mb-1 text-sm font-medium">
            Enter Prompt to Edit Image:
          </label>
          <p className="text-xs text-gray-400 mb-2 ml-1">Write a prompt and click Apply Edits</p>
          <textarea
            rows={4}
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Enter your prompt here..."
            className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:border-purple-500 text-sm"
          />
        </div>

        {/*  */}
        {error && <p className="text-sm text-red-400 mb-3">{error}</p>}


        <div className="flex justify-end gap-3 mt-4">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-sm font-medium"
            disabled={loading}>
            Cancel
          </button>
          <button
            onClick={handleApply}
            className="px-5 py-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-sm font-semibold disabled:opacity-60"
            disabled={loading || !currentImageUrl || !prompt.trim()}>
            {loading ? (
              "Editing..."
            ) : (
              <span className="flex items-center gap-1.5">
                {referenceFile ? "Apply with Reference" : "Apply Edits"} {!usageLeft?.unlimited && <><Sparkles size={16} />{usageLeft?.creditCost?.edits ?? 1}</>}
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditModal;

// import {
//   Check,
//   ArrowRight,
//   FileText,
//   BookOpen,
//   Smile,
//   RefreshCcw,
//   Edit,
//   Eraser,
//   Image
// } from "lucide-react";

// const CREDIT_COST_LABELS = {
//   perPage:       { label: "pages",         icon: FileText },
//   cover:         { label: "cover",         icon: BookOpen },
//   backgrounds:   { label: "backgrounds",   icon: Image },
//   faceSwaps:     { label: "face swaps",    icon: Smile },
//   regenerations: { label: "re-creates",    icon: RefreshCcw },
//   edits:         { label: "edits",         icon: Edit },
//   erases:        { label: "erases",        icon: Eraser },
// };

// const PlanCard = ({ plan, active, onSelect, onAction, loading, disabled }) => {
  
//   // Calculate total books credits=====================================
//   const totalCredits = plan.totalCredits ?? 0;

// const perPage = plan.creditCost?.perPage ?? 1;
// const backgrounds = plan.creditCost?.backgrounds ?? 1;
// const cover = plan.creditCost?.cover ?? 1;

// // assume standard book size (you can make dynamic later)
// const PAGES_PER_BOOK = 22;

// // cost for ONE BOOK
// const costPerBook =
//   (perPage * PAGES_PER_BOOK) +
//   (backgrounds * PAGES_PER_BOOK) +
//   (cover * 2);

// // how many FULL books user can create
// const totalBooks = costPerBook > 0
//   ? Math.floor(totalCredits / costPerBook)
//   : 0;

// // total pages user can generate (INCLUDING cover logic)
// const totalPages = totalBooks * PAGES_PER_BOOK;
// // ====================================================
//   return (
//     <div
//       onMouseEnter={disabled ? undefined : onSelect}
//       onClick={disabled ? undefined : onSelect}
//       className={`
//         relative rounded-2xl p-8 transition-all duration-300
//         backdrop-blur-xl bg-gradient-to-b from-white/10 to-white/5
//         border border-white/10
//         ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
//         ${active && !disabled ? "ring-2 ring-purple-500 shadow-xl" : ""}
//         ${!active && !disabled ? "hover:border-white/20" : ""}
//       `}
//     >
//       {/* Badge */}
//       {plan.badge && (
//         <div className="absolute -top-3 right-6 bg-purple-600 text-white text-xs px-4 py-1 rounded-full font-semibold">
//           {plan.badge}
//         </div>
//       )}

//       {/* Header */}
//       <div className="mb-6">
//         <h3 className="text-xl font-semibold text-white">{plan.name}</h3>
//         {plan.description && (
//           <p className="text-white/60 text-sm mt-1">{plan.description}</p>
//         )}
//       </div>

//       {/* Price */}
//       <div className="mb-6">
//         <div className="flex items-end gap-2">
//           <span className="text-4xl font-bold text-white">
//             ₹{plan.price}
//           </span>
//         </div>
//       </div>

//       {/* Credits & Capacity */}
//       <ul className="space-y-2 mb-8">
//         {plan.totalCredits != null && (
//           <li className="flex items-center gap-3 text-white/80 text-sm">
//             <Check className="w-4 h-4 text-purple-400 shrink-0" />
//             <span><span className="text-white font-semibold">{plan.totalCredits}</span> Total Credits</span>
//           </li>
//         )}
//         {Object.entries(plan.creditCost || {})
//           .filter(([key, value]) => value > 0 && key !== "cover" && key !== "backgrounds")
//           .map(([key, cost]) => {
//             const meta = CREDIT_COST_LABELS[key] || { label: key, icon: "⚡" };
//             const Icon = meta.icon;
            
//             const capacity = plan.totalCredits != null && cost > 0
//               ? Math.floor(plan.totalCredits / cost)
//               : null;
            
//             return (
//               <li key={key} className="flex items-start gap-3 text-white/70 text-sm">
//                 <Icon className="w-4 h-4 mt-0.5 text-purple-300 shrink-0 transition-transform group-hover:scale-110" />
//                 <span>
//                   {capacity != null
//                     ? <><span className="text-white font-semibold">Up to {capacity}</span> {meta.label}</>
//                     : <>{meta.label}: <span className="text-purple-300 font-semibold">{cost}</span> credit{cost !== 1 ? "s" : ""}</>
//                   }
//                 </span>
//               </li>
//             );
//           })}
//       </ul>

//       {/* CTA */}
//       <button
//         disabled={disabled || loading}
//         onClick={(e) => {
//           e.stopPropagation();
//           onAction?.(plan);
//         }}
//         className={`
//           w-full py-3 rounded-xl font-semibold flex items-center justify-center gap-2
//           transition-all
//           ${
//             active
//               ? "bg-gradient-to-r from-purple-500 to-pink-500 text-white"
//               : "bg-white/10 text-white hover:bg-white/20"
//           }
//           ${(disabled || loading) ? "opacity-70 cursor-not-allowed" : ""}
//         `}
//       >
//         {loading ? (
//           <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
//         ) : (
//           <>
//             Choose Plan <ArrowRight className="w-4 h-4" />
//           </>
//         )}
//       </button>
//     </div>
//   );
// };

// export default PlanCard;


import {
  Check,
  ArrowRight,
  FileText,
  BookOpen,
  Smile,
  RefreshCcw,
  Edit,
  Eraser,
  Image
} from "lucide-react";

const CREDIT_COST_LABELS = {
  perPage:       { label: "pages",         icon: FileText },
  cover:         { label: "covers",        icon: BookOpen },
  backgrounds:   { label: "backgrounds",   icon: Image },
  faceSwaps:     { label: "face swaps",    icon: Smile },
  regenerations: { label: "re-creates",    icon: RefreshCcw },
  edits:         { label: "edits",         icon: Edit },
  erases:        { label: "erases",        icon: Eraser },
};

/**
 * ✅ NEW: Book configurations
 */
const BOOK_OPTIONS = [
  { label: "22 pages", basePages: 11 },
  { label: "34 pages", basePages: 17 },
  { label: "46 pages", basePages: 23 },
];

const PlanCard = ({ plan, active, onSelect, onAction, loading, disabled }) => {
  const totalCredits = plan.totalCredits ?? 0;

  /**
   * ✅ NEW: Book calculation logic (ADDED ONLY)
   */
  const perPage = plan.creditCost?.perPage ?? 1;
  const backgrounds = plan.creditCost?.backgrounds ?? 1;
  const cover = plan.creditCost?.cover ?? 1;

  const bookOptionsWithCost = BOOK_OPTIONS.map((book) => {
    const cost =
      (book.basePages * perPage) +
      (book.basePages * backgrounds) +
      (2 * cover);

    return {
      ...book,
      cost,
      canCreate: totalCredits >= cost,
    };
  });

  return (
    <div
      onMouseEnter={disabled ? undefined : onSelect}
      onClick={disabled ? undefined : onSelect}
      className={`
        relative rounded-2xl p-8 transition-all duration-300
        backdrop-blur-xl bg-gradient-to-b from-white/10 to-white/5
        border border-white/10
        ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
        ${active && !disabled ? "ring-2 ring-purple-500 shadow-xl" : ""}
        ${!active && !disabled ? "hover:border-white/20" : ""}
      `}
    >
      {/* Badge */}
      {plan.badge && (
        <div className="absolute -top-3 right-6 bg-purple-600 text-white text-xs px-4 py-1 rounded-full font-semibold">
          {plan.badge}
        </div>
      )}

      {/* Header */}
      <div className="mb-6">
        <h3 className="text-xl font-semibold text-white">{plan.name}</h3>
        {plan.description && (
          <p className="text-white/60 text-sm mt-1">{plan.description}</p>
        )}
      </div>

      {/* Price */}
      <div className="mb-6">
        <div className="flex items-end gap-2">
          <span className="text-4xl font-bold text-white">
            ₹{plan.price}
          </span>
        </div>
      </div>

      {/* Credits & Capacity */}
      <ul className="space-y-3 mb-8">
        {/* Total Credits */}
        {plan.totalCredits != null && (
          <li className="flex items-center gap-3 text-white/80">
            <Check className="w-5 h-5 text-purple-400 shrink-0" />
            <span className="text-purple-400 font-bold text-lg">
              <span className="text-purple-400 font-bold">
                {plan.totalCredits}
              </span>{" "}
              Total Credits
            </span>
          </li>
        )}

        {/* Per Action Capacity */}
        {Object.entries(plan.creditCost || {})
          .filter(([_, value]) => value > 0)
          .map(([key, cost]) => {
            const meta = CREDIT_COST_LABELS[key] || {
              label: key,
              icon: FileText
            };
            const Icon = meta.icon;

            const capacity =
              totalCredits != null && cost > 0
                ? Math.floor(totalCredits / cost)
                : null;

            return (
              <li
                key={key}
                className="flex items-start gap-3 text-white/70 text-sm"
              >
                <Icon className="w-4 h-4 mt-0.5 text-purple-300 shrink-0" />

                <div>
                  <span>
                    {capacity != null ? (
                      <>
                        <span className="text-white font-semibold">
                          Up to {capacity}
                        </span>{" "}
                        {meta.label}
                      </>
                    ) : (
                      <>
                        {meta.label}:{" "}
                        <span className="text-purple-300 font-semibold">
                          {cost}
                        </span>{" "}
                        credit{cost !== 1 ? "s" : ""}
                      </>
                    )}
                  </span>

                  {capacity != null && (
                    <div className="text-green-400 text-xs">
                      {cost} credit{cost !== 1 ? "s" : ""} per {meta.label.slice(0, -1)}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
      </ul>

      {/* ✅ NEW: Book Sizes UI */}
      <div className="mt-4 mb-4">
        <p className="text-xs text-white/50 mb-3 uppercase tracking-wide">
          Book Sizes Available
        </p>

        <div className="flex flex-wrap gap-2">
          {bookOptionsWithCost.map((book) => (
            <div
              key={book.label}
              className={`
                px-3 py-2 rounded-lg text-xs border transition-all
                ${
                  book.canCreate
                    ? "bg-green-500/10 border-green-500/30 text-green-300"
                    : "bg-white/5 border-white/10 text-white/40"
                }
              `}
            >
              <div className="font-semibold">{book.label}</div>

              <div className="text-[10px] opacity-80">
                {book.canCreate
                  ? "Available"
                  : `Requires ${Math.ceil(book.cost)} credits`}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* CTA */}
      <button
        disabled={disabled || loading}
        onClick={(e) => {
          e.stopPropagation();
          onAction?.(plan);
        }}
        className={`
          w-full py-3 rounded-xl font-semibold flex items-center justify-center gap-2
          transition-all
          ${
            active
              ? "bg-gradient-to-r from-purple-500 to-pink-500 text-white"
              : "bg-white/10 text-white hover:bg-white/20"
          }
          ${(disabled || loading) ? "opacity-70 cursor-not-allowed" : ""}
        `}
      >
        {loading ? (
          <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
        ) : (
          <>
            Choose Plan <ArrowRight className="w-4 h-4" />
          </>
        )}
      </button>
    </div>
  );
};

export default PlanCard;
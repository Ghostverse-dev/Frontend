const CREDIT_COST_LABELS = {
  perPage: "Credits per Page",
  cover: "Credits per Cover",
  backgrounds: "Credits per Background",
  faceSwaps: "Credits per Face Swap",
  regenerations: "Credits per Regeneration",
  edits: "Credits per Edit",
};

export const formatPlanFeatures = (plan = {}) => {
  const creditCost = plan.creditCost || {};
  const costObj = creditCost instanceof Map ? Object.fromEntries(creditCost) : creditCost;

  const features = [];
  if (plan.totalCredits != null) {
    features.push(`${plan.totalCredits} Total Credits`);
  } else {
    features.push("Unlimited Credits");
  }

  Object.entries(costObj).forEach(([key, value]) => {
    if (value !== null && value !== undefined) {
      features.push(`${CREDIT_COST_LABELS[key] || key}: ${value} credit${value !== 1 ? "s" : ""}`);
    }
  });

  return features;
};

export const preparePlans = (plans = [], context = "all") => {
  return plans
    .filter(plan => {
      if (context === "initial") {
        return plan.showOnContext?.includes("initial");
      }
      if (context === "purchase") {
        return plan.price > 0 && plan.isActive;
      }
      return true;
    })
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .map(plan => ({
      ...plan,
      features: formatPlanFeatures(plan),
    }));
};

import type { Story } from "./types";

/** Curated routes for discovery mode. Each one crosses at least two domains. */
export const stories: Story[] = [
  { id: "failed-card", title: "Some customers leave without deciding to", insight: "A declined card can end a subscription that the customer still wanted. Part of a retention problem may be a payments problem.",
    path: ["payments-infrastructure", "churn", "customer-retention"] },
  { id: "accessible-revenue", title: "Accessibility reaches the revenue line", insight: "Clearer labels and contrast make a product easier for everyone, and easier products let more people finish what they started.",
    path: ["accessibility", "usability", "conversion", "revenue"] },
  { id: "words-to-loyalty", title: "One sentence can decide who stays", insight: "Better words carry new users to their first success. People who reach it early are the ones who come back.",
    path: ["ux-writing", "onboarding", "activation", "retention"] },
  { id: "governed-personal", title: "Personalisation begins with permission", insight: "Tailored experiences run on trust. The rules nobody sees decide whether customers will share what tailoring needs.",
    path: ["data-governance", "privacy-engineering", "personalisation", "customer-experience"] },
  { id: "support-strategy", title: "The help desk is a research department", insight: "Every support conversation records an unmet need. Collected well, those words shape what the product does next.",
    path: ["customer-support", "voice-of-customer", "product-discovery", "product-strategy"] },
  { id: "backstage", title: "Good service is built backstage", insight: "Mapping the whole service shows which steps to automate. That lowers the cost of every customer served.",
    path: ["service-design", "automation", "unit-economics", "profitability"] },
  { id: "agents-boardroom", title: "From AI agents to the boardroom", insight: "When agents gather and explain the figures, people can spend their time on the decision the figures were for.",
    path: ["ai-agents", "business-intelligence", "strategic-planning"] },
  { id: "habit-worth", title: "A habit has a financial value", insight: "Ease leads to use, use becomes routine, and routine lengthens the relationship that revenue depends on.",
    path: ["user-experience", "engagement", "retention", "customer-lifetime-value"] },
  { id: "bad-field", title: "One wrong field can travel a long way", insight: "Poor data teaches a model the wrong lesson. The model then suggests the wrong thing to a real person.",
    path: ["data-quality", "machine-learning", "recommendation-systems", "engagement"] },
  { id: "cause-price", title: "Pricing is a question about cause", insight: "Sales moved after the price changed. Whether they moved because of it is what decides the next price.",
    path: ["experimentation", "causal-inference", "pricing-strategy", "profitability"] },
  { id: "satisfaction-cost", title: "Happy customers lower the marketing bill", insight: "People recommend what worked for them, and customers who arrive through a friend cost less to win.",
    path: ["customer-satisfaction", "referral-strategies", "acquisition-cost"] },
  { id: "platform-pull", title: "Opening up can make a product harder to leave", insight: "APIs let others build on a platform. More participants make it more useful, and usefulness keeps people there.",
    path: ["apis", "digital-platforms", "network-effects", "retention"] },
];

/** Suggested questions for the connection explorer. */
export const questions: { text: string; from: string; to: string }[] = [
  { text: "How does AI influence customer retention?", from: "artificial-intelligence", to: "customer-retention" },
  { text: "How does accessibility affect profitability?", from: "accessibility", to: "profitability" },
  { text: "How does Python reach revenue?", from: "python", to: "revenue" },
  { text: "How does user research shape pricing?", from: "user-research", to: "pricing-strategy" },
  { text: "How does data governance reach customer experience?", from: "data-governance", to: "customer-experience" },
];

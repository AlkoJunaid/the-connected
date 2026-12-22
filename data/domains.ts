import type { Domain } from "./types";

/** Order sets the position around the centre, clockwise from the top. */
export const domains: Domain[] = [
  {
    id: "data", label: "Data", color: "#22D3EE", glyph: "hexagon",
    summary: "The practice of turning recorded activity into evidence that people can act on.",
    why: "Every other domain makes claims about the world. Data is how those claims get tested, corrected and improved.",
    application: "A subscription business joins usage, billing and support records so that product, finance and marketing argue from the same facts.",
    kpis: ["Data quality score", "Time to insight", "Decision adoption rate"],
  },
  {
    id: "product", label: "Product", color: "#3B82F6", glyph: "diamond",
    summary: "The work of deciding what to build, for whom, and why it deserves to exist.",
    why: "Product is where customer needs, technical limits and commercial goals have to be resolved into one thing that ships.",
    application: "A payments team drops three requested features to fix one confusing step that blocks most first transactions.",
    kpis: ["Active users", "Feature adoption", "Time to value"],
  },
  {
    id: "customer", label: "Customer", color: "#8B5CF6", glyph: "circle",
    summary: "The people the business serves, how they behave, and what makes them stay.",
    why: "Revenue is a record of customer decisions. Understanding those decisions comes before influencing them.",
    application: "A mobile operator studies the first ninety days of a new line to learn which early experiences predict a long relationship.",
    kpis: ["Retention rate", "Net Promoter Score", "Customer lifetime value"],
  },
  {
    id: "business", label: "Business", color: "#F5B94A", glyph: "square",
    summary: "How value created for customers becomes a sustainable, profitable organisation.",
    why: "A good product with poor economics does not survive. Business thinking sets the limits that everything else works within.",
    application: "A marketplace delays expansion to a second city until each order in the first one covers its own costs.",
    kpis: ["Revenue growth", "Operating margin", "Cash runway"],
  },
  {
    id: "technology", label: "Technology", color: "#14B8A6", glyph: "octagon",
    summary: "The systems that make ideas possible, reliable and repeatable at scale.",
    why: "Technology choices decide how fast a business can change its mind, and how expensive each change will be.",
    application: "A retailer exposes its stock system through one internal service, so web, app and store screens all show the same number.",
    kpis: ["Availability", "Deployment frequency", "Cost to serve"],
  },
  {
    id: "design", label: "Design", color: "#F472B6", glyph: "triangle",
    summary: "The craft of shaping products around how people think, decide and act.",
    why: "Design is where strategy meets a real person. If they cannot use it, none of the work behind it counts.",
    application: "A bank rewrites and reorders one application form and sees completion rise without touching the underlying product.",
    kpis: ["Task success rate", "Time on task", "System Usability Scale"],
  },
  {
    id: "growth", label: "Growth", color: "#A3E635", glyph: "star",
    summary: "The discipline of finding, testing and compounding the things that help a product spread.",
    why: "Growth connects customer value to business results, and shows whether the improvement repeats or fades.",
    application: "A learning app shifts budget from adverts to its first lesson after finding that learners who finish it return far more often.",
    kpis: ["Net new users", "Activation rate", "Growth rate"],
  },
];

export const core = {
  id: "core",
  label: "The Connected",
  description: "The centre of the universe. Seven domains meet here, and none of them works alone.",
  why: "Data does not exist in isolation. Products do not exist in isolation. Every business decision is connected to something else.",
  application: "Pick any domain, open a concept, then follow a line into a domain you did not expect. That crossing is the point.",
};

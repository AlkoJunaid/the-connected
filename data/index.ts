import { dataConcepts } from "./concepts/data";
import { productConcepts } from "./concepts/product";
import { customerConcepts } from "./concepts/customer";
import { businessConcepts } from "./concepts/business";
import { technologyConcepts } from "./concepts/technology";
import { designConcepts } from "./concepts/design";
import { growthConcepts } from "./concepts/growth";

export * from "./types";
export { core, domains } from "./domains";
export { relations } from "./relations";
export { questions, stories } from "./stories";

export const concepts = [
  ...dataConcepts,
  ...productConcepts,
  ...customerConcepts,
  ...businessConcepts,
  ...technologyConcepts,
  ...designConcepts,
  ...growthConcepts,
];

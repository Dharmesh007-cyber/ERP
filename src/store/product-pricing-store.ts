import { shallow } from "zustand/shallow";
import { createWithEqualityFn } from "zustand/traditional";
import { persist } from "zustand/middleware";

import { seedPriceRules, seedProducts } from "../data/fixtures/products-pricing";
import type { PriceRule, Product } from "../types/domain";

const makeId = (prefix: string) => `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

interface CreateProductInput {
  sku: string;
  name: string;
  category: string;
  specSummary: string;
  uom: string;
  baseCurrency: Product["baseCurrency"];
}

interface CreatePriceRuleInput {
  productId: string;
  scopeType: PriceRule["scopeType"];
  scopeValue: string;
  currency: PriceRule["currency"];
  unitPrice: number;
  effectiveFrom: string;
  effectiveTo: string;
  fxMode: PriceRule["fxMode"];
}

interface ResolvePriceInput {
  productId: string;
  customerId?: string;
  tier?: string;
  currency: PriceRule["currency"];
  onDate: string;
}

interface ResolvePriceResult {
  unitPrice?: number;
  rule?: PriceRule;
  reason: string;
}

interface ProductPricingStoreState {
  products: Product[];
  priceRules: PriceRule[];
  createProduct: (input: CreateProductInput) => Product;
  updateProduct: (productId: string, patch: Partial<Product>) => void;
  duplicateProduct: (productId: string) => Product | undefined;
  toggleProductActive: (productId: string) => void;
  createPriceRule: (input: CreatePriceRuleInput) => PriceRule;
  updatePriceRule: (ruleId: string, patch: Partial<PriceRule>) => void;
  togglePriceRuleStatus: (ruleId: string) => void;
  resolvePrice: (input: ResolvePriceInput) => ResolvePriceResult;
}

export const useProductPricingStore = createWithEqualityFn<ProductPricingStoreState>()(
  persist(
    (set, get) => ({
      products: seedProducts,
      priceRules: seedPriceRules,
      createProduct: (input) => {
        const product: Product = {
          id: makeId("prd"),
          sku: input.sku.trim(),
          name: input.name.trim(),
          category: input.category.trim(),
          specSummary: input.specSummary.trim(),
          uom: input.uom.trim(),
          baseCurrency: input.baseCurrency,
          active: true,
        };
        set((state) => ({ products: [product, ...state.products] }));
        return product;
      },
      updateProduct: (productId, patch) => {
        set((state) => ({
          products: state.products.map((product) =>
            product.id === productId ? { ...product, ...patch } : product,
          ),
        }));
      },
      duplicateProduct: (productId) => {
        const source = get().products.find((product) => product.id === productId);
        if (!source) {
          return undefined;
        }
        const duplicate: Product = {
          ...source,
          id: makeId("prd"),
          sku: `${source.sku}-COPY`,
          name: `${source.name} Copy`,
          active: false,
        };
        set((state) => ({ products: [duplicate, ...state.products] }));
        return duplicate;
      },
      toggleProductActive: (productId) => {
        set((state) => ({
          products: state.products.map((product) =>
            product.id === productId ? { ...product, active: !product.active } : product,
          ),
        }));
      },
      createPriceRule: (input) => {
        const rule: PriceRule = {
          id: makeId("pr"),
          productId: input.productId,
          scopeType: input.scopeType,
          scopeValue: input.scopeValue.trim(),
          currency: input.currency,
          unitPrice: input.unitPrice,
          effectiveFrom: input.effectiveFrom,
          effectiveTo: input.effectiveTo,
          fxMode: input.fxMode,
          status: "Active",
        };
        set((state) => ({ priceRules: [rule, ...state.priceRules] }));
        return rule;
      },
      updatePriceRule: (ruleId, patch) => {
        set((state) => ({
          priceRules: state.priceRules.map((rule) => (rule.id === ruleId ? { ...rule, ...patch } : rule)),
        }));
      },
      togglePriceRuleStatus: (ruleId) => {
        set((state) => ({
          priceRules: state.priceRules.map((rule) =>
            rule.id === ruleId
              ? { ...rule, status: rule.status === "Active" ? "Inactive" : "Active" }
              : rule,
          ),
        }));
      },
      resolvePrice: (input) => {
        const activeRules = get().priceRules.filter((rule) => {
          if (rule.status !== "Active") {
            return false;
          }
          if (rule.productId !== input.productId) {
            return false;
          }
          if (rule.currency !== input.currency) {
            return false;
          }
          return input.onDate >= rule.effectiveFrom && input.onDate <= rule.effectiveTo;
        });

        const customerSpecific = activeRules.find(
          (rule) => rule.scopeType === "customer" && input.customerId && rule.scopeValue === input.customerId,
        );
        if (customerSpecific) {
          return {
            unitPrice: customerSpecific.unitPrice,
            rule: customerSpecific,
            reason: "Matched active customer-specific rule.",
          };
        }

        const tierBased = activeRules.find(
          (rule) => rule.scopeType === "tier" && input.tier && rule.scopeValue === input.tier,
        );
        if (tierBased) {
          return {
            unitPrice: tierBased.unitPrice,
            rule: tierBased,
            reason: "Matched active tier-based rule.",
          };
        }

        const currencyBased = activeRules.find(
          (rule) => rule.scopeType === "currency" && rule.scopeValue === input.currency,
        );
        if (currencyBased) {
          return {
            unitPrice: currencyBased.unitPrice,
            rule: currencyBased,
            reason: "Matched active currency-specific fallback rule.",
          };
        }

        return {
          reason: "No active matching rule found for selected criteria.",
        };
      },
    }),
    {
      name: "erp-demo-product-pricing-store",
    },
  ),
  shallow,
);


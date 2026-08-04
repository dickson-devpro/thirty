import { Platform } from 'react-native';
import Purchases, {
  PURCHASES_ERROR_CODE,
  type CustomerInfo,
  type PurchasesError,
  type PurchasesPackage,
} from 'react-native-purchases';

/**
 * Public RevenueCat key for the App Store app. Safe to ship in the client —
 * it only identifies the app to RevenueCat, it can't authorize purchases on
 * its own.
 */
const APPLE_API_KEY = 'appl_QrNyNvBBeaHJfuWqKfhVtODimiZ';

const PRO_ENTITLEMENT_ID = 'pro';

export type PlanId = string;

export interface Plan {
  id: PlanId;
  /** Apple's own formatted price for this storefront, e.g. "£59.99". Always render this, never a hardcoded string. */
  priceString: string;
  /** Decimal amount matching priceString. Only for derived math — never shown directly. */
  price: number;
  /** ISO 4217, e.g. "GBP", "USD". */
  currencyCode: string;
  trialDays: number;
  /** The underlying RevenueCat package — needed to call purchase(). */
  rcPackage: PurchasesPackage;
}

let configured = false;

/** Configure the RevenueCat SDK. iOS only, and only once. Call on app launch. */
export function configurePurchases() {
  if (Platform.OS !== 'ios' || configured) return;
  Purchases.configure({ apiKey: APPLE_API_KEY });
  configured = true;
}

function isPurchasesError(error: unknown): error is PurchasesError {
  return typeof error === 'object' && error !== null && 'code' in error;
}

/**
 * Free-trial length in days, derived from the product's own introductory
 * price — never hardcoded. Zero if there's no free intro period.
 */
function trialDaysFromPackage(pkg: PurchasesPackage): number {
  const intro = pkg.product.introPrice;
  if (!intro || intro.price !== 0) return 0;
  const daysPerUnit: Record<string, number> = { DAY: 1, WEEK: 7, MONTH: 30, YEAR: 365 };
  return (daysPerUnit[intro.periodUnit] ?? 0) * intro.periodNumberOfUnits;
}

function toPlan(pkg: PurchasesPackage): Plan {
  return {
    id: pkg.identifier,
    priceString: pkg.product.priceString,
    price: pkg.product.price,
    currencyCode: pkg.product.currencyCode,
    trialDays: trialDaysFromPackage(pkg),
    rcPackage: pkg,
  };
}

/** Packages from the "default" offering, with real localised prices. Empty on Android or on failure. */
export async function getPlans(): Promise<Plan[]> {
  if (Platform.OS !== 'ios') return [];
  try {
    const offerings = await Purchases.getOfferings();
    return (offerings.current?.availablePackages ?? []).map(toPlan);
  } catch {
    return [];
  }
}

/** Whether the current user holds the "pro" entitlement. */
export async function isSubscribed(): Promise<boolean> {
  if (Platform.OS !== 'ios') return false;
  try {
    const info = await Purchases.getCustomerInfo();
    return info.entitlements.active[PRO_ENTITLEMENT_ID] !== undefined;
  } catch {
    return false;
  }
}

export type PurchaseResult =
  | { status: 'success'; customerInfo: CustomerInfo }
  | { status: 'cancelled' }
  | { status: 'already_subscribed' }
  | { status: 'error'; message: string };

function purchaseErrorResult(error: unknown): PurchaseResult {
  if (isPurchasesError(error)) {
    if (error.code === PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR) return { status: 'cancelled' };
    if (
      error.code === PURCHASES_ERROR_CODE.PRODUCT_ALREADY_PURCHASED_ERROR ||
      error.code === PURCHASES_ERROR_CODE.RECEIPT_ALREADY_IN_USE_ERROR
    ) {
      return { status: 'already_subscribed' };
    }
    if (error.code === PURCHASES_ERROR_CODE.NETWORK_ERROR) {
      return { status: 'error', message: 'Check your connection and try again.' };
    }
  }
  return { status: 'error', message: 'Something went wrong. Try again in a moment.' };
}

export async function purchase(plan: Plan): Promise<PurchaseResult> {
  try {
    const { customerInfo } = await Purchases.purchasePackage(plan.rcPackage);
    return { status: 'success', customerInfo };
  } catch (error) {
    return purchaseErrorResult(error);
  }
}

export async function restore(): Promise<PurchaseResult> {
  try {
    const customerInfo = await Purchases.restorePurchases();
    if (customerInfo.entitlements.active[PRO_ENTITLEMENT_ID] === undefined) {
      return { status: 'error', message: "No previous purchase found for this account." };
    }
    return { status: 'success', customerInfo };
  } catch (error) {
    return purchaseErrorResult(error);
  }
}

/**
 * The "£5 a month" note under the yearly plan — always derived from the
 * yearly product's own price, never typed in. Rounds to a whole currency
 * unit, matching how that note reads in the doc and in App Store pricing
 * generally (yearly plans are set so this comes out clean).
 */
export function monthlyEquivalentPriceString(yearlyPlan: Plan): string {
  const monthly = yearlyPlan.price / 12;
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: yearlyPlan.currencyCode,
    maximumFractionDigits: 0,
  }).format(monthly);
}

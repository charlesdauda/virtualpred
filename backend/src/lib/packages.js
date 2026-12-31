export const packages = Object.freeze({
  regular: {
    code: "regular",
    name: "Regular",
    credits: 50,
    amountPesewas: 20_000,
    usage: "50 credits for 1 screenshot prediction",
    accessDays: 0,
    badge: "",
  },

  premium: {
    code: "premium",
    name: "Premium",
    credits: 150,
    amountPesewas: 50_000,
    usage: "150 credits for 3 screenshot predictions",
    accessDays: 0,
    badge: "Most popular",
  },

  executive: {
    code: "executive",
    name: "Executive",
    credits: 250,
    amountPesewas: 80_000,
    usage: "250 credits for 5 screenshot predictions",
    accessDays: 0,
    badge: "",
  },

  unlimited: {
    code: "unlimited",
    name: "Unlimited",
    credits: 1_000_000,
    amountPesewas: 120_000,
    usage: "1,000,000 credits plus unlimited predictions for 30 days",
    accessDays: 30,
    badge: "Best value",
  },
});

export function publicPackage(packageInfo) {
  return {
    code: packageInfo.code,
    name: packageInfo.name,
    credits: packageInfo.credits,
    amountPesewas: packageInfo.amountPesewas,
    amountGhs: packageInfo.amountPesewas / 100,
    usage: packageInfo.usage,
    accessDays: packageInfo.accessDays,
    badge: packageInfo.badge,
  };
}
const COUNTRY_NAMES: Record<string, string> = { ES: "España" };

// "ES" -> "España". An unknown code is shown as it is
export function countryName(code: string): string {
  return COUNTRY_NAMES[code] ?? code;
}

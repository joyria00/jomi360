const DUMMY_SELLER_NAMES = [
  "Tariqul Islam",
  "Farhana Rahman",
  "Mahmudul Hasan",
  "Nusrat Jahan",
  "Kamrul Hasan",
  "Sabina Yasmin",
  "Rafiqul Islam",
  "Sadia Afrin",
  "Ashraful Alam",
  "Tasnim Tabassum",
  "Tanvir Ahmed",
  "Nabila Chowdhury",
  "Imran Hossain",
  "Sharmin Akter",
  "Faisal Karim",
  "Mehedi Hasan",
];

/**
 * Returns a consistent, realistic landowner name for a listing
 * when no registered user row is attached.
 */
export function getFallbackSellerName(listingId: string): string {
  let hash = 0;
  for (let i = 0; i < listingId.length; i += 1) {
    hash = (hash * 31 + listingId.charCodeAt(i)) >>> 0;
  }
  return DUMMY_SELLER_NAMES[hash % DUMMY_SELLER_NAMES.length];
}

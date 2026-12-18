import countryList from "react-select-country-list";

// Curated city suggestions keyed by ISO 3166-1 alpha-2 country code.
//
// This is a suggestion list, not an exhaustive directory: the CitySelect
// component is creatable, so any city can still be typed as free text. The
// list is deliberately strongest for Germany (the product's destination
// country) and for the six relocation-plan focus countries, with major cities
// for other common provider/client countries.
//
// Keep entries as plain city names (no country suffix) so they can be stored
// directly in the `city` columns (STRING(120)).

export const GERMAN_CITIES = [
  "Berlin",
  "Hamburg",
  "Munich",
  "Cologne",
  "Frankfurt am Main",
  "Stuttgart",
  "Düsseldorf",
  "Leipzig",
  "Dortmund",
  "Essen",
  "Bremen",
  "Dresden",
  "Hanover",
  "Nuremberg",
  "Duisburg",
  "Bochum",
  "Wuppertal",
  "Bielefeld",
  "Bonn",
  "Münster",
  "Karlsruhe",
  "Mannheim",
  "Augsburg",
  "Wiesbaden",
  "Mönchengladbach",
  "Gelsenkirchen",
  "Braunschweig",
  "Kiel",
  "Chemnitz",
  "Aachen",
  "Halle (Saale)",
  "Magdeburg",
  "Freiburg im Breisgau",
  "Krefeld",
  "Lübeck",
  "Oberhausen",
  "Erfurt",
  "Mainz",
  "Rostock",
  "Kassel",
  "Hagen",
  "Hamm",
  "Saarbrücken",
  "Potsdam",
  "Ludwigshafen am Rhein",
  "Oldenburg",
  "Leverkusen",
  "Osnabrück",
  "Solingen",
  "Heidelberg",
  "Herne",
  "Neuss",
  "Darmstadt",
  "Paderborn",
  "Regensburg",
  "Ingolstadt",
  "Würzburg",
  "Wolfsburg",
  "Offenbach am Main",
  "Ulm",
  "Heilbronn",
  "Pforzheim",
  "Göttingen",
  "Trier",
  "Reutlingen",
  "Bremerhaven",
  "Koblenz",
  "Bergisch Gladbach",
  "Jena",
  "Remscheid",
  "Erlangen",
  "Siegen",
  "Hildesheim",
  "Cottbus",
  "Kaiserslautern",
  "Flensburg",
  "Konstanz",
  "Tübingen",
  "Marburg",
  "Bayreuth",
  "Bamberg",
  "Aschaffenburg",
  "Schwerin",
  "Greifswald",
];

const CITIES_BY_COUNTRY = {
  DE: GERMAN_CITIES,
  AT: ["Vienna", "Graz", "Linz", "Salzburg", "Innsbruck", "Klagenfurt"],
  CH: ["Zurich", "Geneva", "Basel", "Bern", "Lausanne", "Lucerne"],
  FR: ["Paris", "Marseille", "Lyon", "Toulouse", "Nice", "Nantes", "Strasbourg", "Bordeaux", "Lille"],
  IT: ["Rome", "Milan", "Naples", "Turin", "Florence", "Bologna", "Venice", "Verona"],
  ES: ["Madrid", "Barcelona", "Valencia", "Seville", "Bilbao", "Málaga", "Zaragoza"],
  NL: ["Amsterdam", "Rotterdam", "The Hague", "Utrecht", "Eindhoven", "Groningen"],
  BE: ["Brussels", "Antwerp", "Ghent", "Liège", "Bruges"],
  PL: ["Warsaw", "Kraków", "Łódź", "Wrocław", "Poznań", "Gdańsk"],
  CZ: ["Prague", "Brno", "Ostrava", "Plzeň"],
  GB: ["London", "Manchester", "Birmingham", "Leeds", "Glasgow", "Liverpool", "Edinburgh", "Bristol"],
  IE: ["Dublin", "Cork", "Galway", "Limerick"],
  PT: ["Lisbon", "Porto", "Braga", "Coimbra"],
  GR: ["Athens", "Thessaloniki", "Patras", "Heraklion"],
  SE: ["Stockholm", "Gothenburg", "Malmö", "Uppsala"],
  NO: ["Oslo", "Bergen", "Trondheim", "Stavanger"],
  DK: ["Copenhagen", "Aarhus", "Odense", "Aalborg"],
  FI: ["Helsinki", "Espoo", "Tampere", "Turku"],
  US: ["New York", "Los Angeles", "Chicago", "Houston", "San Francisco", "Boston", "Seattle", "Austin", "Miami", "Denver"],
  CA: ["Toronto", "Vancouver", "Montreal", "Calgary", "Ottawa"],
  BR: ["São Paulo", "Rio de Janeiro", "Brasília", "Salvador", "Fortaleza", "Belo Horizonte"],
  MX: ["Mexico City", "Guadalajara", "Monterrey", "Puebla"],
  AR: ["Buenos Aires", "Córdoba", "Rosario", "Mendoza"],
  TR: ["Istanbul", "Ankara", "Izmir", "Bursa", "Antalya", "Gaziantep"],
  RU: ["Moscow", "Saint Petersburg", "Novosibirsk", "Kazan"],
  UA: ["Kyiv", "Kharkiv", "Odesa", "Dnipro", "Lviv"],
  IN: ["Mumbai", "Delhi", "Bengaluru", "Hyderabad", "Chennai", "Kolkata", "Pune", "Ahmedabad"],
  PK: ["Karachi", "Lahore", "Islamabad", "Rawalpindi", "Faisalabad"],
  BD: ["Dhaka", "Chittagong", "Khulna", "Sylhet"],
  LK: ["Colombo", "Kandy", "Galle"],
  NG: ["Lagos", "Abuja", "Kano", "Ibadan", "Port Harcourt"],
  GH: ["Accra", "Kumasi", "Tamale"],
  KE: ["Nairobi", "Mombasa", "Kisumu"],
  ET: ["Addis Ababa", "Dire Dawa", "Mek'ele"],
  ZA: ["Johannesburg", "Cape Town", "Durban", "Pretoria"],
  EG: ["Cairo", "Alexandria", "Giza", "Port Said", "Suez", "Luxor", "Aswan", "Mansoura", "Tanta", "Hurghada"],
  SY: ["Damascus", "Aleppo", "Homs", "Hama", "Latakia", "Deir ez-Zor", "Raqqa"],
  MA: ["Casablanca", "Rabat", "Marrakesh", "Fez", "Tangier", "Agadir", "Meknes", "Oujda"],
  TN: ["Tunis", "Sfax", "Sousse", "Kairouan", "Bizerte", "Gabès"],
  DZ: ["Algiers", "Oran", "Constantine", "Annaba", "Blida", "Sétif", "Tizi Ouzou"],
  LB: ["Beirut", "Tripoli", "Sidon", "Tyre", "Nabatieh", "Baalbek"],
  JO: ["Amman", "Zarqa", "Irbid", "Aqaba"],
  IQ: ["Baghdad", "Basra", "Mosul", "Erbil", "Najaf"],
  IR: ["Tehran", "Mashhad", "Isfahan", "Karaj", "Shiraz", "Tabriz"],
  SA: ["Riyadh", "Jeddah", "Mecca", "Medina", "Dammam", "Khobar"],
  AE: ["Dubai", "Abu Dhabi", "Sharjah", "Ajman"],
  QA: ["Doha", "Al Rayyan", "Al Wakrah"],
  KW: ["Kuwait City", "Hawally", "Salmiya"],
  BH: ["Manama", "Riffa", "Muharraq"],
  OM: ["Muscat", "Salalah", "Sohar"],
  PS: ["Ramallah", "Gaza", "Nablus", "Hebron", "Bethlehem", "Jenin"],
  YE: ["Sana'a", "Aden", "Taiz", "Hodeida"],
  CN: ["Beijing", "Shanghai", "Guangzhou", "Shenzhen", "Chengdu", "Hangzhou"],
  JP: ["Tokyo", "Osaka", "Yokohama", "Nagoya", "Kyoto", "Fukuoka"],
  KR: ["Seoul", "Busan", "Incheon", "Daegu"],
  PH: ["Manila", "Quezon City", "Cebu", "Davao"],
  ID: ["Jakarta", "Surabaya", "Bandung", "Medan", "Denpasar"],
  MY: ["Kuala Lumpur", "George Town", "Johor Bahru"],
  VN: ["Hanoi", "Ho Chi Minh City", "Da Nang", "Haiphong"],
  TH: ["Bangkok", "Chiang Mai", "Phuket", "Pattaya"],
  AU: ["Sydney", "Melbourne", "Brisbane", "Perth", "Adelaide"],
  NZ: ["Auckland", "Wellington", "Christchurch"],
};

// Resolve a country given as an ISO code ("DE") or an English name
// ("Germany") to its ISO code. Returns null when it cannot be resolved.
export function resolveCountryCode(country) {
  if (!country) return null;
  const trimmed = String(country).trim();
  if (!trimmed) return null;
  const list = countryList();
  const upper = trimmed.toUpperCase();
  // Already a known ISO code?
  if (list.getLabel(upper)) return upper;
  // Otherwise try an exact country-name match (case-insensitive).
  return list.getValue(trimmed) || null;
}

// Return the curated city list for a country (code or name). With no
// resolvable country we default to German cities — the product's destination
// focus. A resolved country without a curated list yields an empty array; the
// creatable CitySelect still lets the user type any city.
export function getCitiesForCountry(country) {
  const code = resolveCountryCode(country);
  if (!code) return GERMAN_CITIES;
  return CITIES_BY_COUNTRY[code] || [];
}

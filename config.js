// Ustawienia archivii.
export const airtable = {
  base: "appypilzqhnqYXv7I",
  table: "tbl3HLeJYun2ECPWT", // Buildings
  // Na stronę trafiają tylko wiersze widoczne w tym widoku (Places).
  // Filtr ustawiony w widoku w Airtable działa więc też na stronie.
  view: "viwNQQV5hfU9OFeWL",
};

// null = wszystkie miasta. Tylko Łódź: ["Łódź"]
export const cities = null;

// pole na stronie: możliwe nazwy kolumn (wielkość liter i polskie znaki nie mają znaczenia)
export const columns = {
  name: ["Name"],
  type: ["Type"],
  time: ["Construction time"],
  architect: ["Architect"],
  address: ["Address"],
  city: ["City"],
  country: ["Country"],
  lat: ["Latitude"],
  lng: ["Longitude"],
  photos: ["Photo"],
  caption: ["Image credits"],
  // Tych kolumn nie ma jeszcze w tabeli. Gdy je dodasz, teksty same pojawią się na stronie.
  history: ["Historia", "History PL"],
  trivia: ["Ciekawostki", "Trivia PL"],
  name_en: ["Name EN"],
  history_en: ["History EN"],
  trivia_en: ["Trivia EN"],
  name_de: ["Name DE"],
  history_de: ["History DE"],
  trivia_de: ["Trivia DE"],
};

// Typy z Airtable połączone w grupy z tłumaczeniem na PL, EN i DE.
// Typ spoza listy też zadziała, ale pokaże się tak, jak jest wpisany.
export const types = {
  residential: ["Housing", "Wohnhaus", "Wohnungsbau"],
  office: ["Office"],
  culture: ["Culture", "Art"],
  museum: ["Museum", "Exhibition", "Exposition"],
  theatre: ["Theatre", "Theater"],
  library: ["Library"],
  education: ["Education", "Educational", "Schule"],
  sacral: ["Sacred", "Church", "Kirche"],
  commercial: ["Retail", "Commercial", "Shopping", "Market"],
  health: ["Health", "Health facility", "Hospital"],
  administration: ["Administration", "Administrastion"],
  public: ["Public"],
  outdoor: ["Outdoor"],
  sport: ["Sport"],
  leisure: ["Leisure"],
  hotel: ["Hotel"],
  studio: ["Studio"],
  mixed: ["Mixed-use"],
  infrastructure: ["Infrastructure"],
  parking: ["Parking"],
  memorial: ["Memorial", "Friedhof"],
  sculpture: ["Sculpture"],
};

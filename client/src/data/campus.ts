export interface CampusPhoto {
  id: string;
  iit: string;
  place: string;
  caption: string;
  src: string;
  author: string;
  license: string;
  source: string;
  /** Words that match the user's "dream IIT" text. */
  match: string[];
}

// Photos from Wikimedia Commons, under the licences listed (attribution shown in the slideshow).
export const CAMPUS_PHOTOS: CampusPhoto[] = [
  { id: 'madras', iit: 'IIT Madras', place: 'Chennai', caption: 'The main gate', src: '/campus/madras.jpg', author: 'Tester051005', license: 'CC BY-SA 4.0', source: 'https://commons.wikimedia.org/wiki/File:IIT_Madras_campus_main_gate.jpg', match: ['madras', 'chennai', 'iitm'] },
  { id: 'delhi', iit: 'IIT Delhi', place: 'New Delhi', caption: 'The main building', src: '/campus/delhi.jpg', author: 'TheVyomanaut', license: 'CC BY-SA 4.0', source: 'https://commons.wikimedia.org/wiki/File:IIT_Delhi_Main_Building_Wide.jpg', match: ['delhi', 'iitd'] },
  { id: 'bombay', iit: 'IIT Bombay', place: 'Powai, Mumbai', caption: 'The main building', src: '/campus/bombay.jpg', author: 'Shishirdasika', license: 'CC BY-SA 4.0', source: 'https://commons.wikimedia.org/wiki/File:Main_building_in_IIT_Bombay.jpg', match: ['bombay', 'mumbai', 'powai', 'iitb'] },
  { id: 'kanpur', iit: 'IIT Kanpur', place: 'Kanpur', caption: 'P. K. Kelkar Library', src: '/campus/kanpur.jpg', author: 'Lalujbad', license: 'CC BY-SA 3.0', source: 'https://commons.wikimedia.org/wiki/File:P.K.kelkar_library_iit_kanpur.jpg', match: ['kanpur', 'iitk'] },
  { id: 'kharagpur', iit: 'IIT Kharagpur', place: 'Kharagpur', caption: 'The main building', src: '/campus/kharagpur.jpg', author: 'Biswarup Ganguly', license: 'CC BY 3.0', source: 'https://commons.wikimedia.org/wiki/File:Main_Building_-_Indian_Institute_of_Technology_-_Kharagpur_-_West_Midnapore_2013-01-26_3688.JPG', match: ['kharagpur', 'kgp'] },
  { id: 'roorkee', iit: 'IIT Roorkee', place: 'Roorkee', caption: 'The main administrative building', src: '/campus/roorkee.jpg', author: 'Sidbij', license: 'CC BY-SA 4.0', source: 'https://commons.wikimedia.org/wiki/File:Main(Administrative)Building_IIT-Roorkee.JPG', match: ['roorkee', 'iitr'] },
  { id: 'guwahati', iit: 'IIT Guwahati', place: 'Guwahati', caption: 'Palms reflected in Tihor Lake', src: '/campus/guwahati.jpg', author: 'Timothy A. Gonsalves', license: 'CC BY-SA 4.0', source: 'https://commons.wikimedia.org/wiki/File:Palm_Trees_Reflection_Tihor_Lake_IIT_Guwahati_Oct24_A7CR_03214.jpg', match: ['guwahati', 'iitg'] },
  { id: 'hyderabad', iit: 'IIT Hyderabad', place: 'Sangareddy', caption: 'The campus from above', src: '/campus/hyderabad.jpg', author: 'Rohitjahnavi', license: 'CC0', source: 'https://commons.wikimedia.org/wiki/File:IIT_Hyderabad_Campus,_Sanga_Reddy_District,_Telangana.jpg', match: ['hyderabad', 'iith'] },
  { id: 'bhu', iit: 'IIT (BHU) Varanasi', place: 'Varanasi', caption: 'The main building', src: '/campus/bhu.jpg', author: 'Rosehubwiki', license: 'CC BY 4.0', source: 'https://commons.wikimedia.org/wiki/File:IIT_BHU_Varanasi.jpg', match: ['bhu', 'varanasi', 'banaras'] },
  { id: 'indore', iit: 'IIT Indore', place: 'Indore', caption: 'Sodium building', src: '/campus/indore.jpg', author: 'MysticHues', license: 'CC BY-SA 4.0', source: 'https://commons.wikimedia.org/wiki/File:Sodium_Building.jpg', match: ['indore'] },
];

/** Puts the user's dream IIT first, if it matches one of the photos. */
export function orderForDream(dream: string): CampusPhoto[] {
  const d = dream.toLowerCase();
  const i = d ? CAMPUS_PHOTOS.findIndex((p) => p.match.some((m) => d.includes(m))) : -1;
  return i <= 0 ? CAMPUS_PHOTOS : [CAMPUS_PHOTOS[i], ...CAMPUS_PHOTOS.slice(0, i), ...CAMPUS_PHOTOS.slice(i + 1)];
}

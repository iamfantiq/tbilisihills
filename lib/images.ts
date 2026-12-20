import type { Locale, Localized } from "./i18n";

// Real Tbilisi Hills photography, resized and compressed to WebP in public/images.
// Each key has a full-size file (`<key>.webp`) and a smaller one (`<key>-<small>.webp`)
// so the browser can pick the right one through srcSet/sizes.
type Photo = { w: number; h: number; small: number; alt: Localized };

const L = (en: string, ka: string): Localized => ({ en, ka });

export const PHOTOS = {
  hero: {
    // 1263px source, upscaled once (Lanczos + light sharpening) and saved at high quality.
    w: 1920,
    h: 1254,
    small: 800,
    alt: L(
      "Aerial view at sunrise along the Tbilisi Hills ridge: golf fairways cut through pine forest, the clubhouse, and Shavnabada Monastery on the hill beyond",
      "თბილისი ჰილსის ქედის ხედი ჰაერიდან მზის ამოსვლისას: ფიჭვნარში გაჭრილი გოლფის მოედნები, კლუბის შენობა და შორს, გორაზე, შავნაბადის მონასტერი",
    ),
  },
  "apartment-1": {
    w: 1600,
    h: 1067,
    small: 800,
    alt: L(
      "Four-storey apartment building with glass balconies, timber-clad bays and a landscaped front garden",
      "ოთხსართულიანი საცხოვრებელი კორპუსი მინის აივნებით, ხის მოპირკეთებით და გამწვანებული ეზოთი",
    ),
  },
  "apartment-2": {
    w: 1600,
    h: 1067,
    small: 800,
    alt: L(
      "Aerial view of the apartment buildings, gardens and residents' parking, with Tbilisi spread out below",
      "საცხოვრებელი კორპუსების, ეზოებისა და მაცხოვრებელთა პარკინგის ხედი ჰაერიდან, ქვემოთ თბილისის პანორამა",
    ),
  },
  "apartment-3": {
    w: 1400,
    h: 933,
    small: 800,
    alt: L(
      "Apartment buildings on the forested ridge above the Tbilisi valley, seen from the air",
      "საცხოვრებელი კორპუსები ტყიან ქედზე, თბილისის ხეობის თავზე — ხედი ჰაერიდან",
    ),
  },
  "semi-1": {
    w: 1400,
    h: 934,
    small: 800,
    alt: L(
      "Semi-detached houses with floor-to-ceiling glazing, brick piers and a lawn sloping down to the street",
      "დუპლექს სახლები იატაკიდან ჭერამდე მინის ფასადით, აგურის პილონებით და ქუჩისკენ დაქანებული გაზონით",
    ),
  },
  "semi-2": {
    w: 900,
    h: 600,
    small: 800,
    alt: L(
      "Semi-detached house facade: two-storey glazing, timber sun louvres and brick detailing",
      "დუპლექს სახლის ფასადი: ორსართულიანი მინის ვიტრაჟი, ხის მზისდამცავი ჟალუზები და აგურის დეტალები",
    ),
  },
  "semi-3": {
    w: 840,
    h: 560,
    small: 800,
    alt: L(
      "Upper terraces of the semi-detached houses among mature garden trees",
      "დუპლექს სახლების ზედა ტერასები ბაღის ხეებს შორის",
    ),
  },
  "villa-1": {
    w: 1600,
    h: 1068,
    small: 800,
    alt: L(
      "Villa terrace and infinity pool at dusk, with sun loungers and a view over the hills",
      "ვილის ტერასა და ინფინიტი აუზი მიმწუხრისას, შეზლონგებით და ხედით გორებზე",
    ),
  },
  "villa-2": {
    w: 1600,
    h: 752,
    small: 800,
    alt: L(
      "Stone-clad villa with cantilevered terraces and a long pool overlooking Tbilisi",
      "ქვით მოპირკეთებული ვილა კონსოლური ტერასებით და გრძელი აუზით, ხედით თბილისზე",
    ),
  },
  "villa-3": {
    w: 1600,
    h: 752,
    small: 800,
    alt: L(
      "Modern villa in white render and dark brick, framed by cypress trees",
      "თანამედროვე ვილა თეთრი შელესილობით და მუქი აგურით, კვიპაროსებით გარშემორტყმული",
    ),
  },
  "interior-1": {
    w: 1600,
    h: 1067,
    small: 800,
    alt: L(
      "Double-height living room with a suspended fireplace and full-height windows onto the garden",
      "ორსიმაღლიანი მისაღები ოთახი დაკიდებული ბუხრით და ბაღისკენ მიმართული სრული სიმაღლის ფანჯრებით",
    ),
  },
  "interior-2": {
    w: 1600,
    h: 1067,
    small: 800,
    alt: L(
      "Living room with a marble fireplace wall, oak floor and a glazed courtyard with an olive tree",
      "მისაღები ოთახი მარმარილოს ბუხრის კედლით, მუხის იატაკით და მინის შიდა ეზოთი, სადაც ზეთისხილის ხე დგას",
    ),
  },
  "plot-1": {
    w: 1600,
    h: 1066,
    small: 800,
    alt: L(
      "Aerial view at dusk of the villa neighbourhood on the slopes below Shavnabada Monastery",
      "ვილების უბანი შავნაბადის მონასტრის ფერდობებზე — ხედი ჰაერიდან მიმწუხრისას",
    ),
  },
  "plot-2": {
    w: 1600,
    h: 1066,
    small: 800,
    alt: L(
      "Aerial view of the green ridge with its woodland park, walking paths and golf fairways",
      "მწვანე ქედის ხედი ჰაერიდან: ტყე-პარკი, საფეხმავლო ბილიკები და გოლფის მოედნები",
    ),
  },
  "plot-3": {
    w: 1600,
    h: 1030,
    small: 800,
    alt: L(
      "Evening view from the ridge over autumn trees and a fairway to the lights of Tbilisi",
      "საღამოს ხედი ქედიდან შემოდგომის ხეებსა და გოლფის მოედანზე, შორს თბილისის შუქები",
    ),
  },
  "golf-1": {
    w: 1600,
    h: 1067,
    small: 800,
    alt: L(
      "Aerial view of a golf hole with sand bunkers and the green, and the city of Tbilisi beyond",
      "გოლფის მოედნის ხედი ჰაერიდან: ფერვეი, ქვიშის ბუნკერები და გრინი, შორს თბილისი",
    ),
  },
  "dining-1": {
    w: 1600,
    h: 1067,
    small: 800,
    alt: L(
      "Clubhouse restaurant terrace lit with string lights at twilight, above the putting green and golf carts",
      "კლუბის რესტორნის ტერასა ციმციმა განათებით ბინდისას, ქვემოთ პატინგ-გრინი და გოლფის კარები",
    ),
  },
  "nature-1": {
    w: 1600,
    h: 1067,
    small: 800,
    alt: L(
      "Shavnabada Monastery on its pine-covered hill above the golf course",
      "შავნაბადის მონასტერი ფიჭვნარით დაფარულ გორაზე, გოლფის მოედნის თავზე",
    ),
  },
  "panorama-1": {
    w: 2400,
    h: 800,
    small: 1200,
    alt: L(
      "Wide view from the ridge at dusk: the golf course below and the lights of Tbilisi across the valley",
      "ფართო ხედი ქედიდან მიმწუხრისას: ქვემოთ გოლფის მოედანი, ხეობის გადაღმა თბილისის შუქები",
    ),
  },
} satisfies Record<string, Photo>;

export type PhotoKey = keyof typeof PHOTOS;

export const isPhotoKey = (key: string): key is PhotoKey => key in PHOTOS;

const photo = (key: string): Photo & { key: PhotoKey } => {
  if (!isPhotoKey(key)) throw new Error(`Unknown photo: ${key}`);
  return { key, ...PHOTOS[key] };
};

export const photoAlt = (key: string, locale: Locale) => photo(key).alt[locale];

/** The small variant alone, for thumbnails and avatars. */
export const photoThumbSrc = (key: string) => {
  const p = photo(key);
  return `/images/${p.key}-${p.small}.webp`;
};

/** src/srcSet/width/height for an <img>; pair with a `sizes` that fits the layout. */
export function photoProps(key: string) {
  const p = photo(key);
  return {
    src: `/images/${p.key}.webp`,
    srcSet: `/images/${p.key}-${p.small}.webp ${p.small}w, /images/${p.key}.webp ${p.w}w`,
    width: p.w,
    height: p.h,
  };
}

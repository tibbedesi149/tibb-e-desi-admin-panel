import type { DbProduct, StoreSettings } from '@/lib/types';

/** What can be typed for a label, with the longest text allowed. */
export const LABEL_FIELDS = {
  shape: 10, look: 20, height_cm: 6, around_cm: 6,
  name: 60, urdu: 60, claim: 80, claim_hi: 80,
  use: 600, care: 900, care_hi: 300, ingredients: 1500,
  net: 30, mrp: 20, maker: 300, licence: 60, address: 300, phone: 30,
  batch: 30, mfg: 30, expiry: 30,
} as const;

export type LabelField = keyof typeof LABEL_FIELDS;
export type LabelText = Record<LabelField, string>;

export const SHAPES: Record<string, string> = { bottle: 'Bottle', jar: 'Wide jar', vial: 'Small vial' };

const SIZE: Record<string, [height: string, around: string]> = { bottle: ['10.5', '15'], jar: ['9.2', '22.5'], vial: ['4.6', '5'] };

export interface Look { label: string; ground: string; tone: string; wash: string; accent: string; art: string }

export const LOOKS: Record<string, Look> = {
  hair: { label: 'Green, onion', ground: '#0f3a2d', tone: '#1d5a45', wash: '#dfe9d2', accent: '#1f5a45', art: 'hair' },
  plain: { label: 'Green, leaves only', ground: '#0f3a2d', tone: '#1d5a45', wash: '#dfe9d2', accent: '#1f5a45', art: 'plain' },
  shampoo: { label: 'Brown, shikakai and amla', ground: '#3a2416', tone: '#5c3d29', wash: '#efe3cc', accent: '#7a4326', art: 'shik' },
  herbal: { label: 'Blue, hibiscus and coconut', ground: '#16264d', tone: '#2b3f70', wash: '#dfe9d2', accent: '#26427f', art: 'herbal' },
  massage: { label: 'Rust, oil drop', ground: '#5a1f12', tone: '#7c3523', wash: '#f5dcc4', accent: '#8a3420', art: 'massage' },
  head: { label: 'Purple, oil drop', ground: '#35204f', tone: '#523a72', wash: '#e8def2', accent: '#5a3d82', art: 'head' },
  baby: { label: 'Teal, pink flowers', ground: '#1d5a5c', tone: '#347678', wash: '#fbe6e0', accent: '#1d6a6c', art: 'baby' },
  brain: { label: 'Maroon, almond and walnut', ground: '#5b1a22', tone: '#7a2b32', wash: '#f3dfc0', accent: '#8c2a2a', art: 'brain' },
  tooth: { label: 'Dark blue, tooth', ground: '#0e3b52', tone: '#1d5a75', wash: '#d6eaf0', accent: '#14607f', art: 'tooth' },
};

const KEEP = 'बच्चों की पहुँच से दूर रखें।\nठंडी, सूखी जगह पर रखें।';
const OUTSIDE = `केवल बाहरी उपयोग के लिए।\n${KEEP}`;
const OIL_CARE = 'For external use only. Test on a small patch of skin first. Stop if it burns or itches. Keep away from eyes; rinse with water if it gets in. Store in a cool, dark place.';

/** Wording made for one product, by its id. */
const WORDING: Record<string, Partial<LabelText>> = {
  'hair-oil': {
    look: 'hair', claim: 'For hair fall care', claim_hi: 'बालों की देखभाल के लिए', care_hi: OUTSIDE, care: OIL_CARE,
    use: 'Comb your hair to remove knots. Apply the oil to the scalp along the parting, from front to back. Massage the roots gently with fingertips.',
  },
  'shikakai-shampoo': {
    look: 'shampoo', claim: 'For washing hair', claim_hi: 'बाल धोने के लिए', care_hi: OUTSIDE, net: '500 ml',
    use: 'Wet your hair. Massage a little shampoo into the scalp and hair until it lathers. Rinse it out well with water.',
    care: 'For external use only. Keep away from eyes; rinse with plenty of water if it gets in. Stop if your scalp burns or itches.',
  },
  'herbal-hair-oil': {
    look: 'herbal', claim: 'For oiling hair', claim_hi: 'बालों में लगाने के लिए', care_hi: OUTSIDE, care: OIL_CARE,
    use: 'Comb your hair to remove knots. Apply the oil to the scalp along the parting. Massage the roots gently with fingertips.',
  },
  'massage-oil': {
    look: 'massage', claim: 'For body massage', claim_hi: 'शरीर की मालिश के लिए', care_hi: OUTSIDE,
    use: 'Pour a little oil into your palm. Massage it gently into the skin with your hands. Wash your hands afterwards.',
    care: 'For external use only. Test on a small patch of skin first. Stop if it burns or itches. Do not use on cuts or broken skin. Keep away from eyes. See a doctor for pain that does not go away.',
  },
  'head-oil': {
    look: 'head', claim: 'For head massage', claim_hi: 'सिर की मालिश के लिए', care_hi: OUTSIDE,
    use: 'Take a few drops on your fingertips. Massage gently into the scalp. Wash your hands afterwards.',
    care: 'For external use only. Test on a small patch of skin first. Stop if it burns or itches. Keep away from eyes. See a doctor for headaches that are strong or keep coming back.',
  },
  'baby-oil': {
    look: 'baby', claim: 'For baby massage', claim_hi: 'बच्चों की मालिश के लिए', care_hi: OUTSIDE,
    use: 'Warm a little oil between your palms. Massage it gently into the skin.',
    care: 'For external use only. Ask a doctor before using it on a newborn. Test on a small patch of skin first. Stop if the skin turns red. Keep away from eyes, nose and mouth. Never leave the bottle with a child.',
  },
  'brain-king': {
    shape: 'jar', look: 'brain', claim: 'With brahmi, almond and walnut', claim_hi: 'ब्राह्मी, बादाम और अखरोट के साथ', net: '200 g',
    care: 'Contains almonds and walnuts. Do not use if you are allergic to nuts.\nContains honey: never give to a baby under 1 year.\nAsk a doctor before giving it to children, or if you are pregnant, breastfeeding, unwell or taking any medicine. Do not stop a medicine your doctor has prescribed.\nClose the lid tightly. Keep in a cool, dry place. Use a dry spoon.',
    care_hi: `इसमें बादाम और अखरोट है।\n${KEEP}`,
  },
  'tooth-cleaner': {
    shape: 'vial', look: 'tooth', claim: 'For paan, gutka and cigarette stains', claim_hi: 'पान, गुटखा और सिगरेट के दाग के लिए', net: '10 ml',
    care: 'Do not swallow. Keep away from eyes. Stop if your teeth or gums hurt, and see a dentist. Do not use on broken teeth or sore gums. Not for children. Store cool and dark.',
    care_hi: 'निगलें नहीं। बच्चों से दूर रखें।',
  },
};

const phoneText = (phone: string | null) => {
  const d = (phone ?? '').replace(/\D/g, '').replace(/^(?:91|0)(?=\d{10}$)/, '');
  return d.length === 10 ? `${d.slice(0, 5)} ${d.slice(5)}` : (phone ?? '');
};

/** The label before anything is typed: from the product, the store settings and the wording above. */
export function labelDefaults(p: DbProduct, settings: Pick<StoreSettings, 'phone' | 'address'> | null): LabelText {
  const wording = WORDING[p.id] ?? {};
  // Prices follow the first choice, and so does the MRP of one pack.
  const mrp = Math.max(Number(p.variants[0]?.original_price ?? p.original_price) || 0, Number(p.price) || 0);
  const [height_cm, around_cm] = SIZE[wording.shape ?? 'bottle'];
  return {
    shape: 'bottle', look: 'plain', height_cm, around_cm,
    name: p.name, urdu: p.urdu_name ?? '', claim: '', claim_hi: '',
    use: p.how_to_use ?? '', care: p.care ?? '', care_hi: KEEP, ingredients: (p.ingredients ?? []).join('\n'),
    net: '', mrp: mrp ? `₹${mrp.toFixed(2)}` : '', maker: '', licence: '',
    address: settings?.address ?? '', phone: phoneText(settings?.phone ?? null),
    batch: '', mfg: '', expiry: '',
    ...wording,
  };
}

const MUST: [LabelField, string][] = [
  ['net', 'size'], ['mrp', 'MRP'], ['ingredients', 'ingredients'], ['use', 'how to use'],
  ['maker', 'maker'], ['licence', 'licence number'], ['address', 'your address'], ['phone', 'customer care number'],
];

/** What a finished label needs and this one does not have. */
export const labelBlanks = (t: LabelText) => MUST.filter(([k]) => !t[k].trim()).map(([, name]) => name);

/** Every shape has a size of its own, used until another is typed. */
export const sizeOf = (shape: string) => SIZE[shape] ?? SIZE.bottle;

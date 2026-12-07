import 'server-only';
import { GoogleGenAI, ThinkingLevel, Type, type Schema } from '@google/genai';
import { env } from '@/config/env';
import type { AdvertiserType, HeatingType } from '@/domain/apartment';
import type { ListingData } from './extract-listing';

const LISTING_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, nullable: true },
    description: {
      type: Type.STRING,
      nullable: true,
      description:
        'Well-structured, readable summary in the original language using newlines (\\n\\n between paragraphs and "• " bullet points for key details: layout, equipment, utilities, location, rules).',
    },
    price: { type: Type.NUMBER, nullable: true, description: 'Monthly rent price (integer).' },
    currency: {
      type: Type.STRING,
      nullable: true,
      description: '3-letter ISO currency code (e.g. PLN, EUR, USD, UAH, GBP).',
    },
    adminFee: {
      type: Type.NUMBER,
      nullable: true,
      description: 'Administrative/HOA/czynsz monthly fee.',
    },
    mediaFee: {
      type: Type.NUMBER,
      nullable: true,
      description: 'Monthly utilities/media fee if stated as a number.',
    },
    electricityFee: {
      type: Type.NUMBER,
      nullable: true,
      description: 'Monthly electricity cost if stated as a number.',
    },
    gasFee: {
      type: Type.NUMBER,
      nullable: true,
      description: 'Monthly gas cost if stated as a number.',
    },
    utilitiesNote: {
      type: Type.STRING,
      nullable: true,
      description: 'Short note about utilities/extra costs (e.g. "prąd i gaz wg zużycia").',
    },
    deposit: { type: Type.NUMBER, nullable: true, description: 'Security deposit / kaucja.' },
    commissionFee: {
      type: Type.NUMBER,
      nullable: true,
      description: 'Agency commission fee if stated as a number (0 if explicitly no commission).',
    },
    commissionNote: {
      type: Type.STRING,
      nullable: true,
      description: 'Short commission note (e.g. "0% prowizji", "bez prowizji", "1 miesiąc").',
    },
    totalMonthly: {
      type: Type.NUMBER,
      nullable: true,
      description:
        'Total monthly cost (rent + adminFee + utilities) if stated or clearly sum-able.',
    },
    district: { type: Type.STRING, nullable: true, description: 'City district / neighborhood.' },
    street: { type: Type.STRING, nullable: true, description: 'Street name / address.' },
    lat: { type: Type.NUMBER, nullable: true, description: 'Latitude if present.' },
    lng: { type: Type.NUMBER, nullable: true, description: 'Longitude if present.' },
    areaM2: { type: Type.NUMBER, nullable: true, description: 'Area in square meters.' },
    rooms: { type: Type.INTEGER, nullable: true, description: 'Number of rooms.' },
    floor: {
      type: Type.INTEGER,
      nullable: true,
      description: 'Floor number (0 for ground floor / parter).',
    },
    totalFloors: { type: Type.INTEGER, nullable: true, description: 'Total floors in building.' },
    heating: {
      type: Type.STRING,
      nullable: true,
      enum: ['district', 'gas', 'electric', 'other'],
    },
    availableFrom: { type: Type.STRING, nullable: true },
    advertiserType: {
      type: Type.STRING,
      nullable: true,
      enum: ['private', 'agency'],
    },
    contact: {
      type: Type.STRING,
      nullable: true,
      description: 'Contact phone number or advertiser name if present.',
    },
    elevator: { type: Type.BOOLEAN, nullable: true },
    petsAllowed: { type: Type.BOOLEAN, nullable: true },
    kidsAllowed: { type: Type.BOOLEAN, nullable: true },
    furnished: { type: Type.BOOLEAN, nullable: true },
    balcony: { type: Type.BOOLEAN, nullable: true },
    garden: { type: Type.BOOLEAN, nullable: true },
    cellar: { type: Type.BOOLEAN, nullable: true },
    parking: { type: Type.BOOLEAN, nullable: true },
    duplex: { type: Type.BOOLEAN, nullable: true },
    images: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        'Direct HTTP(S) URLs ONLY of the actual apartment/house photos. Exclude logos, icons, avatars, banners, maps, and similar listings.',
    },
  },
  required: ['images'],
};

const SYSTEM_PROMPT = `You are a universal real-estate listing parser.
Extract as many structured apartment/house rental details as possible from the provided webpage content (Markdown or HTML) regardless of country or language.
Rules:
- Thoroughly read BOTH the parameter table AND the full description text to extract every mentioned field (fees, utilities, deposit, commission, amenities, pets, kids, parking, cellar, balcony, garden, elevator, heating, floor, contact, availability).
- Return null ONLY for fields that are genuinely not mentioned anywhere in the content. Do not invent values.
- Normalize currency to a 3-letter ISO code (PLN, EUR, USD, UAH, GBP, etc.).
- For all numeric money fields (price, adminFee, mediaFee, electricityFee, gasFee, deposit, commissionFee, totalMonthly), return whole numbers (no currency symbols or spaces).
- For "images", include ONLY direct HTTP(S) URLs of the actual property photos. Ignore site logos, UI icons, user avatars, ad banners, map tiles, and thumbnails of other/similar listings.
- For "description", NEVER write a single wall-of-text line. Format it cleanly in the listing's original language using blank lines (\\n\\n) between short sections and "• " bullet points for key facts (layout, equipment, utilities/fees, location/transit, rules/availability).`;

const MAX_INPUT_CHARS = 120_000;

function isHttpUrl(v: unknown): v is string {
  return typeof v === 'string' && /^https?:\/\//i.test(v);
}

function toInt(v: unknown): number | undefined {
  return typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : undefined;
}

function toFloat(v: unknown): number | undefined {
  return typeof v === 'number' && Number.isFinite(v) ? v : undefined;
}

function toBool(v: unknown): boolean | undefined {
  return typeof v === 'boolean' ? v : undefined;
}

function toStr(v: unknown): string | undefined {
  return typeof v === 'string' && v.trim() ? v.trim() : undefined;
}

export async function extractListingWithAi(
  content: string,
  maxImages: number,
): Promise<ListingData> {
  const apiKey = env.geminiApiKey;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured');
  }

  const ai = new GoogleGenAI({ apiKey });
  const trimmed = content.length > MAX_INPUT_CHARS ? content.slice(0, MAX_INPUT_CHARS) : content;

  const response = await ai.models.generateContent({
    model: env.geminiModel,
    contents: `${SYSTEM_PROMPT}\n\n---\n\n${trimmed}`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: LISTING_RESPONSE_SCHEMA,
      temperature: 0.1,
      thinkingConfig: {
        thinkingLevel: ThinkingLevel.LOW,
      },
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error('Gemini returned an empty response');
  }

  const parsed = JSON.parse(text) as Record<string, unknown>;
  const rawImages = Array.isArray(parsed.images) ? parsed.images.filter(isHttpUrl) : [];
  const uniqueImages = [...new Set(rawImages)].slice(0, maxImages);

  return {
    title: toStr(parsed.title),
    description: toStr(parsed.description),
    price: toInt(parsed.price),
    currency: toStr(parsed.currency)?.toUpperCase(),
    adminFee: toInt(parsed.adminFee),
    mediaFee: toInt(parsed.mediaFee),
    electricityFee: toInt(parsed.electricityFee),
    gasFee: toInt(parsed.gasFee),
    utilitiesNote: toStr(parsed.utilitiesNote),
    deposit: toInt(parsed.deposit),
    commissionFee: toInt(parsed.commissionFee),
    commissionNote: toStr(parsed.commissionNote),
    totalMonthly: toInt(parsed.totalMonthly),
    district: toStr(parsed.district),
    street: toStr(parsed.street),
    lat: toFloat(parsed.lat),
    lng: toFloat(parsed.lng),
    areaM2: toFloat(parsed.areaM2),
    rooms: toInt(parsed.rooms),
    floor: toInt(parsed.floor),
    totalFloors: toInt(parsed.totalFloors),
    heating: toStr(parsed.heating) as HeatingType | undefined,
    availableFrom: toStr(parsed.availableFrom),
    advertiserType: toStr(parsed.advertiserType) as AdvertiserType | undefined,
    contact: toStr(parsed.contact),
    elevator: toBool(parsed.elevator),
    petsAllowed: toBool(parsed.petsAllowed),
    kidsAllowed: toBool(parsed.kidsAllowed),
    furnished: toBool(parsed.furnished),
    balcony: toBool(parsed.balcony),
    garden: toBool(parsed.garden),
    cellar: toBool(parsed.cellar),
    parking: toBool(parsed.parking),
    duplex: toBool(parsed.duplex),
    images: uniqueImages,
  };
}

import Image from 'next/image';

const STORAGE = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/store-images/`;

/** A photo filling its box (which must be `relative`), sent at the size it is shown. */
export function Photo({ src, sizes }: { src: string; sizes: string }) {
  if (src.startsWith('/') || src.startsWith(STORAGE)) {
    return <Image src={src} alt="" fill sizes={sizes} className="object-cover" />;
  }
  return <img src={src} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />;
}

import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { Noto_Nastaliq_Urdu, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-jakarta' });
const nastaliq = Noto_Nastaliq_Urdu({ weight: '400', subsets: ['arabic'], variable: '--font-nastaliq', preload: false });

export const metadata: Metadata = {
  title: 'Tibb-e-Desi admin',
  robots: { index: false, follow: false },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Known before the page is sent, so black mode never flashes white.
  const theme = (await cookies()).get('theme')?.value === 'dark' ? 'dark' : 'light';
  return (
    <html lang="en-IN" data-theme={theme} className={`${jakarta.variable} ${nastaliq.variable}`}>
      <body>
        <svg width="0" height="0" aria-hidden="true" className="absolute">
          <clipPath id="mehrab" clipPathUnits="objectBoundingBox">
            <path d="M0 1V.36C0 .29.03.25.08.24 .08.17.13.13.2.13 .22.07.29.05.36.05 .42.045.47.025.5 0 .53.025.58.045.64.05 .71.05.78.07.8.13 .87.13.92.17.92.24 .97.25 1 .29 1 .36V1Z" />
          </clipPath>
        </svg>
        {children}
      </body>
    </html>
  );
}

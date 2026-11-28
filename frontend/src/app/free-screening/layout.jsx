import { Noto_Sans_Bengali, Baloo_Da_2 } from 'next/font/google';

const noto = Noto_Sans_Bengali({ subsets: ['bengali', 'latin'], weight: ['400', '500', '600', '700'], variable: '--font-bn', display: 'swap' });
const baloo = Baloo_Da_2({ subsets: ['bengali', 'latin'], weight: ['600', '700', '800'], variable: '--font-bn-head', display: 'swap' });

export const metadata = {
  title: { absolute: 'ফ্রি স্ক্রিনিং বুক করুন | Cares Bangladesh' },
  description: 'আপনার শিশুর কথা, আচরণ বা বিকাশ নিয়ে চিন্তিত? ৩টি সহজ ধাপে ফ্রি স্ক্রিনিং বুক করুন।',
  robots: { index: false, follow: false },
};

// Bare landing layout: Bengali fonts, no site header or footer
export default function FreeScreeningLayout({ children }) {
  return <div className={`${noto.variable} ${baloo.variable}`}>{children}</div>;
}

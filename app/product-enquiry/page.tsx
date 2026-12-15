import type { Metadata } from 'next';
import { HomeLayout } from '@/shared/layouts/home';
import ProductEnquiryView from '@/modules/product-enquiry/views/product-enquiry-view';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.extremeamps.in';

export const metadata: Metadata = {
  title: 'Request an Unavailable Audio Product',
  description:
    'Looking for an amplifier board or audio product that is unavailable at Extreme Amps? Send us a product request and our team will get back to you.',
  keywords: [
    'request unavailable audio product',
    'request amplifier board',
    'out of stock audio products',
    'Extreme Amps product enquiry',
  ],
  robots: { index: true, follow: true },
  alternates: { canonical: `${SITE_URL}/product-enquiry` },
  openGraph: {
    title: 'Request an Unavailable Audio Product | Extreme Amps',
    description:
      'Tell Extreme Amps which amplifier board or audio product you are looking for. Submit a product request and our team will contact you.',
    url: `${SITE_URL}/product-enquiry`,
    siteName: 'Extreme Amps',
    type: 'website',
    locale: 'en_IN',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Request an Unavailable Audio Product | Extreme Amps',
    description:
      'Looking for an amplifier board or audio product? Send a product request to the Extreme Amps team.',
  },
};

export default function Page() {
  return (
    <HomeLayout>
      <ProductEnquiryView />
    </HomeLayout>
  );
}

import type { Metadata } from 'next';
import { HomeLayout } from '@/shared/layouts/home';
import ProductEnquiryView from '@/modules/product-enquiry/views/product-enquiry-view';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.extremeamps.in';

export const metadata: Metadata = {
  title: 'Request an Unavailable Product',
  description: 'Request a product that is currently unavailable in our store.',
  robots: { index: true, follow: true },
  alternates: { canonical: `${SITE_URL}/product-enquiry` },
};

export default function Page() {
  return (
    <HomeLayout>
      <ProductEnquiryView />
    </HomeLayout>
  );
}

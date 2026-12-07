import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SmoothScroll from "@/components/SmoothScroll";
import Cursor from "@/components/Cursor";
import Loader from "@/components/Loader";
import { getSettings } from "@/lib/settings";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const { brand } = await getSettings();
  return (
    <>
      <SmoothScroll />
      <Cursor />
      <Loader icon={brand.logoIconUrl} />
      <Header name={brand.name} logo="/brand/logo-horizontal-black.png" />
      <main className="pt-16">{children}</main>
      <Footer />
    </>
  );
}

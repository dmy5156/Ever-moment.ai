import "@fontsource/noto-sans-devanagari/400.css";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/cormorant-garamond/500-italic.css";
import "@fontsource/dm-sans/400.css";
import "./style.css";
export const metadata = {
  title: "EverMoment — The invitation studio",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

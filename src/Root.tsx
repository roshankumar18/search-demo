import { useEffect, useState } from "react";
import App from "./App";
import PlatformDemo from "./pages/PlatformDemo";

const onPlatform = () => window.location.hash.startsWith("#/platform");

/** No router library: the hash picks the page. "/" is the compare-backends demo, "#/platform" the Helium platform demo. */
export default function Root() {
  const [platform, setPlatform] = useState(onPlatform);
  useEffect(() => {
    const sync = () => setPlatform(onPlatform());
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  const tab = (active: boolean) =>
    `rounded-full px-4 py-1.5 text-sm font-medium ${active ? "bg-stone-900 text-white" : "text-stone-600 hover:bg-stone-100"}`;
  return (
    <>
      <nav aria-label="Demo pages" className="flex justify-center gap-1 border-b border-stone-200 bg-white px-4 py-2">
        <a href="#/" className={tab(!platform)} aria-current={!platform ? "page" : undefined}>Compare backends</a>
        <a href="#/platform" className={tab(platform)} aria-current={platform ? "page" : undefined}>Helium platform</a>
      </nav>
      {platform ? <PlatformDemo /> : <App />}
    </>
  );
}

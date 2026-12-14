import { defineConfig, minimal2023Preset } from "@vite-pwa/assets-generator/config";

// Generates the PWA / favicon / Apple icons from the PrintFix mark: `npm run generate-pwa-assets`
export default defineConfig({
  headLinkOptions: { preset: "2023" },
  preset: {
    ...minimal2023Preset,
    // The mark is navy and sky blue, so its tiles stay white
    maskable: { ...minimal2023Preset.maskable, padding: 0.2, resizeOptions: { background: "#ffffff" } },
    apple: { ...minimal2023Preset.apple, padding: 0.12, resizeOptions: { background: "#ffffff" } },
  },
  images: ["public/icon-source.png"],
});

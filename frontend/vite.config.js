
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["pwa-icon.svg", "pwa-192.png", "pwa-512.png"],

      manifest: {
        id: "/",
        name: "CJ Connects Jodi",
        short_name: "CJ Connects",
        description: "Connect, chat and stay in touch with CJ Connects Jodi.",
        theme_color: "#1769e0",
        background_color: "#f5f8ff",
        display: "standalone",
        orientation: "portrait",
        start_url: "/",
        scope: "/",

        icons: [
          {
            src: "/pwa-192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any"
          },
          {
            src: "/pwa-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any"
          }
        ],

        screenshots: [
          {
            src: "/screenshots/desktop.png",
            sizes: "1920x1080",
            type: "image/png",
            form_factor: "wide",
            label: "CJ Connects Jodi desktop experience"
          },
          {
            src: "/screenshots/mobile.png",
            sizes: "1080x1920",
            type: "image/png",
            label: "CJ Connects Jodi mobile experience"
          }
        ]
      },

      workbox: {
        navigateFallbackDenylist: [/^\/api\//],
        cleanupOutdatedCaches: true
      }
    })
  ]
});

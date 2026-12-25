# Gypsy Toy Studio — Interactive 3D Product Portfolio

A clean, mobile-friendly **3D Product Portfolio** showcasing all **9 handcrafted MDF wooden products** from Gypsy Toy Studio, with **6 painted color variations** on every product and a prefilled **Enquire** modal.

## Products (9 Handcrafted Silhouettes)
1. **Stepped Wooden Desk Organizer** — `18 × 18 × 9.5 cm` (`7 × 7 × 3.7 in`)
2. **3-Slot Compact Stationery Organizer** — `19 × 8 × 8.5 cm` (`7.5 × 3 × 3.1 in`)
3. **Wooden Handle Storage Caddy** — `17 × 10 × 15 cm` (`6.7 × 3.9 × 5.9 in`)
4. **Curved-Side Wooden Book Rack** — `25 × 12.5 × 18 cm` (`9.8 × 4.9 × 7 in`)
5. **Square Wooden Pen Stand** — `8.5 × 8.5 × 11 cm` (`3.3 × 3.3 × 4.3 in`)
6. **2-Slot Wooden Stationery Organizer** — `15.2 × 9 × 10.2 cm` (`6 × 3.5 × 4 in`)
7. **Cutout Handle Wooden Storage Tote** — `22.9 × 12.7 × 20.3 cm` (`9 × 5 × 8 in`)
8. **Slanted Desk Organizer with Drawer** — `24 × 22 × 17 cm` (`9.4 × 8.7 × 6.7 in`)
9. **Wooden Money Bank (Piggy Bank)** — `17.8 × 9.1 × 20.3 cm` (`7 × 3.6 × 8 in`, box `7"` H + `1"` legs)

## Features
- **Interactive 3D Viewer** (`engine3d.js`) — Zero-dependency real-cm 3D model renderer (drag 360°, pinch/scroll/slider zoom, 45° step buttons, auto-rotate, reset camera).
- **All Side Views** — One-click camera presets and 6 synchronized blueprint thumbnails (`3/4 View`, `Front`, `Back`, `Left`, `Right`, `Top`).
- **Studio Photo & Size Sheet Switcher** — Toggle between the color-customizable **3D Interactive** view, the original **Studio Photo**, and the **Size Sheet**.
- **True-to-Scale 8-Product Comparison** — All 8 pieces rendered side by side at the exact same centimeter scale (`cm` & `in`).
- **Enquiry Modal** — Prefilled product, color, dimensions, name, and quantity with Copy Message, Instagram DM, Email, and optional WhatsApp buttons.

## Files
- `index.html` — Mobile-friendly 3D portfolio layout & enquiry modal.
- `styles.css` — Warm gallery design system (desktop, tablet & mobile dock).
- `data.js` — All 8 products, exact `cm` geometry, and 6 color variations.
- `engine3d.js` — Zero-dependency 3D product renderer & scale-lineup engine.
- `app.js` — Orbit drag/pinch controls, smooth camera presets, color/name sync, and enquiry modal.
- `Images/` — Cropped studio photos and dimension sheets (capital `I` matches Vercel).

## Preview & Share
Double-click `index.html` to run locally (works 100% offline). Upload all files and `Images/` to Netlify Drop, GitHub Pages, or Vercel to share as a live portfolio link.

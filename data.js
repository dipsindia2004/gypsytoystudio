// ============================================================================
// GYPSY TOY STUDIO — INTERACTIVE 3D PRODUCT PORTFOLIO DATA
// Exact dimensions & 6 painted color variations from Gypsy Toy Studio Products.pdf
// ============================================================================

const STORE_CONFIG = {
  brandName: "Gypsy Toy Studio",
  tagline: "handmade wooden toys",
  zwendeUrl: "https://www.zwende.com/collections/gypsy-toy-studio",
  instagramHandle: "@gypsytoystudio",
  instagramUrl: "https://www.instagram.com/gypsytoystudio/",
  material: "Handcrafted Painted MDF Wood",
  care: "Wipe gently with a dry or slightly damp soft cloth"
};

const COLOR_KEYS = ["Yellow", "Teal", "Green", "Pink", "Red", "Blue"];

const COLOR_MAP = {
  Yellow: { label: "Sunny Yellow", hex: "#F7BE49", rgb: [247, 190, 73] },
  Teal:   { label: "Aqua Teal",    hex: "#3BC3B5", rgb: [59, 195, 181] },
  Green:  { label: "Leaf Green",   hex: "#61C240", rgb: [97, 194, 64] },
  Pink:   { label: "Blush Pink",   hex: "#E97B9D", rgb: [233, 123, 157] },
  Red:    { label: "Crimson Red",  hex: "#B81D31", rgb: [184, 29, 49] },
  Blue:   { label: "Royal Blue",   hex: "#1657B5", rgb: [22, 87, 181] }
};

const CAMERA_PRESETS = [
  { id: "iso",   label: "3/4 View",  yaw: -36,  pitch: 24,  zoom: 1.0,  hint: "Balanced isometric view showing front & interior" },
  { id: "front", label: "Front",     yaw: 0,    pitch: 2,   zoom: 1.05, hint: "Direct front elevation showing face & name placement" },
  { id: "back",  label: "Back",      yaw: 180,  pitch: 4,   zoom: 1.05, hint: "Rear solid back panel view" },
  { id: "left",  label: "Left",      yaw: 90,   pitch: 3,   zoom: 1.08, hint: "Left side profile showing depth & height taper" },
  { id: "right", label: "Right",     yaw: -90,  pitch: 3,   zoom: 1.08, hint: "Right side profile showing depth & height taper" },
  { id: "top",   label: "Top",       yaw: 0,    pitch: 84,  zoom: 1.02, hint: "Overhead plan view showing exact compartments" }
];

// All 5 PDF products with exact real-world cm geometry for the 3D viewer
const PRODUCTS = [
  {
    id: "stepped-desk-organizer",
    code: "01",
    title: "Stepped Wooden Desk Organizer",
    shortTitle: "Stepped Organizer",
    subtitle: "2-Tier • 3 Tall Back Slots + Wide Front Tray",
    defaultColor: "Yellow",
    dims: { w: 18, d: 18, h: 9.5, wall: 0.6 },
    dimensionsCm: "18 × 18 × 9.5 cm",
    dimensionsIn: "7 × 7 × 3.7 in",
    compartments: "4 zones (3 rear slots + 1 wide front tray)",
    weight: "~650 g",
    image: "Images/stepped-organizer.png",
    dimsImage: "Images/stepped-organizer-dims.png",
    supportsName: true,
    defaultName: "Riaana",
    summary: "Our largest square-footprint desk organizer. The tall rear row holds pens, markers, and scissors upright, while the stepped lower front tray keeps erasers, sharpeners, sticky notes, and crayons within easy reach.",
    fits: [
      { item: "Pens & pencils", detail: "Rear slots (~5.4 cm wide × 8 cm deep each)" },
      { item: "Scissors & rulers", detail: "Upright in tall 9.5 cm rear row" },
      { item: "Crayons & sticky notes", detail: "Wide 16.8 × 7.8 cm front tray" },
      { item: "Erasers & paper clips", detail: "Easy-grab low 4.6 cm front lip" }
    ],
    idealFor: "Kids' study desks, craft tables, shared sibling stationery corners",
    referenceUrl: "https://www.zwende.com/collections/gypsy-toy-studio",
    referenceLabel: "View on Zwende"
  },
  {
    id: "three-slot-stationery-organizer",
    code: "02",
    title: "3-Slot Compact Stationery Organizer",
    shortTitle: "3-Slot Organizer",
    subtitle: "Slim Row • 3 Equal Rectangular Slots",
    defaultColor: "Pink",
    dims: { w: 19, d: 8, h: 8.5, wall: 0.6 },
    dimensionsCm: "19 × 8 × 8.5 cm",
    dimensionsIn: "7.5 × 3 × 3.1 in",
    compartments: "3 equal compartments (~5.6 × 6.8 cm each)",
    weight: "~500 g",
    image: "Images/three-slot-organizer.png",
    dimsImage: "Images/three-slot-organizer-dims.png",
    supportsName: true,
    defaultName: "Raahi",
    summary: "A slim, space-saving stationery bar designed to sit neatly along the back edge of any study table or windowsill. Three identical compartments make sorting pencils, sketch pens, and brushes effortless.",
    fits: [
      { item: "Everyday pencils & pens", detail: "Holds ~10–12 per slot comfortably" },
      { item: "Sketch pens & markers", detail: "Sorted by color across 3 slots" },
      { item: "Small brushes & scissors", detail: "Stands securely in 8.5 cm height" },
      { item: "Slim desk footprint", detail: "Only 8 cm (3 in) deep" }
    ],
    idealFor: "Compact study desks, shelves, bedside corners & return gifts",
    referenceUrl: "https://www.zwende.com/collections/gypsy-toy-studio",
    referenceLabel: "View on Zwende"
  },
  {
    id: "wooden-handle-storage-caddy",
    code: "03",
    title: "Wooden Handle Storage Caddy",
    shortTitle: "Handle Caddy",
    subtitle: "Portable Open Box + Natural Wood Dowel Handle",
    defaultColor: "Pink",
    dims: { w: 17, d: 10, h: 15, wall: 0.6 },
    dimensionsCm: "17 × 10 × 15 cm",
    dimensionsIn: "6.7 × 3.9 × 5.9 in",
    compartments: "1 open carry bay + solid wood top handle",
    weight: "~500 g",
    image: "Images/storage-caddy.png",
    dimsImage: "Images/storage-caddy-dims.png",
    supportsName: true,
    defaultName: "Hrutvi",
    summary: "A charming carry-anywhere wooden tote with tapered side gables and a smooth natural timber dowel handle. Little hands can easily lift their art supplies from the bedroom desk straight to the living room table.",
    fits: [
      { item: "Coloring supplies", detail: "Wide 15.8 × 8.8 cm open interior" },
      { item: "Markers & glue sticks", detail: "Easy overhead access under handle" },
      { item: "Small pocket books", detail: "Supports upright booklets & cards" },
      { item: "Comfortable grip", detail: "Handle rises to 15 cm (5.9 in)" }
    ],
    idealFor: "Portable craft kits, playroom tidying & Montessori study corners",
    referenceUrl: "https://www.zwende.com/collections/gypsy-toy-studio",
    referenceLabel: "View on Zwende"
  },
  {
    id: "curved-book-rack",
    code: "04",
    title: "Curved-Side Wooden Book Rack",
    shortTitle: "Book Rack",
    subtitle: "Deep Upright Holder + Lower Front Display Slot",
    defaultColor: "Pink",
    dims: { w: 25, d: 12.5, h: 18, wall: 0.6 },
    dimensionsCm: "25 × 12.5 × 18 cm",
    dimensionsIn: "9.8 × 4.9 × 7 in",
    compartments: "1 deep upright book bay + 1 narrow lower front slot",
    weight: "~900 g",
    image: "Images/book-rack.png",
    dimsImage: null,
    supportsName: false,
    defaultName: "",
    summary: "Our largest handcrafted silhouette — built to keep storybooks, school notebooks, comics, and coloring pads upright and visible. Smoothly curved sides keep book covers easy to browse, and the lower front cut-out adds a handy slim tray.",
    fits: [
      { item: "Storybooks & comics", detail: "23.8 cm wide upright interior" },
      { item: "A5 & school notebooks", detail: "Supported by 18 cm tall back wall" },
      { item: "Coloring & activity pads", detail: "Generous 11.3 cm internal depth" },
      { item: "Lower front slot", detail: "Great for flat rulers, postcards or markers" }
    ],
    idealFor: "Bedside reading tables, study desks & home library shelves",
    referenceUrl: "https://www.zwende.com/collections/gypsy-toy-studio",
    referenceLabel: "View on Zwende"
  },
  {
    id: "single-pen-stand",
    code: "05",
    title: "Square Wooden Pen Stand",
    shortTitle: "Pen Stand",
    subtitle: "Compact Square Cup + Raised 3D Cutout Accents",
    defaultColor: "Pink",
    dims: { w: 8.5, d: 8.5, h: 11, wall: 0.6 },
    dimensionsCm: "8.5 × 8.5 × 11 cm",
    dimensionsIn: "3.3 × 3.3 × 4.3 in",
    compartments: "1 square deep cup (~7.3 × 7.3 × 10.4 cm inside)",
    weight: "~300 g",
    image: "Images/pen-cup.png",
    dimsImage: null,
    supportsName: false,
    defaultName: "",
    summary: "A minimalist, tall square pen cup accented with raised white 3D cutout motifs (shown with twin leaves). Compact enough for any tiny nook while tall enough to stabilize full-length pencils, rulers, and paintbrushes.",
    fits: [
      { item: "Full-length pencils", detail: "11 cm (4.3 in) tall wall support" },
      { item: "Paintbrushes & pens", detail: "Holds ~12–16 standard instruments" },
      { item: "Desk scissors & scale", detail: "Weighted MDF square base resists tipping" },
      { item: "Tiny footprint", detail: "Fits neatly in an 8.5 × 8.5 cm corner" }
    ],
    idealFor: "Minimal desks, art stations, office tables & thoughtful favors",
    referenceUrl: "https://www.instagram.com/gypsytoystudio/",
    referenceLabel: "Ask on Instagram"
  },
  {
    id: "two-slot-stationery-organizer",
    code: "06",
    title: "2-Slot Wooden Stationery Organizer",
    shortTitle: "2-Slot Organizer",
    subtitle: "Compact Box • 2 Equal Deep Compartments",
    defaultColor: "Pink",
    dims: { w: 15.2, d: 9, h: 10.2, wall: 0.6 },
    dimensionsCm: "15.2 × 9 × 10.2 cm",
    dimensionsIn: "6 × 3.5 × 4 in",
    compartments: "2 equal deep compartments (~6.7 × 7.8 cm each)",
    weight: "~420 g",
    image: "Images/two-slot-organizer.png",
    dimsImage: "Images/two-slot-organizer-dims.png",
    supportsName: true,
    defaultName: "Raahi",
    summary: "A clean, sturdy twin-compartment organizer that fits effortlessly on compact desks, shelves, or craft tables. Deeper and taller than a standard pen bar so markers, brushes, scissors, and pens stay neatly separated in two spacious bays.",
    fits: [
      { item: "Pens & pencils", detail: "Holds ~14–18 upright per compartment" },
      { item: "Markers & highlighters", detail: "Tall 10.2 cm (4 in) wall support" },
      { item: "Scissors & brushes", detail: "Generous 7.8 cm interior depth" },
      { item: "Tidy dual sorting", detail: "Keep daily pens & art tools separate" }
    ],
    idealFor: "Study tables, office desks, art corners & minimalist shelves",
    referenceUrl: "https://www.instagram.com/gypsytoystudio/",
    referenceLabel: "Ask on Instagram"
  },
  {
    id: "cutout-handle-storage-tote",
    code: "07",
    title: "Cutout Handle Wooden Storage Tote",
    shortTitle: "Cutout Handle Tote",
    subtitle: "Large Carry Box • Integrated Side Handle Cutouts",
    defaultColor: "Blue",
    dims: { w: 22.9, d: 12.7, h: 20.3, wall: 0.6 },
    dimensionsCm: "22.9 × 12.7 × 20.3 cm",
    dimensionsIn: "9 × 5 × 8 in",
    compartments: "1 spacious open bay + dual cutout side handles",
    weight: "~780 g",
    image: "Images/cutout-handle-tote.png",
    dimsImage: "Images/cutout-handle-tote-dims.png",
    supportsName: true,
    defaultName: "Yuvaan",
    summary: "A tall, generous carry tote crafted with smooth raised side ears and ergonomic oval cutout handles on both ends. Ideal for storing storybooks, drawing pads, toy figurines, or full stationery sets with effortless room-to-room carrying.",
    fits: [
      { item: "Books & activity pads", detail: "21.7 cm wide upright interior" },
      { item: "Art & coloring kits", detail: "Deep 11.5 cm internal storage bay" },
      { item: "Soft toys & blocks", detail: "Tall 20.3 cm (8 in) raised side support" },
      { item: "Easy two-hand carry", detail: "Smooth arched handle cutouts on both sides" }
    ],
    idealFor: "Kids' bedrooms, playrooms, nursery organization & birthday gifts",
    referenceUrl: "https://www.zwende.com/collections/gypsy-toy-studio",
    referenceLabel: "View on Zwende"
  },
  {
    id: "drawer-desk-organizer",
    code: "08",
    title: "Slanted Desk Organizer with Drawer",
    shortTitle: "Drawer Organizer",
    subtitle: "Multi-Tier • 3 Slanted Slots, 2 Rear Bays & Pull-Out Drawer",
    defaultColor: "Pink",
    dims: { w: 24, d: 22, h: 17, wall: 0.6 },
    dimensionsCm: "24 × 22 × 17 cm",
    dimensionsIn: "9.4 × 8.7 × 6.7 in",
    compartments: "7 zones (3 slanted slots + 2 rear bays + 2-slot drawer)",
    weight: "~1.2 kg",
    image: "Images/drawer-desk-organizer.png",
    dimsImage: "Images/drawer-desk-organizer-dims.png",
    supportsName: false,
    defaultName: "",
    summary: "Our largest all-in-one study and craft station. Combines three angled front slots for quick-grab stationery, two deep full-height rear bays for tall tools or notebooks, and a smooth pull-out lower drawer split into two compartments.",
    fits: [
      { item: "Pens, brushes & markers", detail: "3 angled front compartments" },
      { item: "Notebooks, rulers & tall tools", detail: "2 wide deep rear bays (17 cm tall)" },
      { item: "Erasers, clips & tapes", detail: "Divided 2-section pull-out drawer" },
      { item: "Complete desk hub", detail: "Full 24 × 22 cm (9.4 × 8.7 in) footprint" }
    ],
    idealFor: "Full study stations, teen desks, art & craft studios & dressing tables",
    referenceUrl: "https://www.instagram.com/gypsytoystudio/",
    referenceLabel: "Ask on Instagram"
  },
  {
    id: "wooden-money-bank",
    code: "09",
    title: "Wooden Money Bank (Piggy Bank)",
    shortTitle: "Money Bank",
    subtitle: "Clear Window • Top Coin Slot • Wood Legs",
    defaultColor: "Green",
    dims: { w: 17.8, d: 9.1, h: 20.3, wall: 0.6 },
    dimensionsCm: "17.8 × 9.1 × 20.3 cm",
    dimensionsIn: "7 × 3.6 × 8 in (box 7″ H + 1″ legs)",
    compartments: "Hollow savings box + acrylic front window + removable back panel",
    weight: "~750 g",
    image: "Images/wooden-money-bank.png",
    dimsImage: "Images/wooden-money-bank-views.png",
    supportsName: false,
    defaultName: "",
    summary: "A charming handcrafted wooden piggy bank raised on four tapered natural wood legs. Drop coins or folded notes through the slim top slot, watch savings grow through the clear front acrylic window, and open the recessed removable back panel whenever you're ready.",
    fits: [
      { item: "Coins & folded notes", detail: "Slim top slot accepts Indian coins & currency" },
      { item: "Clear viewing window", detail: "See savings fill up through front acrylic pane" },
      { item: "Easy back access", detail: "Recessed removable back panel with maker plaque" },
      { item: "Raised display stand", detail: "4 sturdy tapered natural wood legs" }
    ],
    idealFor: "Kids' rooms, teaching saving habits, birthday gifts & return favors",
    referenceUrl: "https://www.instagram.com/gypsytoystudio/",
    referenceLabel: "Ask on Instagram"
  }
];

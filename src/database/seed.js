const bcrypt = require('bcryptjs');
const env = require('../config/env');
const { getDb } = require('./db');
const { initializeSchema } = require('./schema');
const { makeHeroAndOgAssets, ensureProductAsset, ensureBlogAsset } = require('../utils/generateAssets');

const CATEGORIES = [
  {
    name: 'Audio & Accessories',
    slug: 'audio-accessories',
    description: 'Studio-grade wireless headphones, noise-cancelling earbuds, DACs, and precision audio stands crafted for immersive listening.',
    seo_title: 'Audio & Accessories | Wireless Headphones & Studio Gear — AV',
    seo_description: 'Shop premium wireless headphones, ANC earbuds, and minimalist audio accessories at AV — Aesthetic Ventures.'
  },
  {
    name: 'Desk Essentials',
    slug: 'desk-essentials',
    description: 'Minimalist desk mats, solid aluminum monitor risers, architectural task lamps, and modular organizers for focused work.',
    seo_title: 'Minimalist Desk Essentials & Workspace Organizers — AV',
    seo_description: 'Upgrade your workspace with minimalist desk accessories, wool felt desk mats, and ergonomic monitor stands.'
  },
  {
    name: 'Computer Accessories',
    slug: 'computer-accessories',
    description: 'Low-profile mechanical keyboards, Thunderbolt docks, precision mice, and anodized laptop stands built for peak productivity.',
    seo_title: 'Premium Laptop & Computer Accessories Online — AV',
    seo_description: 'Discover mechanical keyboards, USB-C hubs, and ergonomic laptop accessories designed for modern creators.'
  },
  {
    name: 'Mobile Accessories',
    slug: 'mobile-accessories',
    description: 'MagSafe-compatible chargers, aramid fiber cases, braided GaN cables, and magnetic stands for everyday carry.',
    seo_title: 'Mobile Accessories Online | MagSafe Chargers & Cases — AV',
    seo_description: 'Browse sleek mobile accessories, Qi2 wireless chargers, and durable everyday carry essentials at AV.'
  },
  {
    name: 'Travel Essentials',
    slug: 'travel-essentials',
    description: 'Tech pouches, universal GaN travel adapters, TSA-friendly sleeves, and high-capacity power banks for life in motion.',
    seo_title: 'Tech Travel Essentials & Organizers — AV',
    seo_description: 'Pack smarter with modular tech organizers, GaN travel chargers, and protective laptop sleeves from AV.'
  },
  {
    name: 'Smart Lifestyle',
    slug: 'smart-lifestyle',
    description: 'Ambient LED light bars, smart posture reminders, digital Pomodoro timers, and connected everyday objects.',
    seo_title: 'Modern Smart Lifestyle Gadgets & Productivity Tools — AV',
    seo_description: 'Explore modern lifestyle accessories and productivity gadgets engineered for calm, intentional living.'
  }
];

const PRODUCTS = [
  // Audio & Accessories (6)
  {
    name: 'AV Studio ANC Wireless Headphones',
    slug: 'av-studio-anc-wireless-headphones',
    category: 'audio-accessories',
    price: 299.00,
    discount_price: 249.00,
    stock_quantity: 42,
    sku: 'AV-AUD-001',
    is_featured: 1, is_trending: 1, is_bestseller: 1, is_new_arrival: 0,
    description: 'Engineered with 40mm beryllium-coated drivers and hybrid active noise cancellation, the AV Studio ANC delivers reference-grade clarity wrapped in memory-foam lambskin earcups and anodized aluminum.',
    specifications: { Driver: '40mm Dynamic', Battery: '45 Hours ANC On', Connectivity: 'Bluetooth 5.4 / USB-C Lossless', Weight: '265g', Codec: 'LDAC, AAC, SBC' },
    seo_title: 'AV Studio ANC Wireless Headphones | Buy Tech Accessories Online',
    seo_description: 'Experience 45-hour hybrid ANC and studio-grade audio with AV Studio Wireless Headphones. Free shipping available.'
  },
  {
    name: 'AV Pulse Pro True Wireless Earbuds',
    slug: 'av-pulse-pro-tws-earbuds',
    category: 'audio-accessories',
    price: 169.00,
    discount_price: 139.00,
    stock_quantity: 65,
    sku: 'AV-AUD-002',
    is_featured: 1, is_trending: 1, is_bestseller: 0, is_new_arrival: 1,
    description: 'Pocket-sized acoustic precision with adaptive transparency, IPX5 sweat resistance, and a matte aluminum wireless charging case.',
    specifications: { Driver: '11mm Dual-Magnet', Battery: '8h + 28h Case', WaterResistance: 'IPX5', Charging: 'USB-C & Qi Wireless' },
    seo_title: 'AV Pulse Pro True Wireless Earbuds — Aesthetic Ventures',
    seo_description: 'Compact ANC true wireless earbuds with 36-hour total battery life and crisp call clarity.'
  },
  {
    name: 'Monolith Aluminum Headphone Stand',
    slug: 'monolith-aluminum-headphone-stand',
    category: 'audio-accessories',
    price: 59.00,
    discount_price: null,
    stock_quantity: 80,
    sku: 'AV-AUD-003',
    is_featured: 0, is_trending: 0, is_bestseller: 1, is_new_arrival: 0,
    description: 'CNC-machined from a single block of aerospace aluminum with a weighted silicone base and contoured headband cradle.',
    specifications: { Material: '6061 Anodized Aluminum', Height: '255mm', Base: 'Non-slip Silicone', Weight: '420g' },
    seo_title: 'Monolith Aluminum Headphone Stand | Minimalist Desk Accessories',
    seo_description: 'Keep your over-ear headphones displayed safely with the CNC-machined Monolith Headphone Stand.'
  },
  {
    name: 'AV Reference USB-C DAC Amplifier',
    slug: 'av-reference-usb-c-dac-amp',
    category: 'audio-accessories',
    price: 119.00,
    discount_price: 99.00,
    stock_quantity: 28,
    sku: 'AV-AUD-004',
    is_featured: 0, is_trending: 1, is_bestseller: 0, is_new_arrival: 1,
    description: 'Unlock 32-bit/384kHz lossless audio from your laptop or smartphone with dual ESS Sabre DAC chips and balanced 4.4mm + 3.5mm outputs.',
    specifications: { Chipset: 'Dual ESS ES9219Q', Resolution: '32-bit / 384kHz PCM, DSD256', Output: '3.5mm SE + 4.4mm Balanced', Chassis: 'Matte Black Aluminum' },
    seo_title: 'AV Reference USB-C DAC Amplifier — Portable Hi-Fi Audio',
    seo_description: 'Upgrade wired headphones with lossless 32-bit audio using the AV Reference USB-C DAC.'
  },
  {
    name: 'Braided OFC Studio Audio Cable (2m)',
    slug: 'braided-ofc-studio-audio-cable',
    category: 'audio-accessories',
    price: 34.00,
    discount_price: null,
    stock_quantity: 120,
    sku: 'AV-AUD-005',
    is_featured: 0, is_trending: 0, is_bestseller: 0, is_new_arrival: 0,
    description: 'Oxygen-free copper braided 3.5mm-to-3.5mm cable with 24K gold-plated connectors for zero-interference analog listening.',
    specifications: { Length: '2.0 meters', Conductor: '99.99% OFC Copper', Connectors: '24K Gold-Plated 3.5mm', Jacket: 'Nylon Braided' },
    seo_title: 'Braided OFC Studio Audio Cable 2m — AV Audio Accessories',
    seo_description: 'Durable tangle-free braided 3.5mm audio cable engineered for audiophiles and creators.'
  },
  {
    name: 'AV Acoustic Desk Speaker Pair',
    slug: 'av-acoustic-desk-speaker-pair',
    category: 'audio-accessories',
    price: 249.00,
    discount_price: 219.00,
    stock_quantity: 19,
    sku: 'AV-AUD-006',
    is_featured: 1, is_trending: 0, is_bestseller: 0, is_new_arrival: 1,
    description: 'Compact studio monitors tuned for near-field clarity, featuring Kevlar woofers, silk dome tweeters, and USB-C + Bluetooth 5.3 input.',
    specifications: { Power: '60W RMS Class-D', Drivers: '3.5" Kevlar + 1" Silk Dome', Inputs: 'USB-C, TRS, Bluetooth 5.3', Dimensions: '140 x 210 x 165mm' },
    seo_title: 'AV Acoustic Desk Speaker Pair | Minimalist Studio Monitors',
    seo_description: 'Clean near-field sound for minimalist desks with USB-C and Bluetooth 5.3 connectivity.'
  },

  // Desk Essentials (6)
  {
    name: 'Merino Wool Felt Desk Mat (Large)',
    slug: 'merino-wool-felt-desk-mat',
    category: 'desk-essentials',
    price: 54.00,
    discount_price: 44.00,
    stock_quantity: 95,
    sku: 'AV-DSK-001',
    is_featured: 1, is_trending: 1, is_bestseller: 1, is_new_arrival: 0,
    description: 'Sustainably sourced 4mm merino wool felt desk pad that softens your workspace acoustics, warms your wrists, and anchors your keyboard and mouse.',
    specifications: { Size: '900 x 400 x 4mm', Material: '100% Merino Wool Felt', Backing: 'Anti-slip Natural Rubber', Color: 'Charcoal Obsidian' },
    seo_title: 'Merino Wool Felt Desk Mat | Minimalist Desk Accessories',
    seo_description: 'Transform your workspace with our 900x400mm Charcoal Merino Wool Felt Desk Mat.'
  },
  {
    name: 'Horizon Dual-Tier Monitor Riser',
    slug: 'horizon-dual-tier-monitor-riser',
    category: 'desk-essentials',
    price: 149.00,
    discount_price: 129.00,
    stock_quantity: 34,
    sku: 'AV-DSK-002',
    is_featured: 1, is_trending: 1, is_bestseller: 1, is_new_arrival: 0,
    description: 'Elevate your display to an ergonomic eye level while gaining a concealed lower shelf for keyboards, notebooks, and audio interfaces.',
    specifications: { Width: '1100mm', Material: 'Solid Walnut & Powder-Coated Steel', LoadCapacity: '35kg', Clearance: '95mm' },
    seo_title: 'Horizon Dual-Tier Monitor Riser — Ergonomic Desk Shelf',
    seo_description: 'Solid walnut and steel monitor stand designed to organize and elevate minimalist desk setups.'
  },
  {
    name: 'Lumina Asymmetric Monitor Light Bar',
    slug: 'lumina-asymmetric-monitor-light-bar',
    category: 'desk-essentials',
    price: 89.00,
    discount_price: 74.00,
    stock_quantity: 54,
    sku: 'AV-DSK-003',
    is_featured: 0, is_trending: 1, is_bestseller: 1, is_new_arrival: 0,
    description: 'Zero-glare asymmetric optical light bar with a wireless rotary dimmer puck. Illuminates your desk surface without reflecting on your screen.',
    specifications: { CRI: 'Ra > 97', ColorTemp: '2700K - 6500K Stepless', Control: 'Wireless Rotary Puck', Power: 'USB-C 5V/1A' },
    seo_title: 'Lumina Asymmetric Monitor Light Bar | Desk Lighting — AV',
    seo_description: 'Eye-care LED monitor light bar with wireless dimming puck for glare-free late-night productivity.'
  },
  {
    name: 'Modular Magnetic Cable Organizer Kit',
    slug: 'modular-magnetic-cable-organizer-kit',
    category: 'desk-essentials',
    price: 29.00,
    discount_price: null,
    stock_quantity: 150,
    sku: 'AV-DSK-004',
    is_featured: 0, is_trending: 0, is_bestseller: 1, is_new_arrival: 0,
    description: 'Weighted magnetic bar and 6 silicone cable anchors that keep USB-C, Lightning, and MagSafe cables neatly anchored at the edge of your desk.',
    specifications: { Anchors: '6 Magnetic Clips', BarMaterial: 'Anodized Aluminum + Steel Core', Mounting: 'Micro-suction Reusable Base' },
    seo_title: 'Modular Magnetic Cable Organizer Kit — AV Desk Essentials',
    seo_description: 'Eliminate desk cable clutter with our weighted magnetic cable organizer bar.'
  },
  {
    name: 'CNC Aluminum Catchall Valet Tray',
    slug: 'cnc-aluminum-catchall-valet-tray',
    category: 'desk-essentials',
    price: 49.00,
    discount_price: null,
    stock_quantity: 62,
    sku: 'AV-DSK-005',
    is_featured: 0, is_trending: 0, is_bestseller: 0, is_new_arrival: 1,
    description: 'Precision-milled desk tray lined with microsuede to hold your pens, SD cards, earbuds, and keys in quiet order.',
    specifications: { Dimensions: '220 x 110 x 18mm', Material: 'Bead-blasted Aluminum & Microsuede', Weight: '380g' },
    seo_title: 'CNC Aluminum Catchall Valet Tray — Minimalist Desk Organizer',
    seo_description: 'Keep everyday carry items and stationery organized in a precision-milled aluminum tray.'
  },
  {
    name: 'Aero Ergonomic Under-Desk Footrest',
    slug: 'aero-ergonomic-under-desk-footrest',
    category: 'desk-essentials',
    price: 69.00,
    discount_price: 59.00,
    stock_quantity: 40,
    sku: 'AV-DSK-006',
    is_featured: 0, is_trending: 0, is_bestseller: 0, is_new_arrival: 0,
    description: 'Dual-density memory foam footrest with a washable charcoal cover that promotes healthy posture during long creative sessions.',
    specifications: { Core: 'High-Density Memory Foam', Tilt: 'Dynamic Rocker or Flat', Cover: 'Breathable Charcoal Knit' },
    seo_title: 'Aero Ergonomic Under-Desk Footrest — Workspace Comfort',
    seo_description: 'Improve sitting posture and circulation with the Aero Ergonomic Under-Desk Footrest.'
  },

  // Computer Accessories (6)
  {
    name: 'AV Key75 Low-Profile Mechanical Keyboard',
    slug: 'av-key75-low-profile-mechanical-keyboard',
    category: 'computer-accessories',
    price: 179.00,
    discount_price: 159.00,
    stock_quantity: 38,
    sku: 'AV-CMP-001',
    is_featured: 1, is_trending: 1, is_bestseller: 1, is_new_arrival: 1,
    description: '75% wireless mechanical keyboard with hot-swappable tactile switches, PBT keycaps, tri-mode connectivity, and a CNC aluminum frame.',
    specifications: { Layout: '75% (84 Keys)', Switches: 'Hot-Swappable Low-Profile Tactile', Connectivity: '2.4GHz, Bluetooth 5.1, USB-C', Battery: '4000mAh (Up to 180h)', OS: 'macOS & Windows' },
    seo_title: 'AV Key75 Low-Profile Mechanical Keyboard | Computer Accessories',
    seo_description: 'Type faster and quieter on the wireless AV Key75 CNC aluminum mechanical keyboard.'
  },
  {
    name: 'Apex Pro Thunderbolt 4 12-in-1 Dock',
    slug: 'apex-pro-thunderbolt-4-dock',
    category: 'computer-accessories',
    price: 229.00,
    discount_price: 199.00,
    stock_quantity: 25,
    sku: 'AV-CMP-002',
    is_featured: 1, is_trending: 1, is_bestseller: 0, is_new_arrival: 0,
    description: 'Single-cable desktop expansion featuring 96W host charging, dual 4K 60Hz display support, 2.5GbE Ethernet, and UHS-II SD 4.0 card reader.',
    specifications: { Ports: '3x TB4, 4x USB-A, 2.5GbE, SD 4.0, Audio', PowerDelivery: '96W Host Charging', Bandwidth: '40Gbps', Cooling: 'Finned Aluminum Chassis' },
    seo_title: 'Apex Pro Thunderbolt 4 Dock | Premium Laptop Accessories',
    seo_description: 'Expand your laptop with 12 high-speed ports and 96W charging via one Thunderbolt 4 cable.'
  },
  {
    name: 'Apex Vertical Laptop Dock Stand',
    slug: 'apex-vertical-laptop-dock-stand',
    category: 'computer-accessories',
    price: 64.00,
    discount_price: 54.00,
    stock_quantity: 70,
    sku: 'AV-CMP-003',
    is_featured: 0, is_trending: 0, is_bestseller: 1, is_new_arrival: 0,
    description: 'Save desk space in clamshell mode with a tool-free adjustable aluminum vertical stand lined with scratch-proof silicone.',
    specifications: { Compatibility: 'Laptops 12mm to 28mm thick', Material: 'Anodized Aluminum', Base: 'Weighted Anti-Slip' },
    seo_title: 'Apex Vertical Laptop Dock Stand — Minimalist Clamshell Stand',
    seo_description: 'Reclaim desk space with our adjustable anodized aluminum vertical laptop stand.'
  },
  {
    name: 'AV Glide Precision Wireless Mouse',
    slug: 'av-glide-precision-wireless-mouse',
    category: 'computer-accessories',
    price: 99.00,
    discount_price: 84.00,
    stock_quantity: 58,
    sku: 'AV-CMP-004',
    is_featured: 0, is_trending: 1, is_bestseller: 1, is_new_arrival: 0,
    description: 'Ergonomic creator mouse with a magnetic free-spin scroll wheel, 8000 DPI sensor that tracks on glass, and whisper-quiet switches.',
    specifications: { Sensor: '8000 DPI Optical (Glass-track)', Weight: '82g', Battery: '70 Days USB-C', Pairing: '3-Device Multi-Host' },
    seo_title: 'AV Glide Precision Wireless Mouse | Productivity Gadgets',
    seo_description: 'Track smoothly on any surface with the AV Glide 8000 DPI wireless creator mouse.'
  },
  {
    name: 'AirRise Portable Folding Laptop Stand',
    slug: 'airrise-portable-folding-laptop-stand',
    category: 'computer-accessories',
    price: 45.00,
    discount_price: null,
    stock_quantity: 110,
    sku: 'AV-CMP-005',
    is_featured: 0, is_trending: 0, is_bestseller: 0, is_new_arrival: 0,
    description: 'Folds flat to 4mm and weighs just 210g while elevating 13" to 16" laptops across 6 ergonomic viewing angles.',
    specifications: { Angles: '6 Adjustable Levels', Weight: '210g', FoldedThickness: '4mm', MaxLoad: '10kg' },
    seo_title: 'AirRise Portable Folding Laptop Stand — Best Accessories for Students',
    seo_description: 'Lightweight, pocket-flat ergonomic laptop stand ideal for students and remote workers.'
  },
  {
    name: 'NVMe Enclosure 40Gbps USB4',
    slug: 'nvme-enclosure-40gbps-usb4',
    category: 'computer-accessories',
    price: 89.00,
    discount_price: 79.00,
    stock_quantity: 33,
    sku: 'AV-CMP-006',
    is_featured: 0, is_trending: 0, is_bestseller: 0, is_new_arrival: 1,
    description: 'Turn any M.2 NVMe SSD into a 3,100 MB/s external scratch disk with passive finned thermal dissipation.',
    specifications: { Interface: 'USB4 / Thunderbolt 3 & 4', Speed: 'Up to 3100 MB/s', Support: 'M.2 NVMe 2280/2260/2242' },
    seo_title: '40Gbps USB4 NVMe SSD Enclosure — High-Speed Storage',
    seo_description: 'Edit 4K/8K video directly from an external drive with our 40Gbps USB4 NVMe enclosure.'
  },

  // Mobile Accessories (5)
  {
    name: 'AV MagCharge 3-in-1 Qi2 Charging Station',
    slug: 'av-magcharge-3-in-1-qi2-station',
    category: 'mobile-accessories',
    price: 129.00,
    discount_price: 109.00,
    stock_quantity: 48,
    sku: 'AV-MOB-001',
    is_featured: 1, is_trending: 1, is_bestseller: 1, is_new_arrival: 1,
    description: 'Simultaneously fast-charge your phone at 15W Qi2, your smartwatch, and wireless earbuds on a weighted zinc-alloy stand.',
    specifications: { Standard: 'Qi2 Certified 15W', Outputs: 'Phone 15W + Watch 5W + Buds 5W', Adapter: '30W GaN Included', Material: 'Zinc Alloy & Vegan Leather' },
    seo_title: 'AV MagCharge 3-in-1 Qi2 Charging Station | Mobile Accessories Online',
    seo_description: 'Declutter your nightstand with the 15W Qi2-certified 3-in-1 wireless charging station.'
  },
  {
    name: 'Aramid Carbon MagSafe Case',
    slug: 'aramid-carbon-magsafe-case',
    category: 'mobile-accessories',
    price: 54.00,
    discount_price: 45.00,
    stock_quantity: 130,
    sku: 'AV-MOB-002',
    is_featured: 0, is_trending: 1, is_bestseller: 1, is_new_arrival: 0,
    description: 'Ultra-thin 0.9mm 600D aramid fiber case with an integrated N52 magnetic array and anodized camera bezel.',
    specifications: { Material: '600D Aerospace Aramid Fiber', Thickness: '0.9mm', Magnets: 'N52 MagSafe Array', Weight: '19g' },
    seo_title: 'Aramid Carbon MagSafe Case — Ultra-Thin Phone Protection',
    seo_description: 'Featherweight 600D aramid fiber case with strong MagSafe alignment.'
  },
  {
    name: 'AV 100W GaN Prime Dual USB-C Charger',
    slug: 'av-100w-gan-prime-dual-charger',
    category: 'mobile-accessories',
    price: 69.00,
    discount_price: 59.00,
    stock_quantity: 85,
    sku: 'AV-MOB-003',
    is_featured: 0, is_trending: 0, is_bestseller: 1, is_new_arrival: 0,
    description: 'Pocket-sized 100W GaN charger with 2x USB-C PD 3.0 and 1x USB-A ports, intelligent power allocation, and foldable prongs.',
    specifications: { TotalOutput: '100W Max', Ports: '2x USB-C + 1x USB-A', Technology: 'GaN III + Active Thermal Guard', Prongs: 'Foldable US' },
    seo_title: 'AV 100W GaN Prime Charger — Fast Laptop & Phone Charging',
    seo_description: 'Charge your laptop, tablet, and phone simultaneously from one compact 100W GaN brick.'
  },
  {
    name: 'Magnetic Ring Grip & Kickstand',
    slug: 'magnetic-ring-grip-kickstand',
    category: 'mobile-accessories',
    price: 32.00,
    discount_price: null,
    stock_quantity: 140,
    sku: 'AV-MOB-004',
    is_featured: 0, is_trending: 0, is_bestseller: 0, is_new_arrival: 1,
    description: 'Machined stainless steel 360-degree rotating kickstand and ergonomic finger grip that snaps cleanly onto MagSafe phones.',
    specifications: { Material: 'Stainless Steel', Thickness: '3.2mm', Rotation: '360° Dual-Axis Hinge' },
    seo_title: 'Magnetic Ring Grip & Kickstand — MagSafe Phone Stand',
    seo_description: 'Ultra-slim stainless steel MagSafe kickstand for portrait and landscape viewing.'
  },
  {
    name: 'Kevlar-Reinforced 240W USB-C Cable (1.5m)',
    slug: 'kevlar-240w-usb-c-cable',
    category: 'mobile-accessories',
    price: 24.00,
    discount_price: null,
    stock_quantity: 200,
    sku: 'AV-MOB-005',
    is_featured: 0, is_trending: 0, is_bestseller: 1, is_new_arrival: 0,
    description: 'Tested for 30,000+ bends with aramid-core reinforcement and an E-Marker chip supporting full 240W USB PD 3.1 charging.',
    specifications: { Power: '240W USB-C PD 3.1', Length: '1.5 meters', Durability: '30,000+ Bend Lifespan' },
    seo_title: '240W Kevlar USB-C Charging Cable — AV Mobile Accessories',
    seo_description: 'Future-proof 240W braided USB-C cable built with Kevlar reinforcement.'
  },

  // Travel Essentials (5)
  {
    name: 'AV Tech Dopp Kit & Cable Organizer',
    slug: 'av-tech-dopp-kit-organizer',
    category: 'travel-essentials',
    price: 68.00,
    discount_price: 58.00,
    stock_quantity: 74,
    sku: 'AV-TRV-001',
    is_featured: 1, is_trending: 1, is_bestseller: 1, is_new_arrival: 0,
    description: 'Weatherproof 840D ballistic nylon origami-style tech pouch with accordion pockets for chargers, mice, SSDs, and cables.',
    specifications: { Fabric: '840D Ballistic Nylon (Water-Resistant)', Zippers: 'YKK AquaGuard', Volume: '2.2 Liters', Weight: '240g' },
    seo_title: 'AV Tech Dopp Kit & Cable Organizer | Travel Essentials',
    seo_description: 'Keep chargers, adapters, and SSDs neatly organized in our weatherproof origami tech pouch.'
  },
  {
    name: 'Volt 20,000mAh 100W Laptop Power Bank',
    slug: 'volt-20000mah-100w-power-bank',
    category: 'travel-essentials',
    price: 119.00,
    discount_price: 99.00,
    stock_quantity: 44,
    sku: 'AV-TRV-002',
    is_featured: 1, is_trending: 1, is_bestseller: 0, is_new_arrival: 1,
    description: 'Airline-approved 74Wh capacity with a crisp OLED wattage display and 100W bi-directional USB-C PD for laptops on the move.',
    specifications: { Capacity: '20,000mAh (74Wh TSA Safe)', Output: '100W USB-C + 30W USB-C + 18W USB-A', Display: 'Real-Time OLED Wattage' },
    seo_title: 'Volt 20,000mAh 100W Laptop Power Bank — Airline Approved',
    seo_description: 'Fast-charge a MacBook Pro or Windows ultrabook anywhere with the TSA-approved Volt 100W power bank.'
  },
  {
    name: 'Global GaN 65W Universal Travel Adapter',
    slug: 'global-gan-65w-universal-adapter',
    category: 'travel-essentials',
    price: 59.00,
    discount_price: null,
    stock_quantity: 68,
    sku: 'AV-TRV-003',
    is_featured: 0, is_trending: 0, is_bestseller: 1, is_new_arrival: 0,
    description: 'Works in 150+ countries (US, UK, EU, AU) with built-in 65W GaN USB-C fast charging and dual resettable safety fuses.',
    specifications: { Regions: 'US / UK / EU / AU (150+ Countries)', USBOutput: '65W PD + 2x USB-C + 1x USB-A', Safety: 'Dual 10A Auto-Resetting Fuses' },
    seo_title: 'Global GaN 65W Universal Travel Adapter — AV Travel',
    seo_description: 'One compact 65W GaN adapter for 150+ countries with 3 USB-C ports.'
  },
  {
    name: 'Armor Magnetic Laptop Sleeve (14"/16")',
    slug: 'armor-magnetic-laptop-sleeve',
    category: 'travel-essentials',
    price: 55.00,
    discount_price: 48.00,
    stock_quantity: 56,
    sku: 'AV-TRV-004',
    is_featured: 0, is_trending: 0, is_bestseller: 0, is_new_arrival: 0,
    description: 'Zipperless magnetic closure eliminates laptop scratches while 360-degree corner bumper foam absorbs commuter impacts.',
    specifications: { Fit: '14" & 16" Laptops', Exterior: 'Recycled Spill-Proof Canvas', Interior: 'Plush Microfleece' },
    seo_title: 'Armor Magnetic Laptop Sleeve — Scratch-Free Commute Protection',
    seo_description: 'Zipperless magnetic laptop sleeve with 360-degree corner impact protection.'
  },
  {
    name: 'Slim RFID Aluminum Smart Tracker Wallet',
    slug: 'slim-rfid-aluminum-tracker-wallet',
    category: 'travel-essentials',
    price: 49.00,
    discount_price: null,
    stock_quantity: 90,
    sku: 'AV-TRV-005',
    is_featured: 0, is_trending: 0, is_bestseller: 0, is_new_arrival: 1,
    description: 'Holds up to 10 cards with RFID blocking, quick-eject trigger, and a dedicated slim slot for Apple AirTag or Tile trackers.',
    specifications: { Capacity: '1-10 Cards + Cash Strap', Material: '6061 Aluminum', Protection: 'RFID & NFC Shielded' },
    seo_title: 'Slim RFID Aluminum Wallet with Tracker Slot — AV',
    seo_description: 'Minimalist RFID-blocking aluminum cardholder with integrated tracker pocket.'
  },

  // Smart Lifestyle (5)
  {
    name: 'AV Focus Cube Digital Pomodoro Timer',
    slug: 'av-focus-cube-pomodoro-timer',
    category: 'smart-lifestyle',
    price: 42.00,
    discount_price: 36.00,
    stock_quantity: 82,
    sku: 'AV-SMT-001',
    is_featured: 1, is_trending: 1, is_bestseller: 1, is_new_arrival: 1,
    description: 'Gravity-sensing productivity timer with crisp e-ink style LED digits. Flip to start 25, 15, or 5-minute deep work sprints without touching your phone.',
    specifications: { Presets: '5 / 15 / 25 / 45 min + Custom', Battery: 'USB-C Rechargeable (60 Days)', Alerts: 'Mute / Vibrate / Soft Chime' },
    seo_title: 'AV Focus Cube Digital Pomodoro Timer | Productivity Gadgets',
    seo_description: 'Boost deep work and study sessions without phone distractions using the gravity-sensing AV Focus Cube.'
  },
  {
    name: 'Halo Ambient Smart Desk Lamp',
    slug: 'halo-ambient-smart-desk-lamp',
    category: 'smart-lifestyle',
    price: 109.00,
    discount_price: 89.00,
    stock_quantity: 37,
    sku: 'AV-SMT-002',
    is_featured: 1, is_trending: 1, is_bestseller: 0, is_new_arrival: 0,
    description: 'Architectural ring lamp offering circadian-synced warm-to-daylight illumination and subtle RGBIC bias lighting behind your setup.',
    specifications: { Connectivity: 'Wi-Fi / Matter / Touch Ring', Brightness: '850 Lumens', ColorRange: '2200K - 6500K + RGBIC' },
    seo_title: 'Halo Ambient Smart Desk Lamp — Modern Lifestyle Accessories',
    seo_description: 'Matter-compatible architectural smart lamp with circadian tuning and bias glow.'
  },
  {
    name: 'AV Smart Insulated Mug (Temperature Control)',
    slug: 'av-smart-insulated-mug',
    category: 'smart-lifestyle',
    price: 95.00,
    discount_price: 79.00,
    stock_quantity: 45,
    sku: 'AV-SMT-003',
    is_featured: 0, is_trending: 0, is_bestseller: 1, is_new_arrival: 0,
    description: 'Keeps coffee or matcha at your exact preferred temperature (50°C–65°C) for up to 3 hours off-coaster, or all day on the sleek charging base.',
    specifications: { Capacity: '355ml (12 oz)', TempRange: '50°C - 65°C', Coating: 'Matte Ceramic-Infused Steel' },
    seo_title: 'AV Smart Temperature-Control Mug — Desk Lifestyle',
    seo_description: 'Never drink lukewarm coffee again with the AV Smart Insulated Mug and wireless coaster.'
  },
  {
    name: 'PureAir Compact Desktop HEPA Purifier',
    slug: 'pureair-compact-desktop-purifier',
    category: 'smart-lifestyle',
    price: 115.00,
    discount_price: 98.00,
    stock_quantity: 29,
    sku: 'AV-SMT-004',
    is_featured: 0, is_trending: 0, is_bestseller: 0, is_new_arrival: 1,
    description: 'Whisper-quiet 22dB true H13 HEPA personal air purifier that sits unobtrusively beside your monitor.',
    specifications: { Filter: 'True H13 HEPA + Activated Carbon', NoiseLevel: '22dB Sleep / 38dB Turbo', Power: 'USB-C 15W' },
    seo_title: 'PureAir Compact Desktop HEPA Purifier — Clean Workspace',
    seo_description: 'Breathe cleaner air at your desk with the ultra-quiet 22dB PureAir H13 HEPA purifier.'
  },
  {
    name: 'E-Ink Smart Desk Calendar & Weather Display',
    slug: 'e-ink-smart-desk-calendar-display',
    category: 'smart-lifestyle',
    price: 139.00,
    discount_price: 119.00,
    stock_quantity: 22,
    sku: 'AV-SMT-005',
    is_featured: 0, is_trending: 1, is_bestseller: 0, is_new_arrival: 1,
    description: 'Zero-glare 7.5-inch paper-like E-Ink display that syncs with Google Calendar, weather, and daily focus tasks for 4 months per charge.',
    specifications: { Screen: '7.5" 800x480 Matte E-Ink', Battery: '4 Months per USB-C Charge', Sync: 'Wi-Fi (Google/iCal)' },
    seo_title: 'E-Ink Smart Desk Calendar Display | Productivity Gadgets — AV',
    seo_description: 'Glanceable, eye-friendly E-Ink desk display for schedules, weather, and daily priorities.'
  }
];

const BLOGS = [
  {
    title: '10 Must-Have Tech Accessories for Students in 2027',
    slug: '10-must-have-tech-accessories-for-students-2027',
    category: 'Student Guides',
    author: 'Maya Lin, AV Editorial',
    tags: 'students, productivity, laptop accessories, study setup',
    seo_title: '10 Must-Have Tech Accessories for Students in 2027 | AV Journal',
    seo_description: 'Discover the 10 best tech accessories for students in 2027—from portable laptop stands and GaN chargers to ANC headphones and focus timers.',
    excerpt: 'From library marathons to dorm desk setups, these 10 compact, durable tech accessories help students study smarter, stay powered, and focus anywhere.',
    content: `
      <p>University and college life in 2027 demands gear that transitions effortlessly between lecture halls, coffee shops, and late-night dorm study sessions. Choosing the <strong>best accessories for students</strong> isn't about carrying more weight—it's about carrying smarter, multi-purpose essentials.</p>
      <h2>1. Active Noise-Cancelling Wireless Headphones</h2>
      <p>Whether you're revising in a bustling student union or blocking out hallway noise, a reliable pair of <a href="/product/av-studio-anc-wireless-headphones">AV Studio ANC Wireless Headphones</a> creates an instant quiet zone with up to 45 hours of battery life.</p>
      <h2>2. A Pocket-Flat Folding Laptop Stand</h2>
      <p>Hunching over a 14-inch screen for hours leads to neck strain. The <a href="/product/airrise-portable-folding-laptop-stand">AirRise Portable Folding Laptop Stand</a> folds down to 4mm and slips right into your backpack sleeve.</p>
      <h2>3. Compact 100W GaN Dual Charger</h2>
      <p>Leave bulky laptop power bricks behind. A single <a href="/product/av-100w-gan-prime-dual-charger">AV 100W GaN Prime Dual USB-C Charger</a> powers your laptop, tablet, and phone from one outlet.</p>
      <h2>4. Airline-Safe 100W Power Bank</h2>
      <p>When campus outlets are all taken, the <a href="/product/volt-20000mah-100w-power-bank">Volt 20,000mAh 100W Power Bank</a> keeps your laptop running through back-to-back seminars.</p>
      <h2>5. Gravity-Sensing Pomodoro Focus Timer</h2>
      <p>Using your phone as a timer invites social media distractions. Flip the <a href="/product/av-focus-cube-pomodoro-timer">AV Focus Cube Digital Pomodoro Timer</a> for distraction-free 25-minute study sprints.</p>
      <h3>6–10: Quick Campus Essentials</h3>
      <ul>
        <li><strong>Weatherproof Tech Pouch:</strong> Keep adapters and flash drives tidy in the <a href="/product/av-tech-dopp-kit-organizer">AV Tech Dopp Kit</a>.</li>
        <li><strong>Kevlar-Reinforced 240W USB-C Cable:</strong> Built to survive daily backpack wear.</li>
        <li><strong>Merino Wool Desk Mat:</strong> Warms up cold dorm desks instantly.</li>
        <li><strong>Precision Wireless Mouse:</strong> Smoothly tracks even on glossy library tables.</li>
        <li><strong>Magnetic Laptop Sleeve:</strong> Zipperless protection against scratches.</li>
      </ul>
      <p>Ready to upgrade your semester kit? Explore our curated <a href="/shop">AV Shop</a> for student-ready essentials.</p>
    `
  },
  {
    title: 'Best Laptop Accessories for Productivity',
    slug: 'best-laptop-accessories-for-productivity',
    category: 'Productivity',
    author: 'Daniel Park, Hardware Architect',
    tags: 'laptop accessories, thunderbolt dock, mechanical keyboard, productivity',
    seo_title: 'Best Laptop Accessories for Productivity in 2027 | AV',
    seo_description: 'Turn any laptop into a high-output workstation with the best laptop accessories for productivity: Thunderbolt 4 docks, low-profile keyboards, and ergonomic stands.',
    excerpt: 'Your laptop is a powerhouse—until cramped posture and dongle clutter slow you down. Here are the high-impact accessories that multiply daily output.',
    content: `
      <p>Modern laptops pack desktop-class silicon into razor-thin chassis, yet working directly on a laptop for 8 hours a day compromises ergonomics, port availability, and typing speed. Investing in <strong>premium laptop accessories</strong> bridges that gap.</p>
      <h2>1. Single-Cable Thunderbolt 4 Expansion</h2>
      <p>Plug in power, dual 4K monitors, wired 2.5GbE Ethernet, and SD cards with one cord using the <a href="/product/apex-pro-thunderbolt-4-dock">Apex Pro Thunderbolt 4 12-in-1 Dock</a>.</p>
      <h2>2. Low-Profile Wireless Mechanical Keyboard</h2>
      <p>Tactile feedback reduces typing fatigue and improves accuracy. The <a href="/product/av-key75-low-profile-mechanical-keyboard">AV Key75 Mechanical Keyboard</a> pairs effortlessly across three devices.</p>
      <h2>3. Glass-Tracking Creator Mouse</h2>
      <p>Trackpad gestures are great, but precision timeline scrubbing and spreadsheet work demand a dedicated mouse like the <a href="/product/av-glide-precision-wireless-mouse">AV Glide Precision Wireless Mouse</a>.</p>
      <h2>4. Vertical Clamshell Stand</h2>
      <p>When connected to an external display, dock your laptop upright in the <a href="/product/apex-vertical-laptop-dock-stand">Apex Vertical Laptop Dock Stand</a> to reclaim valuable desk real estate.</p>
      <h3>5. External 40Gbps NVMe Scratch Disk</h3>
      <p>Creative professionals working with 4K footage or large datasets can offload heavy I/O to an <a href="/product/nvme-enclosure-40gbps-usb4">NVMe USB4 Enclosure</a> at up to 3,100 MB/s.</p>
      <p>Browse all <a href="/category/computer-accessories">Computer Accessories</a> to build your fastest workflow.</p>
    `
  },
  {
    title: 'How to Build a Minimalist Desk Setup',
    slug: 'how-to-build-a-minimalist-desk-setup',
    category: 'Workspace Design',
    author: 'Elena Vance, Industrial Designer',
    tags: 'minimalist desk setup, desk accessories, monitor riser, lighting',
    seo_title: 'How to Build a Minimalist Desk Setup: Step-by-Step Guide | AV',
    seo_description: 'Learn how to build a calm, clutter-free minimalist desk setup with ergonomic monitor risers, wool felt desk mats, and glare-free task lighting.',
    excerpt: 'A minimalist desk isn’t about having nothing on your table—it’s about ensuring every object earns its place through form, texture, and function.',
    content: `
      <p>Visual clutter quietly drains cognitive bandwidth. Designing a workspace around intentional <strong>minimalist desk accessories</strong> creates an environment where deep focus feels natural.</p>
      <h2>Step 1: Anchor the Surface with Texture</h2>
      <p>Start with a warm, tactile boundary for your hands and peripherals. Our <a href="/product/merino-wool-felt-desk-mat">Merino Wool Felt Desk Mat</a> dampens keyboard acoustics and visually unifies your setup.</p>
      <h2>Step 2: Elevate Your Display &amp; Hide the Chaos</h2>
      <p>Raising your monitor to eye level prevents neck fatigue. A <a href="/product/horizon-dual-tier-monitor-riser">Horizon Dual-Tier Monitor Riser</a> adds architectural warmth while tucking away notebooks and audio gear underneath.</p>
      <h2>Step 3: Master Zero-Glare Lighting</h2>
      <p>Overhead bulbs cast harsh shadows and screen glare. Mount the <a href="/product/lumina-asymmetric-monitor-light-bar">Lumina Asymmetric Monitor Light Bar</a> to illuminate only your desk plane, or pair it with the <a href="/product/halo-ambient-smart-desk-lamp">Halo Ambient Smart Desk Lamp</a> for evening warmth.</p>
      <h2>Step 4: Tame Every Loose Cable</h2>
      <p>Use a <a href="/product/modular-magnetic-cable-organizer-kit">Modular Magnetic Cable Organizer Kit</a> so charging cords stay within reach without trailing onto the floor.</p>
      <h3>Step 5: Curate a Single Catchall Zone</h3>
      <p>Give keys, SD cards, and earbuds one dedicated home inside a <a href="/product/cnc-aluminum-catchall-valet-tray">CNC Aluminum Catchall Valet Tray</a>.</p>
    `
  },
  {
    title: 'Wireless vs Wired Headphones: Which Is Better?',
    slug: 'wireless-vs-wired-headphones-which-is-better',
    category: 'Audio Guides',
    author: 'Marcus Thorne, Acoustic Engineer',
    tags: 'wireless headphones, wired audio, DAC, ANC',
    seo_title: 'Wireless vs Wired Headphones: Which Is Better in 2027? | AV',
    seo_description: 'Compare wireless ANC headphones vs wired studio headphones on sound quality, latency, battery life, and convenience to choose the right pair.',
    excerpt: 'Bluetooth 5.4 and LDAC have narrowed the gap—but wired DAC setups still hold unique advantages. Here is how to choose based on how you listen.',
    content: `
      <p>The debate between <strong>wireless headphones</strong> and wired studio gear has evolved dramatically. Today, choosing the right setup depends on your listening environment and workflow.</p>
      <h2>Where Wireless ANC Headphones Shine</h2>
      <ul>
        <li><strong>Unmatched Freedom:</strong> Move around your studio, commute, or take calls without tethering to your desk.</li>
        <li><strong>Active Noise Cancellation:</strong> Modern hybrid ANC cancels cabin roar and office chatter effortlessly.</li>
        <li><strong>Dual-Mode Flexibility:</strong> Models like the <a href="/product/av-studio-anc-wireless-headphones">AV Studio ANC Wireless Headphones</a> support both Bluetooth 5.4 and lossless USB-C wired audio.</li>
      </ul>
      <h2>Where Wired Headphones Still Win</h2>
      <ul>
        <li><strong>Zero Latency:</strong> Essential for live audio mixing, instrument tracking, and competitive gaming.</li>
        <li><strong>Infinite Lifespan:</strong> No internal battery degradation over a 10-year ownership horizon.</li>
        <li><strong>Lossless Amplification:</strong> Pairing wired monitors with an <a href="/product/av-reference-usb-c-dac-amp">AV Reference USB-C DAC Amplifier</a> unlocks 32-bit/384kHz detail.</li>
      </ul>
      <h3>The Verdict</h3>
      <p>For travel, commuting, and focused office work, wireless ANC is unbeatable. For critical mastering at a desk, a dedicated USB-C DAC and wired studio chain remain king. Explore both in <a href="/category/audio-accessories">Audio &amp; Accessories</a>.</p>
    `
  },
  {
    title: 'Top Mobile Accessories Everyone Should Own',
    slug: 'top-mobile-accessories-everyone-should-own',
    category: 'Mobile & EDC',
    author: 'Maya Lin, AV Editorial',
    tags: 'mobile accessories, MagSafe, Qi2, GaN charger',
    seo_title: 'Top Mobile Accessories Everyone Should Own | AV Journal',
    seo_description: 'Upgrade your daily carry with the top mobile accessories: Qi2 MagSafe charging stations, aramid fiber cases, 240W cables, and compact GaN bricks.',
    excerpt: 'Your smartphone is your most-used tool. Pair it with durable, Qi2-certified mobile accessories that eliminate battery anxiety and pocket bulk.',
    content: `
      <p>Shopping for <strong>mobile accessories online</strong> often means sifting through fragile cables and slow chargers. Investing in a few well-engineered essentials elevates your everyday carry for years.</p>
      <h2>1. A Qi2 3-in-1 Nightstand Station</h2>
      <p>Replace three tangled cords with the <a href="/product/av-magcharge-3-in-1-qi2-station">AV MagCharge 3-in-1 Qi2 Charging Station</a>, delivering certified 15W magnetic fast charging for your phone alongside watch and earbud pads.</p>
      <h2>2. Featherweight Aramid Fiber Protection</h2>
      <p>Bulky plastic cases ruin industrial design. An <a href="/product/aramid-carbon-magsafe-case">Aramid Carbon MagSafe Case</a> adds scratch resistance and N52 magnetic grip at just 0.9mm thin.</p>
      <h2>3. Magnetic Kickstand &amp; Grip</h2>
      <p>Take hands-free video calls or prop up your screen on flights using the <a href="/product/magnetic-ring-grip-kickstand">Magnetic Ring Grip &amp; Kickstand</a>.</p>
      <h2>4. A Future-Proof 240W USB-C Cable</h2>
      <p>Standard cables fray within months. Our <a href="/product/kevlar-240w-usb-c-cable">Kevlar-Reinforced 240W USB-C Cable</a> handles everything from phones to flagship laptops.</p>
      <p>Shop the full <a href="/category/mobile-accessories">Mobile Accessories</a> collection to refine your daily carry.</p>
    `
  }
];

function seedDatabase({ force = false } = {}) {
  initializeSchema();
  makeHeroAndOgAssets();
  const db = getDb();

  // 1. Seed default Admin & Demo Customer
  const adminExists = db.prepare('SELECT id FROM users WHERE email = ?').get(env.ADMIN_EMAIL);
  if (!adminExists) {
    const adminHash = bcrypt.hashSync(env.ADMIN_PASSWORD, 10);
    db.prepare(`
      INSERT INTO users (full_name, email, contact_number, address, password_hash, role)
      VALUES (?, ?, ?, ?, ?, 'admin')
    `).run(env.ADMIN_NAME, env.ADMIN_EMAIL, '+1-555-0100', 'AV Headquarters, San Francisco, CA', adminHash);
  }

  const demoCustExists = db.prepare('SELECT id FROM users WHERE email = ?').get('alex@example.com');
  let demoUserId;
  if (!demoCustExists) {
    const custHash = bcrypt.hashSync('Customer@123', 10);
    const res = db.prepare(`
      INSERT INTO users (full_name, email, contact_number, address, password_hash, role)
      VALUES (?, ?, ?, ?, ?, 'customer')
    `).run('Alex Mercer', 'alex@example.com', '+1-555-0192', '742 Evergreen Terrace, Austin, TX 78701', custHash);
    demoUserId = res.lastInsertRowid;
  } else {
    demoUserId = demoCustExists.id;
  }

  // 2. Seed Categories
  const categoryMap = {};
  for (const cat of CATEGORIES) {
    let row = db.prepare('SELECT id FROM categories WHERE slug = ?').get(cat.slug);
    if (!row) {
      const imgs = ensureProductAsset(`cat-${cat.slug}`, cat.name, cat.name);
      const res = db.prepare(`
        INSERT INTO categories (name, slug, description, image_url, seo_title, seo_description)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(cat.name, cat.slug, cat.description, imgs[0], cat.seo_title, cat.seo_description);
      categoryMap[cat.slug] = res.lastInsertRowid;
    } else {
      categoryMap[cat.slug] = row.id;
    }
  }

  // 3. Seed Products (32 products)
  const productCount = db.prepare('SELECT COUNT(*) as cnt FROM products').get().cnt;
  if (productCount === 0 || force) {
    const insertProd = db.prepare(`
      INSERT OR IGNORE INTO products (
        name, slug, description, price, discount_price, category_id, stock_quantity, sku,
        specifications, rating, review_count, is_featured, is_trending, is_bestseller, is_new_arrival,
        seo_title, seo_description
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertImg = db.prepare(`
      INSERT INTO product_images (product_id, image_url, alt_text, is_primary, sort_order)
      VALUES (?, ?, ?, ?, ?)
    `);

    for (const p of PRODUCTS) {
      const catId = categoryMap[p.category];
      const catObj = CATEGORIES.find((c) => c.slug === p.category);
      const imgs = ensureProductAsset(p.slug, p.name, catObj ? catObj.name : 'Tech');
      const rating = Number((4.6 + (p.sku.charCodeAt(p.sku.length - 1) % 4) * 0.1).toFixed(1));
      const res = insertProd.run(
        p.name, p.slug, p.description, p.price, p.discount_price, catId,
        p.stock_quantity, p.sku, JSON.stringify(p.specifications), rating, 2,
        p.is_featured, p.is_trending, p.is_bestseller, p.is_new_arrival,
        p.seo_title, p.seo_description
      );
      if (res.lastInsertRowid) {
        insertImg.run(res.lastInsertRowid, imgs[0], `${p.name} — Front View`, 1, 0);
        insertImg.run(res.lastInsertRowid, imgs[1], `${p.name} — Midnight Edition Detail`, 0, 1);
      }
    }
  }

  // 4. Seed Blogs (5 SEO articles)
  const blogCount = db.prepare('SELECT COUNT(*) as cnt FROM blogs').get().cnt;
  if (blogCount === 0 || force) {
    const insertBlog = db.prepare(`
      INSERT OR IGNORE INTO blogs (
        title, slug, excerpt, content, featured_image, featured_image_alt,
        author, category, tags, seo_title, seo_description, is_published
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);
    for (const b of BLOGS) {
      const img = ensureBlogAsset(b.slug, b.title, b.category);
      insertBlog.run(
        b.title, b.slug, b.excerpt, b.content.trim(), img, `${b.title} — AV Aesthetic Ventures`,
        b.author, b.category, b.tags, b.seo_title, b.seo_description
      );
    }
  }

  // 5. Seed Coupons
  const couponCount = db.prepare('SELECT COUNT(*) as cnt FROM coupons').get().cnt;
  if (couponCount === 0) {
    db.prepare(`
      INSERT INTO coupons (code, discount_type, discount_value, min_order_amount, max_uses, is_active)
      VALUES
        ('AV10', 'percentage', 10, 50, 500, 1),
        ('WELCOME15', 'percentage', 15, 100, 200, 1),
        ('DESK20', 'fixed', 20, 120, 150, 1)
    `).run();
  }

  // 6. Seed Sample Reviews
  const reviewCount = db.prepare('SELECT COUNT(*) as cnt FROM reviews').get().cnt;
  if (reviewCount === 0) {
    const prods = db.prepare('SELECT id, name FROM products LIMIT 6').all();
    const insertRev = db.prepare(`
      INSERT INTO reviews (product_id, user_id, reviewer_name, rating, title, comment, is_approved)
      VALUES (?, ?, ?, ?, ?, ?, 1)
    `);
    const sampleReviews = [
      { name: 'Jordan K.', rating: 5, title: 'Cleanest build quality I own', comment: 'The matte finish and solid weight make my desk feel like a design studio.' },
      { name: 'Priya S.', rating: 5, title: 'Worth every penny', comment: 'Arrived fast in minimal recyclable packaging. Performance exceeds expectations.' }
    ];
    for (const pr of prods) {
      for (const r of sampleReviews) {
        insertRev.run(pr.id, demoUserId, r.name, r.rating, r.title, r.comment);
      }
    }
  }

  // 7. Seed Sample Orders for Analytics
  const orderCount = db.prepare('SELECT COUNT(*) as cnt FROM orders').get().cnt;
  if (orderCount === 0) {
    const sampleProds = db.prepare('SELECT id, name, slug, sku, COALESCE(discount_price, price) as unit_price FROM products LIMIT 4').all();
    if (sampleProds.length >= 2) {
      const ordersToSeed = [
        { num: 'AV-2026-1001', status: 'delivered', daysAgo: 12, qty: 1, prod: sampleProds[0] },
        { num: 'AV-2026-1002', status: 'shipped', daysAgo: 5, qty: 2, prod: sampleProds[1] },
        { num: 'AV-2026-1003', status: 'processing', daysAgo: 2, qty: 1, prod: sampleProds[2] },
        { num: 'AV-2026-1004', status: 'delivered', daysAgo: 1, qty: 1, prod: sampleProds[3] }
      ];
      for (const o of ordersToSeed) {
        const sub = Number((o.prod.unit_price * o.qty).toFixed(2));
        const res = db.prepare(`
          INSERT INTO orders (
            order_number, user_id, customer_name, customer_email, customer_phone,
            shipping_address, city, postal_code, country, subtotal, discount_amount,
            shipping_cost, tax_amount, total_amount, payment_method, payment_status,
            order_status, tracking_number, created_at
          ) VALUES (?, ?, 'Alex Mercer', 'alex@example.com', '+1-555-0192',
            '742 Evergreen Terrace', 'Austin', '78701', 'United States',
            ?, 0, 0, 0, ?, 'demo_card', 'demo_paid', ?, ?, datetime('now', ?))
        `).run(o.num, demoUserId, sub, sub, o.status, `TRK-${o.num}`, `-${o.daysAgo} days`);

        db.prepare(`
          INSERT INTO order_items (order_id, product_id, product_name, product_slug, sku, unit_price, quantity, line_total)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(res.lastInsertRowid, o.prod.id, o.prod.name, o.prod.slug, o.prod.sku, o.prod.unit_price, o.qty, sub);
      }
    }
  }

  // 8. Seed Default SEO Metadata
  const seoEntries = [
    {
      page_key: 'home',
      path: '/',
      title: 'AV — Aesthetic Ventures | Upgrade Your Everyday. Premium Tech Accessories',
      description: 'Buy tech accessories online at AV — Aesthetic Ventures. Minimalist desk accessories, wireless headphones, laptop accessories, and smart lifestyle gear.',
      keywords: 'buy tech accessories online, best tech accessories, minimalist desk accessories, wireless headphones, productivity gadgets'
    },
    {
      page_key: 'shop',
      path: '/shop',
      title: 'Shop All Tech & Lifestyle Accessories | AV — Aesthetic Ventures',
      description: 'Browse our complete catalog of premium laptop accessories, mobile accessories online, audio gear, and minimalist desk essentials.',
      keywords: 'computer accessories, mobile accessories online, best tech accessories, productivity gadgets'
    },
    {
      page_key: 'blog',
      path: '/blog',
      title: 'AV Journal | Tech Guides, Desk Setup & Productivity Tips',
      description: 'Read original guides on minimalist desk setups, best accessories for students, wireless vs wired headphones, and productivity gear.',
      keywords: 'best accessories for students, minimalist desk setup, wireless vs wired headphones'
    },
    {
      page_key: 'about',
      path: '/about',
      title: 'About AV — Aesthetic Ventures | Design Philosophy & Craft',
      description: 'Learn about AV — Aesthetic Ventures, our mission to upgrade your everyday with precision-engineered technology and lifestyle accessories.',
      keywords: 'Aesthetic Ventures, AV brand, modern lifestyle accessories'
    },
    {
      page_key: 'contact',
      path: '/contact',
      title: 'Contact Us | AV — Aesthetic Ventures Support',
      description: 'Get in touch with AV — Aesthetic Ventures for order support, product inquiries, or partnership requests.',
      keywords: 'contact AV Aesthetic Ventures, customer support'
    }
  ];
  const insertSeo = db.prepare(`
    INSERT OR IGNORE INTO seo_metadata (page_key, path, title, description, keywords)
    VALUES (?, ?, ?, ?, ?)
  `);
  for (const s of seoEntries) {
    insertSeo.run(s.page_key, s.path, s.title, s.description, s.keywords);
  }
}

if (require.main === module) {
  seedDatabase({ force: false });
  console.log('AV database initialized and seeded successfully.');
}

module.exports = { seedDatabase };

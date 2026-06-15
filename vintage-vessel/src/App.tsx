import React, { useState, useEffect, useRef, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { APIProvider, Map as GoogleMap, AdvancedMarker, Pin, useMap } from "@vis.gl/react-google-maps";

const getSavedApiKey = (): string => {
  try {
    const saved = localStorage.getItem("google_maps_api_key_override");
    if (saved && saved.trim() !== "") return saved.trim();
  } catch (e) {}
  return (
    process.env.GOOGLE_MAPS_PLATFORM_KEY ||
    (import.meta as any).env?.VITE_GOOGLE_MAPS_PLATFORM_KEY ||
    (globalThis as any).GOOGLE_MAPS_PLATFORM_KEY ||
    ""
  );
};

import { 
  Compass, 
  MapPin, 
  CheckCircle2, 
  Clock, 
  ExternalLink, 
  Sparkles, 
  Navigation, 
  Info, 
  AlertCircle,
  AlertTriangle,
  Award,
  ChevronRight,
  RefreshCw,
  Sliders,
  UtensilsCrossed,
  BookOpen,
  Search,
  Camera,
  Leaf,
  Flame,
  Check,
  Volume2,
  VolumeX,
  X,
  HelpCircle,
  Coffee,
  Heart,
  Mic,
  Undo2,
  Sun,
  Moon,
  Sunset,
  GlassWater,
  ArrowLeft,
  ArrowUp,
  Settings,
  Share2,
  FileSpreadsheet,
  UploadCloud,
  LogIn,
  LogOut
} from "lucide-react";
import { HOTELS, Hotel } from "./data";

// Import generated physical signboard images
import mylariImg from "./assets/images/mylari_board_1780649484026.png";
import gtrImg from "./assets/images/gtr_board_1780649501087.png";
import guruImg from "./assets/images/guru_sweets_board_1780649515766.png";
import indraImg from "./assets/images/indra_bhavan_board_1780649538564.png";

const IMAGES: Record<string, string> = {
  mylari: mylariImg,
  gtr: gtrImg,
  guru: guruImg,
  indra: indraImg,
};

const FOOD_IMAGES: Record<string, {url: string, label: string}[]> = {
  veg: [
    { url: "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=400&q=80", label: "Ghee Masala Dosa" },
    { url: "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=400&q=80", label: "Steamed Fluffy Idlis" },
    { url: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=400&q=80", label: "Brass Filter Coffee" }
  ],
  'non-veg': [
    { url: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=400&q=80", label: "Royal Mutton Pulao" },
    { url: "https://images.unsplash.com/photo-1603362126402-3f86e3a3f5bb?auto=format&fit=crop&w=400&q=80", label: "Wood-Fired Roast Kebabs" },
    { url: "https://images.unsplash.com/photo-1610192244261-3f33de3f55e4?auto=format&fit=crop&w=400&q=80", label: "Butter Dosa with Meat" }
  ],
  bakery: [
    { url: "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=400&q=80", label: "Mysore Pak" },
    { url: "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=400&q=80", label: "Fresh Cream Cakes" },
    { url: "https://images.unsplash.com/photo-1589947965466-3d23157582b1?auto=format&fit=crop&w=400&q=80", label: "Traditional Sweets" }
  ]
};

const FoodCollageBanner = ({ activeCategory, isDark }: { activeCategory: 'all' | 'veg' | 'non-veg' | 'bakery'; isDark: boolean }) => {
  const images = FOOD_IMAGES;

  const getLabel = () => {
    if (activeCategory === 'all') return "👑 Royal Centennial Complete Register 🍽️";
    if (activeCategory === 'veg') return "🌲 Active Satvik Culinary Mode 🌿";
    if (activeCategory === 'non-veg') return "🍛 Traditional Heritage Banquet Mode 🥘";
    return "🥐 Mysore Sweet & Bakery Treasury 🍮";
  };

  const getBgClass = () => {
    if (activeCategory === 'all') return "bg-amber-50 border-amber-250 text-amber-950";
    if (activeCategory === 'veg') return "bg-emerald-50 border-emerald-250 text-emerald-800";
    if (activeCategory === 'non-veg') return "bg-[#FDF9F3] border-amber-250 text-[#D44D27]";
    return "bg-purple-50 border-purple-250 text-purple-800";
  };

  return (
    <div className="w-full my-4 select-none animate-fade-in relative z-10 text-center">
      <span className={`text-[9.5px] font-sans font-black uppercase tracking-widest px-3 py-1 rounded-full border shadow-2xs ${getBgClass()}`}>
        {getLabel()}
      </span>
    </div>
  );
};

const MYSORE_PALACE_COORDS = { lat: 12.3051, lng: 76.6552 };

const LeafletMap = ({
  activeHotelsList,
  selectedHotel,
  setSelectedHotel,
  userCoords,
  isUsingDefaultLocation,
  isGpsLoading,
  gpsAccuracy,
  handleMapClick,
  handleRequestGPS,
  isDark,
  playTink
}: {
  activeHotelsList: Hotel[];
  selectedHotel: Hotel | null;
  setSelectedHotel: (hotel: Hotel) => void;
  userCoords: { lat: number; lng: number } | null;
  isUsingDefaultLocation: boolean;
  isGpsLoading: boolean;
  gpsAccuracy: number | null;
  handleMapClick?: (e: any) => void;
  handleRequestGPS: () => void;
  isDark: boolean;
  playTink: () => void;
}) => {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const mapRef = React.useRef<any>(null);
  const markersRef = React.useRef<any[]>([]);
  const userMarkerRef = React.useRef<any>(null);
  const [leafletLoaded, setLeafletLoaded] = useState(false);

  // Consolidate Panning & Zooming logic into one definitive sync effect
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    
    if (selectedHotel) {
      // Zoom in tight for the spotlight dossier
      map.flyTo([selectedHotel.lat, selectedHotel.lng], 16, { duration: 1.25, easeLinearity: 0.25 });
    } else if (userCoords && !isUsingDefaultLocation) {
      // Moderate zoom for user position sync
      map.flyTo([userCoords.lat, userCoords.lng], 14, { duration: 1.5 });
    }
  }, [selectedHotel, userCoords, isUsingDefaultLocation]);

  // Load stylesheet & Leaflet JS from CDN dynamically
  useEffect(() => {
    if ((window as any).L) {
      setLeafletLoaded(true);
      return;
    }

    // Append CDN CSS
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
    link.integrity = "sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=";
    link.crossOrigin = "";
    document.head.appendChild(link);

    // Append CDN JS
    const script = document.createElement("script");
    script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    script.integrity = "sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=";
    script.crossOrigin = "";
    script.onload = () => {
      setLeafletLoaded(true);
    };
    document.body.appendChild(script);
  }, []);

  // Initialize Map Instance
  useEffect(() => {
    if (!leafletLoaded || !containerRef.current) return;
    const L = (window as any).L;
    if (!L) return;

    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const centerLat = selectedHotel ? selectedHotel.lat : MYSORE_PALACE_COORDS.lat;
    const centerLng = selectedHotel ? selectedHotel.lng : MYSORE_PALACE_COORDS.lng;

    const map = L.map(containerRef.current, {
      zoomControl: false,
      attributionControl: false
    }).setView([centerLat, centerLng], 14);

    mapRef.current = map;

    // Use elegant CartoDB tiles that perfectly align with our high-end theme
    const tileUrl = isDark
      ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
      : "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png";

    L.tileLayer(tileUrl, {
      maxZoom: 19
    }).addTo(map);

    L.control.zoom({ position: "topright" }).addTo(map);

    // Click handler for dropping custom heritage pin
    map.on("click", (e: any) => {
      if (handleMapClick) {
        handleMapClick({ latLng: { lat: e.latlng.lat, lng: e.latlng.lng } });
      }
    });

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [leafletLoaded, isDark]);

  // Render & sync Custom Markers (pins)
  useEffect(() => {
    const map = mapRef.current;
    const L = (window as any).L;
    if (!map || !L) return;

    // Clear previous markers
    markersRef.current.forEach(m => m.remove());
    markersRef.current = [];

    if (userMarkerRef.current) {
      userMarkerRef.current.remove();
      userMarkerRef.current = null;
    }

    // Rounded pinpoint div style generator
    const createHotelPinIcon = (isVeg: boolean, isSelected: boolean) => {
      const pinColor = isVeg ? "#059669" : "#D44D27";
      const sizeVal = isSelected ? 30 : 22;
      const borderCSS = isSelected ? "border-stone-900 border-[3px]" : "border-white border-2";
      return L.divIcon({
        className: "custom-leaflet-pin",
        html: `
          <div style="
            width: ${sizeVal}px;
            height: ${sizeVal}px;
            background-color: ${pinColor};
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 3px 6px rgba(0,0,0,0.25);
            transition: all 0.2s ease-in-out;
          " class="${borderCSS}">
            <div style="width: 5px; height: 5px; background-color: #ffffff; border-radius: 50%;"></div>
          </div>
        `,
        iconSize: [sizeVal, sizeVal],
        iconAnchor: [sizeVal / 2, sizeVal / 2]
      });
    };

    // Pulsing User GPS Pin
    const createUserPinIcon = () => {
      return L.divIcon({
        className: "custom-leaflet-gpspin",
        html: `
          <div style="position: relative; width: 24px; height: 24px; display: flex; align-items: center; justify-content: center;">
            <div style="position: absolute; width: 22px; height: 22px; border-radius: 50%; background-color: #2563eb; opacity: 0.35; transform: scale(1); animation: gps-pulse 1.8s infinite ease-out;"></div>
            <div style="position: relative; width: 11px; height: 11px; border-radius: 50%; background-color: #2563eb; border: 2px solid #ffffff; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>
          </div>
          <style>
            @keyframes gps-pulse {
              0% { transform: scale(0.65); opacity: 0.7; }
              70% { transform: scale(1.5); opacity: 0; }
              100% { transform: scale(0.65); opacity: 0; }
            }
          </style>
        `,
        iconSize: [24, 24],
        iconAnchor: [12, 12]
      });
    };

    // User center location pin
    if (!isUsingDefaultLocation && userCoords) {
      userMarkerRef.current = L.marker([userCoords.lat, userCoords.lng], { icon: createUserPinIcon() })
        .addTo(map)
        .bindPopup(`
          <div style="font-family: Inter, sans-serif; font-size: 10.5px; font-weight: 700; text-align: center; color: #1c1917;">
            📍 Your Current Location
          </div>
        `);
    }

    // Always show reference Palace Centroid marker with a distinct style
    const palaceIcon = L.divIcon({
      className: 'palace-marker',
      html: `<div style="width: 14px; height: 14px; background: #D44D27; border: 2px solid white; border-radius: 2px; transform: rotate(45deg); box-shadow: 0 4px 8px rgba(0,0,0,0.3);"></div>`,
      iconSize: [14, 14],
      iconAnchor: [7, 7]
    });
    L.marker([MYSORE_PALACE_COORDS.lat, MYSORE_PALACE_COORDS.lng], { icon: palaceIcon })
      .addTo(map)
      .bindTooltip('<span style="font-weight:900; font-size:10px; text-transform:uppercase;">🏰 Palace Centroid</span>', { permanent: false, direction: 'bottom' });

    // Active hotels / heritage spots markers
    activeHotelsList.forEach((hotel) => {
      const isSelected = selectedHotel && selectedHotel.id === hotel.id;
      const marker = L.marker([hotel.lat, hotel.lng], {
        icon: createHotelPinIcon(hotel.isVeg, isSelected)
      }).addTo(map);

      // Tooltip box layout
      marker.bindTooltip(`
        <div style="font-family: Inter, sans-serif; padding: 4px 6px; min-width: 110px;">
          <div style="font-weight: 800; font-size: 11px; color: #1c1917; margin-bottom: 2px;">
            ${hotel.name}
          </div>
          <div style="font-size: 8.5px; font-weight: 700; text-transform: uppercase; color: ${hotel.isVeg ? '#059669' : '#D44D27'};">
            ${hotel.isVeg ? '🟢 Pure Vegetarian' : '🔴 Military / Non-Veg'}
          </div>
        </div>
      `, {
        direction: "top",
        offset: [0, -8],
        opacity: 0.96
      });

      marker.on("click", () => {
        if (typeof playTink === "function") playTink();
        setSelectedHotel(hotel);
      });

      markersRef.current.push(marker);
    });

  }, [leafletLoaded, activeHotelsList, selectedHotel, userCoords, isUsingDefaultLocation]);

  return (
    <div className="w-full h-full relative bg-stone-100 flex items-center justify-center min-h-[320px]">
      {!leafletLoaded && (
        <div className="flex flex-col items-center justify-center gap-2 relative z-50">
          <RefreshCw className="w-6 h-6 animate-spin text-[#D44D27]" />
          <span className="text-[10px] font-mono font-black text-stone-500 uppercase tracking-widest animate-pulse">
            LOADING MAP ENGINE...
          </span>
        </div>
      )}
      <div 
        ref={containerRef} 
        className="w-full h-full absolute inset-0 z-0" 
      />

      {/* Floating Map Controls */}
      <div className="absolute top-4 right-12 z-[1000] flex flex-col gap-2">
         <button
            onClick={(e) => {
              e.stopPropagation();
              playTink();
              handleRequestGPS();
            }}
            title="Recalibrate GPS Location"
            className="w-10 h-10 bg-white border-2 border-stone-800 rounded-xl flex items-center justify-center shadow-lg hover:bg-stone-50 transition-all cursor-pointer group"
         >
            <Navigation className={`w-5 h-5 ${isGpsLoading ? "text-amber-500 animate-pulse" : "text-[#D44D27]"} group-hover:scale-110 transition-transform`} />
         </button>
         {gpsAccuracy && !isUsingDefaultLocation && (
           <div className="bg-white/90 backdrop-blur-sm border-2 border-stone-800 px-2.5 py-1.5 rounded-xl shadow-md flex flex-col items-center gap-0.5 whitespace-nowrap min-w-[80px]">
             <div className="flex items-center gap-1.5">
               <div className={`w-2 h-2 rounded-full animate-pulse ${gpsAccuracy < 50 ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]" : "bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.6)]"}`} />
               <span className="text-[9px] font-black uppercase tracking-tight text-stone-700">
                 {gpsAccuracy < 50 ? "High Precision" : "Locating..."}
               </span>
             </div>
             <span className="text-[8px] font-mono font-bold text-stone-500">
               ±{Math.round(gpsAccuracy)} meters
             </span>
           </div>
         )}
      </div>
      
      {/* Custom styled Leaflet tooltip overrides inside app */}
      <style>{`
        .leaflet-tooltip {
          background-color: #ffffff !important;
          border: 1.5px solid #1c1917 !important;
          border-radius: 8px !important;
          box-shadow: 0 4px 12px rgba(0,0,0,0.1) !important;
          padding: 0 !important;
        }
        .leaflet-tooltip-top:before {
          border-top-color: #1c1917 !important;
        }
      `}</style>
    </div>
  );
};

const TRANSLATIONS: Record<string, Record<"english" | "kannada" | "hindi", string>> = {
  hubTitle: {
    english: "VINTAGE VESSEL",
    kannada: "ವಿಂಟೇಜ್ ವೆಸಲ್",
    hindi: "विंटेज वेसल"
  },
  hubSubtitle: {
    english: "Heritage Food Finder • Verified Traditional Register",
    kannada: "ಮೈಸೂರಿನ ಸಾಂಪ್ರದಾಯಿಕ ಹೋಟೆಲ್ ಪಟ್ಟಿ ಮತ್ತು ವಿವರಗಳು",
    hindi: "मैसूर पारंपरिक भोजन खोजक और विवरण"
  },
  backToHub: {
    english: "Back To Hub",
    kannada: "ಹಬ್‌ಗೆ ಹಿಂತಿರುಗಿ",
    hindi: "मुख्य पृष्ठ पर जाएं"
  },
  settings: {
    english: "Settings",
    kannada: "ಸಂಯೋಜನೆಗಳು",
    hindi: "सेटिंग्स"
  },
  soundOn: {
    english: "Sound On",
    kannada: "ಧ್ವನಿ ಆನ್",
    hindi: "ध्वनि ऑन"
  },
  soundOff: {
    english: "Sound Off",
    kannada: "ಧ್ವನಿ ಆಫ್",
    hindi: "ध्वनि ऑफ"
  },
  gatewayHeaderBanner: {
    english: "Authentically Verified Heritage Hotels with History",
    kannada: "ಪರಿಶೀಲಿಸಲಾದ ನೈಜ ಪುರಾತನ ಹೋಟೆಲುಗಳ ಇತಿಹಾಸ ಮತ್ತು ವಿವರ",
    hindi: "प्रमाणित रूप से सत्यापित वास्तविक विरासत होटल और भोजन इतिहास"
  },
  gatewayBodyText: {
    english: "Explore a dual-heritage chronicle cataloging Authentically Verified Heritage Hotels with History over 114 years of royal Mysuru food history. Focuses equally on authentic wood-fired non-veg military pulavs and golden crispy butter pure vegetarian dosas.",
    kannada: "೧೧೪ ವರ್ಷಗಳ ಮೈಸೂರು ರಾಜಮನೆತನದ ಆಹಾರ ಇತಿಹಾಸದ ದೃಢೀಕೃತ ಹೋಟೆಲ್ ಪಟ್ಟಿಯನ್ನು ಅನ್ವೇಷಿಸಿ. ಇದು ಸಾಂಪ್ರದಾಯಿಕ ಮರದ ಒಲೆಯ ಮಾಂಸಾಹಾರಿ ಮಿಲಿಟರಿ ಪುಲಾವ್ ಹಾಗೂ ಗರಿಗರಿಯಾದ ಬೆಣ್ಣೆ ದೋಸೆಗಳಿಗೆ ಸಮಾನ ಗಮನ ನೀಡುತ್ತದೆ.",
    hindi: "शाही मैसूर के ११४ वर्षों के भोजन इतिहास के प्रमाणित विरासत होटलों की सूची का अन्वेषण करें। यह पारंपरिक लकड़ी की आंच के मांसाहारी सैन्य पुलाव और खस्ता मक्खन डोसा दोनों पर समान ध्यान केंद्रित करता है।"
  },
  satelliteSyncTitle: {
    english: "SATELLITE SYNC MODE",
    kannada: "ಉಪಗ್ರಹ ಜಿಪಿಎಸ್ ಮೋಡ್",
    hindi: "सैटेलाइट जीपीआरएस मोड"
  },
  satelliteSyncDesc: {
    english: "We calibrate landmark distance based on Mysuru Maharaja Palace centroid, or sync with your real browser geo coordinates.",
    kannada: "ನಾವು ಮೈಸೂರು ಮಹಾರಾಜ ಅರಮನೆಯನ್ನು ಕೇಂದ್ರವಾಗಿಟ್ಟುಕೊಂಡು ದೂರವನ್ನು ಲೆಕ್ಕ ಹಾಕುತ್ತೇವೆ, ಅಥವಾ ನಿಮ್ಮ ಜಿಪಿಎಸ್ ಸ್ಥಾನದೊಂದಿಗೆ ಹೊಂದಿಸುತ್ತೇವೆ.",
    hindi: "हम मैसूर पैलेस को केंद्र मानकर दूरी की गणना करते हैं, या आपके वास्तविक जीपीएस स्थान से कनेक्ट करते हैं।"
  },
  loadRegisterBtn: {
    english: "EXPLORE SPOTS",
    kannada: "ಸ್ಥಳಗಳನ್ನು ಅನ್ವೇಷಿಸಿ",
    hindi: "स्थानों का अन्वेषण करें"
  },
  navigatorTab: {
    english: "Navigator Map",
    kannada: "ನ್ಯಾವಿಗೇಟರ್ ನಕ್ಷೆ",
    hindi: "नेविगेटर नक्शा"
  },
  ledgerTab: {
    english: "Vintage Ledger",
    kannada: "ವಿಂಟೇಜ್ ಲೆಡ್ಜರ್",
    hindi: "विंटेज बहीखाता"
  },
  quizTab: {
    english: "Grandpa Quiz",
    kannada: "ತಾತನ ರಸಪ್ರಶ್ನೆ",
    hindi: "दादाजी की प्रश्नोत्तरी"
  },
  radarTitle: {
    english: "SATELLITE AZIMUTH COMPASS",
    kannada: "ಉಪಗ್ರಹ ದಿಕ್ಸೂಚಿ ರಾಡಾರ್",
    hindi: "सैटेलाइट दिशा सूचक रडार"
  },
  syncGps: {
    english: "Sync Your Location",
    kannada: "ಜಿಪಿಎಸ್ ಸಿಂಕ್ ಮಾಡಿ",
    hindi: "जीपीएस सिंक करें"
  },
  unsyncGps: {
    english: "Unsync Location",
    kannada: "ಸ್ಥಾನ ಅನ್‌ಸಿಂಕ್ ಮಾಡಿ",
    hindi: "स्थान अनसिंक करें"
  },
  palaceBaseSynced: {
    english: "Palace Base: Synced",
    kannada: "ಮೈಸೂ ಮಹಾರಾಜ ಅರಮನೆ: ಸಂಯೋಜಿಸಲಾಗಿದೆ",
    hindi: "मैसूर पैलेस: सिंक हुआ"
  },
  radiusLimit: {
    english: "Radius Limit: Devaraja Cross",
    kannada: "ವ್ಯಾಪ್ತಿ ಮಿತಿ: ದೇವರಾಜ ವೃತ್ತ",
    hindi: "दायरा सीमा: देवराजा चौक"
  },
  registeredCount: {
    english: "REGISTERED LEGENDARY ESTABLISHMENTS MATCHING CRITERIA",
    kannada: "ನೋಂದಾಯಿತ ಪ್ರಸಿದ್ಧ ಹೋಟೆಲುಗಳು",
    hindi: "पंजीकृत प्रसिद्ध भोजनालय"
  },
  activeSpotlight: {
    english: "ACTIVE CULINARY SPOTLIGHT",
    kannada: "ಸಕ್ರಿಯ ಪಾಕಶಾಸ್ತ್ರ ಪ್ರಚಾರ ತಾಣ",
    hindi: "सक्रिय पाककला स्पेसलाइट"
  },
  est: {
    english: "Est.",
    kannada: "ಸ್ಥಾಪನೆ.",
    hindi: "स्थापना."
  },
  signatureDish: {
    english: "Signature Plate",
    kannada: "ವಿಶೇಷ ಖಾದ್ಯ",
    hindi: "अनुशंसित व्यंजन"
  },
  landmark: {
    english: "Landmark Accents",
    kannada: "ದಾರಿ ಸಂಕೇತ",
    hindi: "सीमाचिह्न मार्गदर्शक"
  },
  specialties: {
    english: "Vast Specialties Menu",
    kannada: "ವಿಶೇಷ ಮೆನು ತಿನಿಸುಗಳು",
    hindi: "विशेष मेनू व्यंजन"
  },
  verifiedAddress: {
    english: "VERIFIED PHYSICAL ADDRESS",
    kannada: "ಪರಿಶೀಲಿಸಿದ ಭೌತಿಕ ವಿಳಾಸ",
    hindi: "सत्यापित भौतिक पता"
  },
  exploreGoogle: {
    english: "CORS restrictions block live Google Photos inside frames. Click below to view crowdsourced original photographs, menus, and reviews directly on Google:",
    kannada: "ಭದ್ರತಾ ಕಾರಣಗಳಿಂದ ಗೂಗಲ್ ಫೋಟೋಗಳನ್ನು ಒಳಗೆ ಪ್ರದರ್ಶಿಸಲು ಸಾಧ್ಯವಿಲ್ಲ. ಮೂಲ ಫೋಟೋಗಳು, ಮೆನು ಮತ್ತು ವಿಮರ್ಶೆಗಳನ್ನು ನೇರವಾಗಿ ಗೂಗಲ್ ನಲ್ಲಿ ವೀಕ್ಷಿಸಿ:",
    hindi: "सुरक्षा कारणों से गूगल फ़ोटो को अंदर प्रदर्शित नहीं किया जा सकता। मूल फ़ोटो, मेनू और समीक्षाएं सीधे गूगल पर देखने के लिए नीचे क्लिक करें:"
  },
  originalPhotosBtn: {
    english: "📷 Original Photos",
    kannada: "📷 ಮೂಲ ಚಿತ್ರಗಳು",
    hindi: "📷 मूल चित्र"
  },
  crowdReviewsBtn: {
    english: "📝 Crowd Reviews",
    kannada: "📝 ಜನರ ವಿಮರ್ಶೆಗಳು",
    hindi: "📝 लोगों की समीक्षाएं"
  },
  naverBtn: {
    english: "Navigate with Google Maps",
    kannada: "ಗೂಗಲ್ ಮ್ಯಾಪ್ಸ್ ಮೂಲಕ ದಾರಿ",
    hindi: "गूगल मैप्स से रास्ता खोजें"
  },
  quizTitle: {
    english: "GRANDPA'S HEIRLOOM SELECTION MATRIX",
    kannada: "ಅಜ್ಜನ ಆಲದ ಪಾರಂಪರಿಕ ಆಹಾರ ಶಿಫಾರಸು",
    hindi: "दादाजी की विरासत भोजन सिफारिश"
  },
  quizSubtitle: {
    english: "Filter with ancestral biases — Answer three humble questions to align with your absolute culinary match.",
    kannada: "ತಾತನ ಜಡ್ಜ್‌ಮೆಂಟ್ — ನಿಮ್ಮ ಪರಿಪೂರ್ಣ ಆಹಾರ ತಾಣ ಹುಡುಕಲು ಮೂರು ಸರಳ ಪ್ರಶ್ನೆಗಳಿಗೆ ಉತ್ತರಿಸಿ.",
    hindi: "दादाजी के अनुभव से मेल — अपना आदर्श भोजनालय खोजने के लिए तीन सरल प्रश्नों के उत्तर दें।"
  },
  quizQ1: {
    english: "What specific texture or flavor signature governs your current appetite?",
    kannada: "ನಿಮ್ಮ ಹಸಿವಿಗೆ ಯಾವ ರೀತಿಯ ವಿಶಿಷ್ಟ ರುಚಿ ಅಥವಾ ವಿನ್ಯಾಸ ಬೇಕು?",
    hindi: "आपकी वर्तमान भूख को किस प्रकार के विशिष्ट स्वाद की आवश्यकता है?"
  },
  quizQ2: {
    english: "Which historic setting aligns with your physical comfort requirements?",
    kannada: "ಯಾವ ರೀತಿಯ ಐತಿಹಾಸಿಕ ವಾತಾವರಣವು ನಿಮಗೆ ಇಷ್ಟವಾಗುತ್ತದೆ?",
    hindi: "किस प्रकार का ऐतिहासिक वातावरण आपको सबसे अधिक पसंद है?"
  },
  quizA1Spicy: {
    english: "Spicy & Robust (Hanumanthu Woodfire / RRR)",
    kannada: "ಖಾರ ಮತ್ತು ಮಸಾಲೆ ಭರಿತ (ಹನುಮಂತು ಮರದ ಒಲೆ / ಆರ್.آರ್.ಆರ್)",
    hindi: "तीखा और मसालेदार (हनुमंतू चूल्हा / आरआरआर)"
  },
  quizA1Buttery: {
    english: "Rich buttery/crispy (Mylari / GTR)",
    kannada: "ತುಪ್ಪ ಅಥವಾ ಬೆಣ್ಣೆಯ ಗರಿಗರಿ ದೋಸೆ (ಮೈಲಾರಿ / ಜಿ.ಟಿ.ಆರ್)",
    hindi: "मक्खनदार और कुरकुरा (मायला री / जीटीआर)"
  },
  quizA1Sweet: {
    english: "Heritage Sweets (Guru Sweets Mysore Pak)",
    kannada: "ಸಾಂಪ್ರದಾಯಿಕ ಸಿಹಿ ತಿನಿಸುಗಳು (ಗುರು ಸ್ವೀಟ್ಸ್ ಮೈಸೂರು ಪಾಕ್)",
    hindi: "पारंपरिक मिठाइयां (गुरु स्वीट्स मैसूर पाक)"
  },
  quizA2Street: {
    english: "Lively local heritage crowd (Tiffins)",
    kannada: "ಸ್ಥಳೀಯ ಗಿಜಿಗಿಜಿ ಸಡಗರದ ತಾಣ (ಟಿಫಿನ್ ಸೆಂಟರ್ ಗಳು)",
    hindi: "जीवंत स्थानीय भीड़भाड़ वाला स्थान (टिफिन सेंटर)"
  },
  quizA2Thali: {
    english: "Traditional seating thali banquet (Dasaprakash / Anima)",
    kannada: "ನೆಲದ ಮೇಲೆ ಕೂತು ಉಣ್ಣುವ ಸಾಂಪ್ರದಾಯಿಕ ಊಟ (ದಸಪ್ರಕಾಶ್ / ಅನಿಮ)",
    hindi: "बैठकर खाने योग्य पारंपरिक मैसूर थाली (दशप्रकाश / अनिम)"
  },
  quizReset: {
    english: "Consult Grandpa's Ledger Again",
    kannada: "ಅಜ್ಜನ ಪುಸ್ತಕವನ್ನು ಮತ್ತೊಮ್ಮೆ ಪರಿಶೀಲಿಸಿ",
    hindi: "दादाजी की बहीखाता की दोबारा जाँच करें"
  },
  quizVerdictTitle: {
    english: "GRANDPA'S AUTHENTIC VERDICT",
    kannada: "ಅಜ್ಜನ ಅಧಿಕೃತ ಒಲವು ಮತ್ತು ತೀರ್ಪು",
    hindi: "दादाजी का प्रामाणिक निर्णय"
  },
  settingsHeaderSub: {
    english: "HERITAGE ATLAS PANEL",
    kannada: "ಪಾರಂಪರಿಕ ನಕ್ಷೆ ಫಲಕ",
    hindi: "विरासत एटलस पैनल"
  },
  settingsTitle: {
    english: "Chamber Configuration",
    kannada: "ವಿನ್ಯಾಸದ ಸಂಯೋಜನೆಗಳು",
    hindi: "अध्याय विन्यास"
  },
  settingsDesc: {
    english: "Personalize your authentic culinary database interface parameters, sensory feedback, and real-time simulation clock controls.",
    kannada: "ನಿಮ್ಮ ದೃಢೀಕೃತ ಪಾಕಶಾಸ್ತ್ರ ಡೇಟಾಬೇಸ್ ಇಂಟರ್ಫೇಸ್ ನಿಯತಾಂಕಗಳು, ಸಂವೇದನಾ ಪ್ರತಿಕ್ರಿಯೆ ಮತ್ತು ಗಡಿಯಾರ ನಿಯಂತ್ರಣಗಳನ್ನು ವೈಯಕ್ತೀಕರಿಸಿ.",
    hindi: "अपने प्रामाणिक पाक डेटाबेस इंटरफ़ेस विनिर्देशों, संवेदी प्रतिक्रिया और सिमुलेशन घड़ी नियंत्रणों को अनुकूलित करें।"
  },
  dietLabel: {
    english: "Dietary Standard Filter",
    kannada: "ಆಹಾರ ಪದ್ಧತಿ ಫಿಲ್ಟರ್",
    hindi: "आहार मानक फ़िल्टर"
  },
  themeLabel: {
    english: "Interface Theme Mode",
    kannada: "ಥೀಮ್ ಆಯ್ಕೆ (Theme)",
    hindi: "थीम मोड (Theme)"
  },
  themeDark: {
    english: "🌙 Charcoal Dark",
    kannada: "🌙 ಕಲ್ಲಿದ್ದಲು ಕತ್ತಲೆ",
    hindi: "🌙 गहरा कोयला"
  },
  themeLight: {
    english: "☀️ Royalty Cream",
    kannada: "☀️ ರಾಜಮನೆತನದ ಕೆನೆ",
    hindi: "☀️ शाही पीला/क्रीम"
  },
  languageLabel: {
    english: "Atlas Portal Language",
    kannada: "ಭಾಷಾ ಆಯ್ಕೆ (Language)",
    hindi: "एटलस पोर्टल भाषा (Language)"
  },
  clockLabel: {
    english: "Atmospheric Simulated Clock",
    kannada: "ಸಮಯ ಸಿಮ್ಯುಲೇಟರ್ ಗಡಿಯಾರ",
    hindi: "समय सिम्युलेटर घड़ी"
  },
  gpsLabel: {
    english: "Sync Your Location",
    kannada: "ಜಿಪಿಎಸ್ ಸ್ಥಾನ ಲಾಗ್",
    hindi: "जीपीएस स्थान अंशांकन"
  },
  confirmButton: {
    english: "Confirm Configuration",
    kannada: "ಸಂಯೋಜನೆಯನ್ನು ದೃಢೀಕರಿಸಿ",
    hindi: "विन्यास की पुष्टि करें"
  }
};

import { useAuth } from "./context/AuthContext";
import { LoginModal } from "./components/LoginModal";
import { ProfileModal } from "./components/ProfileModal";
import { updateUserFavorites } from "./lib/firebase";

export default function App() {
  const { user, logout } = useAuth();
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  // Theme & Language state
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [language, setLanguage] = useState<"english" | "kannada" | "hindi">("english");

  // Translation Helper
  const t = (key: string, defaultText?: string, overrideLang?: string): string => {
    const activeLang = overrideLang || language;
    if (key in TRANSLATIONS) {
      return TRANSLATIONS[key][activeLang] || TRANSLATIONS[key]["english"];
    }
    return defaultText !== undefined ? defaultText : key;
  };

  const isDark = theme === "dark";

  // Navigation & Layout State
  const [screen, setScreen] = useState<"gateway" | "loading" | "dashboard">("gateway");
  const [activeTab, setActiveTab] = useState<"compass_radar" | "ledger_index" | "matcher_quiz">("compass_radar");
  
  // Dietary Filter
  const [activeCategory, setActiveCategory] = useState<'all' | 'veg' | 'non-veg' | 'bakery'>('all');
  const pureVegOnly = activeCategory === 'veg';
  const setPureVegOnly = (v: boolean) => setActiveCategory(v ? 'veg' : 'non-veg');
  const [favorites, setFavorites] = useState<string[]>([]);
  const [showFavoritesOnly, setShowFavoritesOnly] = useState<boolean>(false);
  const [isVoiceListening, setIsVoiceListening] = useState<boolean>(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);

  // Sync favorites from user profile when logged in
  useEffect(() => {
    if (user?.favorites) {
      setFavorites(user.favorites);
    } else {
      // Logic for guest users (local storage fallback)
      try {
        const saved = localStorage.getItem("vintage_vessel_favorites");
        if (saved) setFavorites(JSON.parse(saved));
      } catch (e) {}
    }
  }, [user]);

  const toggleFavorite = async (hotelId: string) => {
    if (typeof playTink === "function") playTink();
    
    const isRemoving = favorites.includes(hotelId);
    const updated = isRemoving
      ? favorites.filter(id => id !== hotelId)
      : [...favorites, hotelId];

    setFavorites(updated);
    
    // Save locally for persistence
    localStorage.setItem("vintage_vessel_favorites", JSON.stringify(updated));

    // Save to database if user is logged in
    if (user) {
      try {
        await updateUserFavorites(user.phone, updated);
      } catch (err) {
        console.error("Failed to sync favorites with cloud:", err);
      }
    }
    
    if (updated.length === 0 && showFavoritesOnly) {
      setShowFavoritesOnly(false);
    }
  };

  const handleVoiceSearch = () => {
    if (typeof playTink === "function") playTink();
    
    if (recognitionRef.current) {
        recognitionRef.current.stop();
        recognitionRef.current = null;
        setIsVoiceListening(false);
        return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Voice Search: Your browser does not support the Web Speech API. Please use Chrome, Safari, or Edge for this feature.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;
    recognition.continuous = false; // Capture a single phrase/query
    recognition.lang = language === "kannada" ? "kn-IN" : language === "hindi" ? "hi-IN" : "en-IN";
    recognition.interimResults = true;

    recognition.onstart = () => {
      setIsVoiceListening(true);
      setVoiceError(null);
      console.log("Speech recognition active - listening for query...");
    };

    recognition.onend = () => {
      console.log("Speech recognition session ended.");
      setIsVoiceListening(false);
      recognitionRef.current = null;
    };

    recognition.onerror = (event: any) => {
      console.error("Speech Recognition technical failure:", event.error);
      setVoiceError(event.error === 'no-speech' ? 'No speech detected' : 'Recognition failed');
      setTimeout(() => setVoiceError(null), 3000);
      setIsVoiceListening(false);
      recognitionRef.current = null;
    };

    recognition.onresult = (event: any) => {
      let finalTranscript = "";
      let interimTranscript = "";

      // Process all results in the event stream
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const transcriptChunk = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcriptChunk;
        } else {
          interimTranscript += transcriptChunk;
        }
      }

      const activeResult = finalTranscript || interimTranscript;
      
      if (activeResult) {
        // Clean up punctuation and whitespace to ensure spoken queries match data records (e.g. "Biryani." -> "Biryani")
        const processedQuery = activeResult.trim().replace(/[.?!,]/g, "");
        setSearchQuery(processedQuery);
      }

      if (finalTranscript) {
        console.log("Speech committed and finalized:", finalTranscript.trim());
        if (!recognition.continuous) {
          recognition.stop();
        }
      }
    };

    recognition.start();
  };

  const [vegNotification, setVegNotification] = useState<string | null>(null);

  // Sound Preferences
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);

  // GPS & Coordinate Tracking
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(MYSORE_PALACE_COORDS);
  const [isUsingDefaultLocation, setIsUsingDefaultLocation] = useState(true);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [isGpsLoading, setIsGpsLoading] = useState(false);
  
  // Selected/Active spotlight spot
  const [selectedHotel, setSelectedHotel] = useState<Hotel | null>(() => {
    try {
      const saved = localStorage.getItem("vintage_vessel_custom_hotels");
      const customs = saved ? JSON.parse(saved) : [];
      const merged = [...HOTELS, ...customs];
      return merged[0] || null;
    } catch (e) {
      return null;
    }
  });
  const [pastedJson, setPastedJson] = useState("");
  const [uploadStatus, setUploadStatus] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [isBulkAreaOpen, setIsBulkAreaOpen] = useState(false);
  const [aiVerdict, setAiVerdict] = useState<string>("");
  const [verdictSource, setVerdictSource] = useState<"live" | "archive">("live");
  const [verdictLoading, setVerdictLoading] = useState(false);
  
  // Filter and Category settings
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<"all" | "dosa" | "meals" | "sweets" | "biryani" | "coffee" | "bakery">("all");
  
  // Simulated clock values & time periods
  const [simulatedTime, setSimulatedTime] = useState<string>("8:30 AM");
  const [isSimulatingTime, setIsSimulatingTime] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Google Maps API Key State (supports live user changes & overrides helper)
  const [apiKey, setApiKey] = useState<string>(getSavedApiKey);
  const [draftApiKey, setDraftApiKey] = useState<string>(apiKey);
  const hasValidKey = Boolean(apiKey) && apiKey.trim() !== "" && apiKey.length > 8 && apiKey !== "YOUR_API_KEY" && apiKey !== "GOOGLE_MAPS_PLATFORM_KEY";

  // Map display settings: OpenStreetMap vs Vintage Radar
  const [mapMode, setMapMode] = useState<"osm" | "radar">(() => {
    try {
      const saved = localStorage.getItem("mysore_map_mode");
      if (saved === "osm" || saved === "radar") return saved;
    } catch (e) {}
    return "osm";
  });

  const handleToggleMapMode = (mode: "osm" | "radar") => {
    try {
      localStorage.setItem("mysore_map_mode", mode);
    } catch (e) {}
    setMapMode(mode);
    if (typeof playTink === "function") playTink();
  };

  // Custom manual heritage spots state
  const [customHotels, setCustomHotels] = useState<Hotel[]>(() => {
    try {
      const saved = localStorage.getItem("vintage_vessel_custom_hotels");
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  const handleClearCustomHotels = () => {
    if (typeof playTink === "function") playTink();
    setCustomHotels([]);
    localStorage.removeItem("vintage_vessel_custom_hotels");
    setSelectedHotel(null);
    setUploadStatus({ type: "success", message: "Successfully cleared your manual heritage list." });
    setTimeout(() => setUploadStatus(null), 3000);
  };

  const handleLogout = () => {
    if (typeof playTink === "function") playTink();
    logout();
    
    // Clear user-specific storage keys
    try {
      localStorage.removeItem("vintage_vessel_favorites");
      localStorage.removeItem("vintage_vessel_custom_hotels");
    } catch (e) {}
    
    // Reset React States
    setFavorites([]);
    setCustomHotels([]);
    setShowFavoritesOnly(false);
    setSearchQuery("");
    setSelectedCategory("all");
    
    // Reset selectedSpot to first element of HOTELS
    if (HOTELS.length > 0) {
      setSelectedHotel(HOTELS[0]);
    } else {
      setSelectedHotel(null);
    }
  };

  const handleImportJSONAction = (rawString: string) => {
    try {
      if (!rawString.trim()) {
        setUploadStatus({ type: "error", message: "Input is empty." });
        return;
      }
      const parsed = JSON.parse(rawString);
      const items = Array.isArray(parsed) ? parsed : [parsed];
      
      const validatedList: Hotel[] = items.map((item, index) => {
        if (!item.name) {
          throw new Error(`Item #${index + 1} is missing a "name" parameter.`);
        }
        return {
          id: item.id || `custom_${Date.now()}_${index}_${Math.floor(Math.random() * 1000)}`,
          name: String(item.name).trim(),
          lat: Number(item.lat || item.latitude || 12.3051),
          lng: Number(item.lng || item.longitude || item.long || 76.6552),
          yearEstablished: Number(item.yearEstablishment || item.yearEstablished || item.year || 2026),
          specialties: Array.isArray(item.specialties) 
            ? item.specialties.map((s: any) => String(s).trim()) 
            : typeof item.specialties === "string" 
              ? item.specialties.split(",").map((s: string) => s.trim())
              : ["Legendary Mysore Recipe"],
          imageKey: item.imageKey || "default_custom",
          fallbackImageUrl: item.fallbackImageUrl || (item.isVeg === false
            ? "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&auto=format&fit=crop"
            : "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?w=600&auto=format&fit=crop"),
          address: String(item.address || "Mysore, Karnataka"),
          landmark: String(item.landmark || "Mysore City"),
          signatureDish: String(item.signatureDish || item.dish || "Signature Dish"),
          isVeg: item.isVeg !== undefined ? Boolean(item.isVeg) : true,
          googleMapsLink: item.googleMapsLink || "",
          category: item.category || (item.isVeg ? 'veg' : 'non-veg')
        };
      });

      const updated = [...customHotels, ...validatedList];
      setCustomHotels(updated);
      localStorage.setItem("vintage_vessel_custom_hotels", JSON.stringify(updated));
      
      if (validatedList.length > 0) {
        setSelectedHotel(validatedList[0]);
      }
      
      setUploadStatus({ 
        type: "success", 
        message: `Validated and uploaded ${validatedList.length} custom food spot(s) successfully!` 
      });
      setPastedJson("");
      setTimeout(() => setUploadStatus(null), 4500);
    } catch (err: any) {
      setUploadStatus({ type: "error", message: `Parse error: ${err.message || "Ensure correct JSON brackets format."}` });
    }
  };

  const mergedHotels = [...HOTELS, ...customHotels];

  // Get 5 to 6 suggested food items from uploaded (custom) hotels, falling back to default/loaded hotels if no custom ones are uploaded
  const suggestedRecipes = useMemo(() => {
    const list = new Set<string>();
    
    // Determine which hotels to extract from. Prefer customHotels (the hotels uploaded)
    // but fall back to the default list (mergedHotels) to ensure excellent UX from the start.
    const sourceHotels = customHotels.length > 0 ? customHotels : mergedHotels;
    
    sourceHotels.forEach(hotel => {
      if (hotel.specialties && Array.isArray(hotel.specialties)) {
        hotel.specialties.forEach(spec => {
          if (spec && typeof spec === "string") {
            const clean = spec.trim();
            // Filter out long descriptions or generic categories
            if (clean && clean.length > 0 && clean.length < 25) {
              list.add(clean);
            }
          }
        });
      }
      if (hotel.signatureDish && typeof hotel.signatureDish === "string") {
        const parts = hotel.signatureDish.split(",");
        parts.forEach(p => {
          const clean = p.trim();
          if (clean && clean.length > 0 && clean.length < 25 && clean.toLowerCase() !== "signature dish") {
            list.add(clean);
          }
        });
      }
    });

    const uniqueList = Array.from(list);
    
    // Filter out some overly generic multi-word terms if we have specific tasty options
    const genericFilters = ["multi cuisine", "buffet", "veg meals", "north indian", "south indian food", "legendary mysore recipe", "meals", "heritage dining", "palace dining"];
    const specificList = uniqueList.filter(item => !genericFilters.includes(item.toLowerCase()));
    
    const baseList = specificList.length >= 2 ? specificList : uniqueList;
    
    // Let's cap at 5 or 6 items
    return baseList.slice(0, 6);
  }, [customHotels, mergedHotels]);

  // Sharing states
  const [copiedTextNotification, setCopiedTextNotification] = useState<string | null>(null);

  // Long press / Custom Pin creation states
  const [newPinCoords, setNewPinCoords] = useState<{ lat: number; lng: number; px: number; py: number } | null>(null);
  const [isNewPinModalOpen, setIsNewPinModalOpen] = useState(false);
  const [newPinData, setNewPinData] = useState({
    name: "",
    yearEstablished: 2026,
    specialties: "",
    address: "",
    landmark: "",
    signatureDish: "",
    isVeg: true
  });

  const [longPressTimer, setLongPressTimer] = useState<number | null>(null);
  const [pressStartPos, setPressStartPos] = useState<{ x: number; y: number } | null>(null);

  const startPress = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    
    // Check if clicked directly on an existing marker or close to one
    const target = e.target as SVGElement;
    if (target.tagName === 'circle' && target.getAttribute('cx')) {
      // User tapped or clicked an existing circle, let's skip initiating long press
      return;
    }

    const startX = e.clientX;
    const startY = e.clientY;
    setPressStartPos({ x: startX, y: startY });

    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;
    const w = rect.width;
    const h = rect.height;
    
    const timer = window.setTimeout(() => {
      // Trigger long press action
      handleLongPressSVG(clickX, clickY, w, h);
    }, 700);
    
    setLongPressTimer(timer);
  };

  const endPress = () => {
    if (longPressTimer) {
      clearTimeout(longPressTimer);
      setLongPressTimer(null);
    }
    setPressStartPos(null);
  };

  const movePress = (e: React.PointerEvent<SVGSVGElement>) => {
    if (pressStartPos) {
      const dx = Math.abs(e.clientX - pressStartPos.x);
      const dy = Math.abs(e.clientY - pressStartPos.y);
      if (dx > 8 || dy > 8) {
        if (longPressTimer) {
          clearTimeout(longPressTimer);
          setLongPressTimer(null);
        }
      }
    }
  };

  const handleLongPressSVG = (clickX: number, clickY: number, rectWidth: number, rectHeight: number) => {
    const px = (clickX / rectWidth) * 230;
    const py = (clickY / rectHeight) * 210;
    
    // Safe fallback value for maxLinearOffset
    const safeMaxLinearOffset = maxLinearOffset || 0.006;
    
    const rawDx = ((px - 115) / 82) * safeMaxLinearOffset;
    const rawDy = ((105 - py) / 82) * safeMaxLinearOffset;

    const lat = rawDy + centerPosition.lat;
    const lng = (rawDx / Math.cos((centerPosition.lat * Math.PI) / 180)) + centerPosition.lng;

    setNewPinCoords({ lat, lng, px, py });
    setIsNewPinModalOpen(true);
    playTink();
  };

  const handleMapClick = (e: any) => {
    let lat: number | null = null;
    let lng: number | null = null;
    if (e.detail?.latLng) {
      lat = e.detail.latLng.lat;
      lng = e.detail.latLng.lng;
    } else if (e.latLng) {
      lat = typeof e.latLng.lat === "function" ? e.latLng.lat() : e.latLng.lat;
      lng = typeof e.latLng.lng === "function" ? e.latLng.lng() : e.latLng.lng;
    }
    if (lat !== null && lng !== null) {
      setNewPinCoords({ lat, lng, px: 0, py: 0 });
      setIsNewPinModalOpen(true);
      if (typeof playTink === "function") playTink();
    }
  };

  const handleSaveCustomPin = () => {
    if (!newPinData.name.trim() || !newPinCoords) return;
    const newHotel: Hotel = {
      id: `custom_${Date.now()}`,
      name: newPinData.name.trim(),
      lat: newPinCoords.lat,
      lng: newPinCoords.lng,
      yearEstablished: Number(newPinData.yearEstablished) || 2026,
      specialties: newPinData.specialties.split(",").map(c => c.trim()).filter(Boolean),
      imageKey: "default_custom",
      fallbackImageUrl: newPinData.isVeg 
        ? "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?w=600&auto=format&fit=crop"
        : "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&auto=format&fit=crop",
      address: newPinData.address.trim() || "Manually dropped custom pin",
      landmark: newPinData.landmark.trim() || "Marked on map",
      signatureDish: newPinData.signatureDish.trim() || "Signature Specialty",
      isVeg: newPinData.isVeg,
      googleMapsLink: "",
      category: newPinData.isVeg ? 'veg' : 'non-veg'
    };
    
    const updated = [...customHotels, newHotel];
    setCustomHotels(updated);
    localStorage.setItem("vintage_vessel_custom_hotels", JSON.stringify(updated));
    setSelectedHotel(newHotel);
    setIsNewPinModalOpen(false);
    
    // Reset Data
    setNewPinData({
      name: "",
      yearEstablished: 2026,
      specialties: "",
      address: "",
      landmark: "",
      signatureDish: "",
      isVeg: true
    });
    setNewPinCoords(null);
    playTink();
  };

  // Draft / Temporary states for Settings Modal (applied only on Confirm)
  const [draftTheme, setDraftTheme] = useState<"light" | "dark">("light");
  const [draftLanguage, setDraftLanguage] = useState<"english" | "kannada" | "hindi">("english");
  const [draftPureVegOnly, setDraftPureVegOnly] = useState<boolean>(false);
  const [draftSimulatedTime, setDraftSimulatedTime] = useState<string>("8:30 AM");
  const [draftUserCoords, setDraftUserCoords] = useState<{ lat: number; lng: number } | null>(MYSORE_PALACE_COORDS);
  const [draftIsUsingDefaultLocation, setDraftIsUsingDefaultLocation] = useState<boolean>(true);

  useEffect(() => {
    if (isSettingsOpen) {
      setDraftTheme(theme);
      setDraftLanguage(language);
      setDraftPureVegOnly(pureVegOnly);
      setDraftSimulatedTime(simulatedTime);
      setDraftUserCoords(userCoords);
      setDraftIsUsingDefaultLocation(isUsingDefaultLocation);
      setDraftApiKey(apiKey);
    }
  }, [isSettingsOpen]);
  const [timeVibe, setTimeVibe] = useState({
    title: "Breakfast Chutney Rush",
    description: "Cold Mysore morning fog lifted by woodfire smoke and hot roasted ghee aroma.",
    icon: Sun,
    color: "text-amber-500"
  });



  // Matcher Quiz State
  const [quizStep, setQuizStep] = useState<number>(0);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});
  const [quizRecommendation, setQuizRecommendation] = useState<Hotel | null>(null);

  // Loading Screen Stepper
  const [loadingStep, setLoadingStep] = useState(0);
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const [showBackToTop, setShowBackToTop] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      // Show button when scrolled more than 400px
      if (window.scrollY > 400) {
        setShowBackToTop(true);
      } else {
        setShowBackToTop(false);
      }
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToFilters = () => {
    const element = document.getElementById("directory-controls");
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // Synthesize soft retro bell sound to celebrate user interaction
  const playTink = () => {
    if (!soundEnabled) return;
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      const audioCtx = new AudioContextClass();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      
      osc.type = "sine";
      osc.frequency.setValueAtTime(1400, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1950, audioCtx.currentTime + 0.08);
      
      gain.gain.setValueAtTime(0.015, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.15);
      
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      
      osc.start();
      osc.stop(audioCtx.currentTime + 0.15);
    } catch (e) {
      // Ignored if browser blocks sound context
    }
  };

  function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    if (lat1 === lat2 && lon1 === lon2) return 0;
    const R = 6371.0088; // Mean radius of Earth in km
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  // Update atmosphere descriptions dynamically based on mock/real hours chosen
  useEffect(() => {
    if (simulatedTime === "8:30 AM") {
      setTimeVibe({
        title: "Morning Tiffin Hour",
        description: "Fresh white idlis steaming on clean damp cloth, paired with fiery red coconut chutney.",
        icon: Sun,
        color: "text-amber-500"
      });
    } else if (simulatedTime === "1:30 PM") {
      setTimeVibe({
        title: "Royal Oota & Pulav Heat",
        description: "Rich woodfire copper pots cracking open with piping hot small-grained spiced pulao & meals.",
        icon: Sunset,
        color: "text-orange-500"
      });
    } else if (simulatedTime === "5:30 PM") {
      setTimeVibe({
        title: "Heritage Brass Coffee Hour",
        description: "Freshly frothed filter tiffin decoction poured from high shoulders in brass cups.",
        icon: Coffee,
        color: "text-amber-700"
      });
    } else if (simulatedTime === "8:30 PM") {
      setTimeVibe({
        title: "Wadiyar Midnight Treat",
        description: "Warm golden Mysore Paks shimmering in ghee under local shop lanterns.",
        icon: Moon,
        color: "text-purple-600"
      });
    }
  }, [simulatedTime]);

  // Loading Phrases
  const loaderPhrases = [
    "Recalibrating Brass Compasses...",
    "Tracing Devaraja Mandi Spicery Trails...",
    "Querying Physical Signboard Evidence Logs...",
    "Aligning Satellites with Mysore Palace Centroid...",
    "summoning grandfather's deep food journal memories..."
  ];

  useEffect(() => {
    if (screen === "loading") {
      const interval = setInterval(() => {
        setLoadingStep((prev) => {
          if (prev < loaderPhrases.length - 1) {
            return prev + 1;
          }
          return prev;
        });
      }, 700);
      return () => clearInterval(interval);
    } else {
      setLoadingStep(0);
    }
  }, [screen]);

  // Handle GPS sync
  const handleRequestGPS = (andSelectNearest = false) => {
    setIsGpsLoading(true);
    setGpsError(null);
    setGpsAccuracy(null);

    if (navigator.geolocation) {
      const watchID = navigator.geolocation.watchPosition(
        (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          const accuracy = position.coords.accuracy;
          setGpsAccuracy(accuracy);
          
          // Tighten lock-in threshold to 100m for better city accuracy
          if (accuracy < 100 || !isGpsLoading) { 
            setUserCoords({ lat, lng });
            setIsUsingDefaultLocation(false);
            setIsGpsLoading(false);
            playTink();
            navigator.geolocation.clearWatch(watchID);
            setGpsError(null);

            if (andSelectNearest) {
              const availableHotels = mergedHotels.filter(h => !pureVegOnly || h.isVeg);
              if (availableHotels.length > 0) {
                let closest: Hotel = availableHotels[0];
                let minDistance = Infinity;
                availableHotels.forEach((hotel) => {
                  const dist = calculateDistance(lat, lng, hotel.lat, hotel.lng);
                  if (dist < minDistance) {
                    minDistance = dist;
                    closest = hotel;
                  }
                });
                setSelectedHotel(closest);
              }
            }
          }
        },
        (error) => {
          console.warn("GPS failed", error);
          let errorMsg = "GPS restricted by browser.";
          if (error.code === 1) errorMsg = "Location permission denied. Please allow map access.";
          if (error.code === 3) errorMsg = "Signal Timeout. Using Palace centroid.";
          setGpsError(errorMsg);
          setUserCoords(MYSORE_PALACE_COORDS);
          setIsUsingDefaultLocation(true);
          setIsGpsLoading(false);
          navigator.geolocation.clearWatch(watchID);
        },
        { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }
      );
      
      setTimeout(() => {
        setIsGpsLoading(false);
        navigator.geolocation.clearWatch(watchID);
      }, 15000);

    } else {
      setGpsError("Browser model does not support geo protocol lookup.");
      setUserCoords(MYSORE_PALACE_COORDS);
      setIsUsingDefaultLocation(true);
      setIsGpsLoading(false);
    }
  };

  // Attempt to automatically request GPS location as soon as the app starts, or when transitioning to the dashboard
  useEffect(() => {
    handleRequestGPS(false);
  }, [screen]);

  // Reset location back to Palace Centroid
  const handleResetLocation = () => {
    setUserCoords(MYSORE_PALACE_COORDS);
    setIsUsingDefaultLocation(true);
    setGpsError(null);
    playTink();
  };

  // Draft/Temporary modifications specifically for Settings popup
  const handleDraftRequestGPS = () => {
    setIsGpsLoading(true);
    setGpsError(null);

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          setDraftUserCoords({ lat, lng });
          setDraftIsUsingDefaultLocation(false);
          setIsGpsLoading(false);
          playTink();
        },
        (error) => {
          console.warn("Draft GPS failed", error);
          setGpsError("GPS restricted by browser. Centered at Mysore Palace centennial grounds.");
          setDraftUserCoords(MYSORE_PALACE_COORDS);
          setDraftIsUsingDefaultLocation(true);
          setIsGpsLoading(false);
        },
        { enableHighAccuracy: true, timeout: 6000 }
      );
    } else {
      setGpsError("Geolocation is not supported by your browser.");
      setIsGpsLoading(false);
    }
  };

  const handleDraftResetLocation = () => {
    setDraftUserCoords(MYSORE_PALACE_COORDS);
    setDraftIsUsingDefaultLocation(true);
    playTink();
  };

  // Apply Settings changes only on Confirm
  const handleConfirmSettings = () => {
    const coordsChanged = userCoords?.lat !== draftUserCoords?.lat || userCoords?.lng !== draftUserCoords?.lng;

    setTheme(draftTheme);
    setLanguage(draftLanguage);
    setPureVegOnly(draftPureVegOnly);
    setSimulatedTime(draftSimulatedTime);
    setUserCoords(draftUserCoords);
    setIsUsingDefaultLocation(draftIsUsingDefaultLocation);
    
    // Save API key overrides
    setApiKey(draftApiKey);
    try {
      localStorage.setItem("google_maps_api_key_override", draftApiKey);
      const isNewKeyValid = draftApiKey.trim() !== "" && draftApiKey.length > 8 && draftApiKey !== "YOUR_API_KEY" && draftApiKey !== "GOOGLE_MAPS_PLATFORM_KEY";
      if (isNewKeyValid) {
        setMapMode("google");
      } else {
        setMapMode("osm");
      }
    } catch (e) {}

    if (coordsChanged && draftUserCoords && !draftIsUsingDefaultLocation) {
      const availableHotels = mergedHotels.filter(h => !draftPureVegOnly || h.isVeg);
      if (availableHotels.length > 0) {
        let closest: Hotel = availableHotels[0];
        let minDistance = Infinity;
        availableHotels.forEach((hotel) => {
          const dist = calculateDistance(draftUserCoords.lat, draftUserCoords.lng, hotel.lat, hotel.lng);
          if (dist < minDistance) {
            minDistance = dist;
            closest = hotel;
          }
        });
        setSelectedHotel(closest);
      }
    }

    // Play tink sound and close
    playTink();
    setIsSettingsOpen(false);
  };

  // Fetch Verdict
  const loadVerdict = async (hotel: Hotel) => {
    setVerdictLoading(true);
    try {
      const response = await fetch("/api/verdict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hotelName: hotel.name,
          specialties: hotel.specialties,
          signatureDish: hotel.signatureDish,
          currentTime: simulatedTime
        })
      });
      const data = await response.json();
      setAiVerdict(data.verdict);
      setVerdictSource(data.source || "live");
    } catch (err) {
      const dish = hotel.signatureDish || (hotel.specialties && hotel.specialties[0]) || "heritage special";
      setAiVerdict(`Truly a legacy spot. Don't worry about the menu, just settle in and ask for their signature ${dish}. Savor it with a hot filter coffee.`);
      setVerdictSource("archive");
    } finally {
      setVerdictLoading(false);
    }
  };

  // Trigger load the first time or when active hotel/time rotates
  useEffect(() => {
    if (selectedHotel) {
      loadVerdict(selectedHotel);
    }
  }, [selectedHotel, simulatedTime]);

  // Adjust selections on Veg mode rotation 
  const handleToggleVegMode = () => {
    playTink();
    const newVegOnly = !pureVegOnly;
    setPureVegOnly(newVegOnly);
    
    if (newVegOnly) {
      setVegNotification("Pure Veg Mode Active 🌿 Restricting to sacred tiffins & banana-leaf oota.");
      if (selectedHotel && !selectedHotel.isVeg) {
        const firstVeg = mergedHotels.find(h => h.isVeg);
        if (firstVeg) setSelectedHotel(firstVeg);
      }
    } else {
      setVegNotification("Complete Mysore Ledger Active 🍲 Hanumanthu Woodfire & RRR Biryanis restored alongside pure veg!");
    }

    setTimeout(() => {
      setVegNotification(null);
    }, 4000);
  };

  const handleLaunchArchive = () => {
    playTink();
    setScreen("loading");
    
    setTimeout(() => {
      setScreen("dashboard");
      const initialHotel = mergedHotels.filter(h => !pureVegOnly || h.isVeg)[0] || mergedHotels[0] || null;
      setSelectedHotel(initialHotel);
    }, 2800);
  };

  // Setup radial plot calculations
  const centerPosition = userCoords ? userCoords : MYSORE_PALACE_COORDS;
  
  const activeHotelsList = mergedHotels.filter((hotel) => {
    if (pureVegOnly && !hotel.isVeg) return false;
    // If search is active, allow global matching (override category filter)
    if (searchQuery.trim() !== "") {
      const q = searchQuery.toLowerCase();
      // Match name, dish, specialties, landmark, or address
      return (
        hotel.name.toLowerCase().includes(q) ||
        hotel.signatureDish.toLowerCase().includes(q) ||
        hotel.specialties.some(s => s.toLowerCase().includes(q)) ||
        hotel.landmark.toLowerCase().includes(q) ||
        hotel.address.toLowerCase().includes(q)
      );
    }
    if (activeCategory === 'all') return true;
    return hotel.category === activeCategory;
  });

  const radarData = activeHotelsList.map((hotel) => {
    const rawDy = hotel.lat - centerPosition.lat;
    const rawDx = (hotel.lng - centerPosition.lng) * Math.cos((centerPosition.lat * Math.PI) / 180);
    const distanceVal = calculateDistance(centerPosition.lat, centerPosition.lng, hotel.lat, hotel.lng);
    return { hotel, rawDx, rawDy, distanceVal };
  });

  const maxLinearOffset = Math.max(
    ...radarData.map((d) => Math.max(Math.abs(d.rawDx), Math.abs(d.rawDy))),
    0.006
  );

  const radarPoints = radarData.map((item) => {
    const px = 115 + (item.rawDx / maxLinearOffset) * 82;
    const py = 105 - (item.rawDy / maxLinearOffset) * 82; 
    return { ...item, px, py };
  });

  // Calculate live angle calculation
  const getAngleBearing = (dx: number, dy: number) => {
    let angle = Math.atan2(dx, dy) * (180 / Math.PI);
    if (angle < 0) angle += 360;
    return `${Math.round(angle)}°`;
  };

  // Catalogue List Directory filter logic
  const isOutOfScope = ["pizza", "burger", "pasta", "sushi", "taco", "sandwich", "noodles", "kfc", "dominos", "mcdonalds", "starbucks"].some(
    word => searchQuery.toLowerCase().includes(word)
  );

  const isGibberish = searchQuery.length > 0 && (
    (searchQuery.length < 2 && searchQuery !== " ") || 
    /(.)\1{3,}/.test(searchQuery) ||
    (!/[aeiouy]/.test(searchQuery.toLowerCase()) && searchQuery.length > 5 && !searchQuery.includes(" "))
  );

  const filteredHotels = activeHotelsList.filter((hotel) => {
    if (showFavoritesOnly && !favorites.includes(hotel.id)) {
      return false;
    }

    if (isOutOfScope || isGibberish) return false;

    const matchesSearch = 
      hotel.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      hotel.signatureDish.toLowerCase().includes(searchQuery.toLowerCase()) ||
      hotel.specialties.some((s) => s.toLowerCase().includes(searchQuery.toLowerCase())) ||
      hotel.landmark.toLowerCase().includes(searchQuery.toLowerCase()) ||
      hotel.address.toLowerCase().includes(searchQuery.toLowerCase());

    if (selectedCategory === "all") return matchesSearch;
    if (selectedCategory === "dosa") return matchesSearch && hotel.specialties.some(s => s.toLowerCase().includes("dosa"));
    if (selectedCategory === "meals") return matchesSearch && (hotel.specialties.some(s => s.toLowerCase().includes("meals") || s.toLowerCase().includes("feast") || s.toLowerCase().includes("thali") || s.toLowerCase().includes("bath")));
    if (selectedCategory === "sweets") return matchesSearch && hotel.id === "guru_sweets";
    if (selectedCategory === "biryani") return matchesSearch && (hotel.id === "hanumanthu" || hotel.id === "hotel_rrr" || hotel.id === "gudu_military");
    if (selectedCategory === "coffee") return matchesSearch && (hotel.id === "gtr" || hotel.id === "ramya_mahendra" || hotel.id === "indra_bhavan");
    if (selectedCategory === "bakery") return matchesSearch && hotel.category === "bakery";
    return matchesSearch;
  });

  const getHotelImage = (hotel: Hotel | null) => {
    if (hotel?.foodImageUrl) return hotel.foodImageUrl;
    return null;
  };

  // Recommendation Quiz Engine (Grandpa taste finder)
  const handleAnswerQuiz = (questionId: string, value: string) => {
    playTink();
    const updated = { ...quizAnswers, [questionId]: value };
    setQuizAnswers(updated);

    if (quizStep < 2) {
      setQuizStep(quizStep + 1);
    } else {
      // Process Recommendation based on answers
      // q0: foodVibe (spicy / mild / sweet)
      // q1: dietPref (veg / heavy / any)
      // q2: setting (traditional / quick tiffin / royal banquet)
      
      const vibe = updated["foodVibe"]; // spicy, buttery, sweet, heavy Thali
      const setting = updated["setting"]; // street, luxury thali, heavy meat
      
      let match = activeHotelsList[0];
      
      if (vibe === "sweet") {
        match = activeHotelsList.find(h => h.id === "guru_sweets") || activeHotelsList[0];
      } else if (vibe === "spicy") {
        match = activeHotelsList.find(h => h.id === "hanumanthu" || h.id === "hotel_rrr" || h.id === "gudu_military") || activeHotelsList.find(h => h.isVeg === false) || activeHotelsList[0];
      } else if (vibe === "buttery") {
        match = activeHotelsList.find(h => h.id === "mylari" || h.id === "gtr") || activeHotelsList[0];
      } else if (setting === "thali") {
        match = activeHotelsList.find(h => h.id === "dasprakash" || h.id === "anima_madhva") || activeHotelsList[0];
      } else {
        match = activeHotelsList[Math.floor(Math.random() * activeHotelsList.length)];
      }

      setQuizRecommendation(match);
      setQuizStep(3); // Result step
    }
  };

  const handleResetQuiz = () => {
    playTink();
    setQuizStep(0);
    setQuizAnswers({});
    setQuizRecommendation(null);
  };

  return (
    <div className={`min-h-screen ${isDark ? "bg-[#14120E] text-stone-200 selection:bg-[#5C4D3C]" : (activeCategory === 'all' ? "bg-[#FAF8F5] text-stone-900" : activeCategory === 'veg' ? "bg-[#FAF7F0] text-stone-900" : activeCategory === 'non-veg' ? "bg-[#FDF2EC] text-stone-900" : "bg-[#F3EEFF] text-stone-900")} flex flex-col items-center justify-between font-sans antialiased transition-colors duration-500 relative overflow-x-hidden p-0 sm:p-4 md:p-6 lg:p-8`}>
      
      {/* Dynamic Background Watermarks */}
      <div className="absolute top-[18%] left-[-50px] opacity-[0.025] text-[130px] font-black pointer-events-none uppercase tracking-tighter select-none font-serif hidden xl:block">VINTAGE VESSEL</div>
      <div className="absolute top-[65%] right-[-70px] opacity-[0.025] text-[130px] font-black pointer-events-none uppercase tracking-tighter select-none font-serif hidden xl:block">DEVARADA</div>

      {/* HEADER: MAJESTIC EMBELISHED CROWNING BAR */}
      <header className={`w-full max-w-7xl flex flex-col md:flex-row items-center gap-4 justify-between border-b-2 ${isDark ? "border-stone-800/60" : "border-stone-800/20"} pb-5 mb-5 select-none relative`}>
        <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
          {/* Back button visible when not on gateway screen */}
          {screen !== "gateway" && (
            <button
              onClick={() => {
                playTink();
                setScreen("gateway");
              }}
              className={`flex items-center gap-2 px-4 py-2 border rounded-full font-sans text-xs font-black uppercase tracking-wider shadow-sm transition-all cursor-pointer transform hover:-translate-x-0.5 active:translate-x-0 shrink-0 self-start sm:self-auto ${
                isDark 
                  ? "bg-stone-900 hover:bg-stone-800 border-stone-700 text-stone-200" 
                  : "bg-white hover:bg-stone-100 border-stone-300 text-stone-800"
              }`}
              title="Go back to home screen"
            >
              <ArrowLeft className="w-4 h-4 text-[#D44D27]" />
              <span>{t("backToHub")}</span>
            </button>
          )}

          <div className="flex items-center gap-3 w-full sm:w-auto justify-center sm:justify-start">
            <div className="w-12 h-12 rounded-xl bg-stone-900 flex items-center justify-center text-amber-100 shadow-md transform rotate-3 hover:rotate-0 transition-transform duration-300 shrink-0">
              <UtensilsCrossed className="w-6 h-6 text-[#D44D27]" />
            </div>
            <div>
              <div className="flex items-center gap-2 justify-center sm:justify-start">
                <span className={`font-serif font-black tracking-widest text-lg sm:text-[22px] uppercase leading-none block ${isDark ? "text-amber-100" : "text-[#1C160E]"}`}>
                  {t("hubTitle")}
                </span>
              </div>
              <span className={`font-sans text-[9px] sm:text-[10px] ${isDark ? "text-stone-400" : "text-stone-500"} font-extrabold tracking-[0.2em] sm:tracking-[0.25em] uppercase mt-0.5 block text-center sm:text-left leading-normal`}>
                {t("hubSubtitle")}
              </span>
            </div>
          </div>
        </div>

        {/* Dynamic Controls Deck (Refined layout to avoid overlapping) */}
        <div className="flex flex-col lg:flex-row items-center justify-center lg:justify-end gap-3 md:gap-5 w-full lg:w-auto">
          
          {/* Action Buttons Row */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {/* Settings */}
            <button 
              onClick={() => { playTink(); setIsSettingsOpen(true); }}
              className={`flex items-center gap-2 px-3 py-2 rounded-full border transition-all cursor-pointer text-[10px] font-black uppercase tracking-wider ${
                isSettingsOpen 
                  ? "bg-amber-100 border-amber-600 text-amber-950 shadow-inner" 
                  : isDark 
                    ? "bg-stone-900 border-stone-800 text-stone-350 hover:border-stone-600"
                    : "bg-white border-stone-300 text-stone-800 hover:border-stone-500 shadow-sm"
              }`}
            >
              <Settings className={`w-3 h-3 ${isSettingsOpen ? "text-amber-700" : isDark ? "text-stone-400" : "text-stone-500"}`} />
              <span>{t("settings")}</span>
            </button>
            <div className="flex items-center gap-1.5 bg-stone-100/30 dark:bg-stone-800/20 p-1 rounded-full border border-stone-200 dark:border-stone-800 shadow-sm">
              <button
                onClick={() => { playTink(); setSearchQuery(""); setSelectedCategory("all"); }}
                className={`flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full border transition-all cursor-pointer text-[9px] font-black uppercase tracking-wider ${
                  searchQuery === "" && selectedCategory === "all"
                    ? "bg-stone-900 border-stone-800 text-white shadow-md"
                    : isDark
                      ? "bg-transparent border-transparent text-stone-400 hover:bg-stone-800/40"
                      : "bg-transparent border-transparent text-stone-600 hover:bg-stone-200/50"
                }`}
              >
                <BookOpen className="w-2.5 h-2.5" />
                <span>All</span>
              </button>

              <div className="relative group">
                <button
                  onClick={() => { playTink(); setSearchQuery(""); }}
                  className={`flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full border transition-all cursor-pointer text-[9px] font-black uppercase tracking-wider ${
                    searchQuery !== ""
                      ? "bg-amber-600 border-amber-700 text-white shadow-md"
                      : isDark
                        ? "bg-transparent border-transparent text-stone-400 hover:bg-stone-800/40"
                        : "bg-transparent border-transparent text-stone-600 hover:bg-stone-200/50"
                  }`}
                >
                  <Sparkles className={`w-2.5 h-2.5 ${searchQuery !== "" ? "text-white" : "text-amber-500"}`} />
                  <span className="max-w-[60px] truncate">{searchQuery !== "" ? searchQuery : "Picks"}</span>
                  {searchQuery !== "" && (
                    <X className="w-2 h-2 ml-1 opacity-70" />
                  )}
                </button>
                
                {/* Recommendations Dropdown */}
                <div className="absolute top-full right-0 md:left-0 mt-3 w-72 xs:w-80 bg-white dark:bg-stone-900 border border-stone-250 dark:border-stone-800 rounded-3xl shadow-2xl p-5 hidden group-hover:block z-[301] animate-in fade-in slide-in-from-top-2 duration-200">
                  <div className="text-[10px] font-mono font-black text-stone-400 uppercase tracking-widest mb-4 px-1 flex justify-between items-center border-b pb-2 dark:border-stone-800">
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="w-3 h-3 text-amber-500" />
                      <span>Heritage Discovery</span>
                    </div>
                    <span className="text-[8px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full lowercase">
                      {activeCategory === 'bakery' ? 'Sweets & Savories' : 'Traditional Ledger'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 max-h-80 overflow-y-auto pr-1 scrollbar-hide">
                    {Array.from(new Set(
                      mergedHotels
                        .filter(h => (pureVegOnly ? h.isVeg : true) && (activeCategory === 'all' || h.category === activeCategory))
                        .flatMap(h => h.specialties)
                        .filter(s => s.length < 25)
                    )).slice(0, 24).map((dish, i) => (
                      <button
                        key={i}
                        onClick={() => { 
                          playTink();
                          setSearchQuery(dish);
                          setSelectedCategory("all"); 
                          setShowFavoritesOnly(false);
                          const el = document.getElementById("directory-controls");
                          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }}
                        className={`px-3 py-3 rounded-xl text-[9px] font-black uppercase tracking-tight transition-all border text-left flex items-center justify-between group/pick ${
                          searchQuery.toLowerCase() === dish.toLowerCase()
                            ? "bg-stone-900 border-black text-white shadow-lg scale-[1.02]"
                            : "bg-stone-50 dark:bg-stone-800/50 border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:border-amber-500 hover:bg-amber-50 dark:hover:bg-stone-750 cursor-pointer"
                        }`}
                      >
                        <span className="truncate pr-1">{dish}</span>
                        <ChevronRight className={`w-3 h-3 group-hover/pick:translate-x-1 transition-transform ${searchQuery.toLowerCase() === dish.toLowerCase() ? "text-amber-400" : "text-stone-300"}`} />
                      </button>
                    ))}
                  </div>
                  <div className="mt-4 pt-3 border-t border-stone-100 dark:border-stone-800 flex justify-between items-center px-1">
                    <button 
                      onClick={() => { playTink(); setSearchQuery(""); }}
                      className="text-[9px] font-black uppercase tracking-widest text-stone-400 hover:text-stone-600 transition-colors"
                    >
                      Reset Focus
                    </button>
                    <span className="text-[8px] font-mono text-stone-300 uppercase tracking-tighter">
                      Synced via Heritage Registry
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Category Filter Matrix */}
          <div className="flex items-center gap-2 bg-stone-100/50 dark:bg-stone-900/50 p-1 rounded-full border border-stone-200 dark:border-stone-800 shadow-sm flex-wrap justify-center">
            {(['all', 'veg', 'non-veg', 'bakery'] as const).map((cat) => (
              <button
                key={cat}
                onClick={() => { 
                  playTink(); 
                  setActiveCategory(cat); 
                  setSelectedHotel(null); 
                  setSearchQuery(""); // Auto-clear search when switching major categories for clarity
                }}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full transition-all cursor-pointer ${
                  activeCategory === cat
                    ? "bg-white dark:bg-stone-800 text-stone-900 dark:text-white shadow-sm ring-1 ring-stone-950/5"
                    : "text-stone-500 hover:text-stone-700 dark:hover:text-stone-300"
                }`}
              >
                <div className={`w-1.5 h-1.5 rounded-full ${activeCategory === cat ? (cat === 'all' ? 'bg-amber-500' : cat === 'veg' ? 'bg-emerald-500' : cat === 'non-veg' ? 'bg-amber-600' : 'bg-purple-500') : 'bg-stone-300 dark:bg-stone-700'}`} />
                <span className="font-sans text-[8.5px] font-black uppercase tracking-wider">
                  {cat === 'all' ? "All" : cat === 'veg' ? "Veg" : cat === 'non-veg' ? "Non-Veg" : "Bakery"}
                </span>
              </button>
            ))}
          </div>

          {activeCategory !== 'bakery' ? (
            <div className={`hidden sm:flex flex-col items-end text-right border-l ${isDark ? "border-stone-800" : "border-stone-300"} pl-4 h-9 justify-center select-none mr-4`}>
              <span className="font-mono text-[9px] text-stone-400 uppercase tracking-widest leading-none">
                {activeCategory === 'all' ? "ALL REGISTERED" : "SIGNBOARD STANDARD"}
              </span>
              <span className={`text-[10px] font-bold font-serif italic mt-0.5 ${activeCategory === 'all' ? "text-amber-600" : pureVegOnly ? "text-emerald-500" : "text-[#D44D27]"}`}>
                {activeCategory === 'all' ? "The Complete Centennial Census" : pureVegOnly ? (t("Satvik Heritage Rows Only")) : (t("Equitable Meat & Tiffin Chronicles"))}
              </span>
            </div>
          ) : (
            <div className={`hidden sm:flex flex-col items-end text-right border-l ${isDark ? "border-stone-800" : "border-stone-300"} pl-4 h-9 justify-center select-none mr-4`}>
              <span className="font-mono text-[9px] text-stone-400 uppercase tracking-widest leading-none">CANDY TREASURY</span>
              <span className={`text-[10px] font-bold font-serif italic mt-0.5 text-purple-600`}>
                Authentic Sweet & Savory
              </span>
            </div>
          )}

          {/* User Profile / Signin Section */}
          <div className="flex items-center gap-3 border-l border-stone-300 pl-4 h-9">
            {user ? (
              <div className="flex items-center gap-2">
                <div className="hidden sm:flex flex-col items-end">
                  <span className="text-[10px] font-black text-stone-900 uppercase tracking-widest leading-none">
                    {user.gender === 'male' ? 'Mr.' : user.gender === 'female' ? 'Ms.' : ''} {user.name.split(' ')[0]}
                  </span>
                  <p className="text-[7px] text-stone-400 font-bold uppercase tracking-tighter mt-0.5">Verified</p>
                </div>
                <button 
                  onClick={() => setIsProfileModalOpen(true)}
                  className="w-8 h-8 rounded-full bg-[#D44D27] flex items-center justify-center text-white text-[10px] font-black border-2 border-white shadow-sm hover:scale-105 active:scale-95 hover:bg-[#b03c1c] transition-all cursor-pointer"
                  title="Edit Profile"
                >
                  {user.name.charAt(0)}
                </button>
                <button 
                  onClick={() => handleLogout()}
                  className="flex items-center justify-center p-1.5 rounded-full hover:bg-red-50 text-stone-400 hover:text-red-600 transition-colors group"
                  title="Logout"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setIsLoginModalOpen(true)}
                className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-stone-900 text-white text-[9px] font-black uppercase tracking-widest hover:bg-[#D44D27] transition-all shadow-sm"
              >
                <LogIn className="w-3 h-3" />
                Signin
              </button>
            )}
          </div>
        </div>
      </header>

      {/* MAIN CONTAINER CONTENT SECTION */}
      <main className="w-full max-w-7xl flex-1 flex flex-col justify-center items-center relative z-10">
        <AnimatePresence mode="wait">
          
          {/* SCREEN 1: THE MAJESTIC HERO REDESIGN GATEWAY */}
          {screen === "gateway" && (
            <motion.div 
              key="gateway_screen"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95, y: -20 }}
              transition={{ type: "spring", stiffness: 100, damping: 15 }}
              className={`w-full max-w-3xl ${isDark ? "bg-stone-900 border-stone-800 text-stone-100 shadow-[0_30px_70px_rgba(0,0,0,0.6)]" : "bg-neutral-50 border-stone-800 text-stone-900 shadow-[0_30px_70px_rgba(28,22,14,0.08)]"} rounded-[40px] border-2 p-6 sm:p-12 md:p-16 relative overflow-hidden text-center my-6`}
            >
              {/* Palace Style Traditional Arch Borders */}
              <div className={`absolute inset-4 border ${isDark ? "border-stone-800" : "border-stone-300"} rounded-[30px] pointer-events-none z-10`}></div>
              <div className={`absolute inset-5.5 border-2 border-double ${isDark ? "border-stone-750/30" : "border-stone-400/40"} rounded-[28px] pointer-events-none z-10`}></div>

              {/* Personalized Welcome Message */}
              {user && (
                <motion.div 
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-6"
                >
                  <h2 className="font-serif italic text-xl text-[#D44D27]">
                    Welcome {user.gender === 'male' ? 'Mr.' : 'Ms.'} {user.name}
                  </h2>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-stone-400 mt-1">
                    Your Heritage Journey Continues
                  </p>
                </motion.div>
              )}

              {/* Sub-header banner showing combined coverage */}
              <div className="mx-auto flex justify-center mb-7">
                <span className={`inline-flex items-center gap-2 px-4 py-2 rounded-full font-serif text-[11px] uppercase font-bold tracking-widest ${isDark ? "bg-[#332A1D] border-[#4E402D] text-amber-200" : "bg-[#EFE9DB] border-[#DECEB6] text-stone-800"} shadow-sm`}>
                  <Sparkles className="w-3.5 h-3.5 text-[#D44D27] animate-pulse" />
                  {t("gatewayHeaderBanner")}
                </span>
              </div>

              {/* Royal Mysuru Crest Typographic Overlay */}
              <h1 className={`font-serif text-4xl sm:text-6xl tracking-tight uppercase leading-none mb-4 select-none italic font-semibold relative ${isDark ? "text-amber-100" : "text-stone-950"}`}>
                {language === "kannada" ? "ವಿಂಟೇಜ್ ವೆಸಲ್" : language === "hindi" ? "विंटेज वेसल" : "VINTAGE VESSEL"}
                <span className={`block text-lg sm:text-2xl font-sans mt-3 font-extrabold not-italic tracking-[0.2em] sm:tracking-[0.25em] ${isDark ? "text-white" : "text-[#1C160E]"}`}>
                  {language === "kannada" ? "ಹೆರಿಟೇಜ್ ಫುಡ್ ಫೈಂಡರ್" : language === "hindi" ? "हेरिटेज फूड फाइंडर" : "HERITAGE FOOD FINDER"}
                </span>
              </h1>
              
              <div className="h-0.5 w-24 bg-[#D44D27] mx-auto my-5"></div>

              <p className={`font-serif italic ${isDark ? "text-stone-400" : "text-stone-600"} text-sm sm:text-lg max-w-xl mx-auto leading-relaxed mb-6`}>
                {t("gatewayBodyText")}
              </p>

              {/* Dynamic food collage banner matching active dietary selection */}
              <FoodCollageBanner activeCategory={activeCategory} isDark={isDark} />

              {/* Interactive Gateway Settings Box */}
              <div className="max-w-md mx-auto mb-10 text-left relative z-20">
                {/* Satellite GPS Radar calibration */}
                <div className={`p-4.5 rounded-[20px] border ${isDark ? "bg-stone-950 border-stone-800" : "bg-white border-stone-300/85 hover:border-stone-500"} transition-colors p-5 shadow-xs`}>
                  <div>
                    <span className="font-sans text-[10px] font-black tracking-widest text-[#D44D27] block mb-1.5 uppercase">
                      {t("satelliteSyncTitle")}
                    </span>
                    <p className={`text-xs ${isDark ? "text-stone-400" : "text-stone-600"} leading-relaxed mb-3.5`}>
                      {t("satelliteSyncDesc")}
                    </p>
                  </div>

                  <div className={`flex flex-col sm:flex-row items-center justify-between gap-3 p-3.5 rounded-xl border ${isDark ? "bg-stone-900 border-stone-850" : "bg-[#FAF8F5] border-stone-200"}`}>
                    <span className={`text-[10px] font-bold font-mono ${isDark ? "text-stone-400" : "text-stone-500"} text-center sm:text-left`}>
                      {isUsingDefaultLocation 
                        ? (language === "kannada" ? "📍 ಒಡೆಯರ್ ಕೇಂದ್ರಿತ ಆಧಾರ ಚಾಲಿತ" : language === "hindi" ? "📍 वाडियार केंद्रक सक्रिय" : "📍 Wadiyar Centroid active") 
                        : (language === "kannada" ? "🟢 ಲೈವ್ ಜಿಪಿಎಸ್ ಸಿಂಕ್ ಆಗಿದೆ" : language === "hindi" ? "🟢 लाइव स्थान सिंक हुआ" : "🟢 Live Location Synced")}
                    </span>
                    <div className="flex gap-2 w-full sm:w-auto justify-center sm:justify-end">
                      {!isUsingDefaultLocation && (
                        <button 
                          onClick={handleResetLocation}
                          className={`flex-1 sm:flex-none px-3 py-1.5 text-[9px] font-sans font-black uppercase rounded-lg cursor-pointer transition-colors border ${
                            isDark 
                              ? "bg-red-955/40 border-red-900 text-red-200 hover:bg-red-900/50" 
                              : "bg-red-50 border-red-200 text-red-700 hover:bg-red-100"
                          }`}
                        >
                          {t("unsyncGps")}
                        </button>
                      )}
                      <button 
                        onClick={() => handleRequestGPS(false)}
                        className={`flex-1 sm:flex-none px-3 py-1.5 text-[9px] font-sans font-black uppercase rounded-lg cursor-pointer transition-colors ${
                          isDark 
                            ? "bg-stone-850 border-stone-750 text-stone-200 hover:bg-stone-800 hover:border-stone-600" 
                            : "bg-stone-100 border-stone-200 text-stone-805 hover:border-black"
                        }`}
                      >
                        {t("syncGps")}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* ACTION TRIGGER: CENSUS ENTRANCE */}
              <div className="relative z-20 mt-8">
                <button
                  onClick={handleLaunchArchive}
                  className="w-full max-w-md bg-[#D44D27] hover:bg-stone-950 text-white py-5 rounded-full font-sans text-xs font-black uppercase tracking-[0.25em] transition-all duration-300 active:scale-[0.98] shadow-2xl hover:shadow-[0_15px_30px_rgba(212,77,39,0.2)] cursor-pointer flex items-center justify-center gap-3.5 mx-auto group border-t border-white/10"
                >
                  {t("loadRegisterBtn")}
                  <ChevronRight className="w-5 h-5 text-amber-250 group-hover:translate-x-1.5 transition-transform" />
                </button>
              </div>

              <div className={`mt-8 flex justify-center items-center gap-6 text-[9px] font-sans tracking-[0.2em] uppercase font-bold ${isDark ? "text-stone-600" : "text-stone-400"} select-none`}>
                <span>{language === "kannada" ? "ಭೌತಿಕ ಸಹಿಪಟ್ಟಿಗಳು" : language === "hindi" ? "भौतिक हस्ताक्षर प्रमाण" : "STRICT CULINARY PROOFS"}</span>
                <span>•</span>
                <span>{language === "kannada" ? "ಅರಮನೆ ಪ್ರಮುಖ ಆಹಾರ ಗುರುತುಗಳು" : language === "hindi" ? "ऐतिहासिक महल मार्गदर्शक" : "AUTHENTIC LANDMARKS"}</span>
                <span>•</span>
                <span>{language === "kannada" ? "ಪರಿಶೀಲಿಸಿದ ಪುರಾತನ ಹೋಟೆಲುಗಳು" : language === "hindi" ? "सत्यापित प्राचीन भोजनालय" : "VERIFIED VINTAGE TAVERNS"}</span>
              </div>
            </motion.div>
          )}

          {/* SCREEN 2: STEWARD COMPASS CALIBRATING SYSTEM */}
          {screen === "loading" && (
            <motion.div 
              key="loading_screen"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className={`w-full max-w-md ${isDark ? "bg-stone-900 border-stone-800 text-stone-100" : "bg-white border-stone-800 text-stone-900"} rounded-3xl border-2 p-10 text-center my-14 shadow-lg relative overflow-hidden`}
            >
              <div className={`absolute inset-2 border border-dashed ${isDark ? "border-stone-800" : "border-stone-200"} rounded-2xl pointer-events-none`}></div>

              {/* Elegant rotating circles mimicking brass instrument */}
              <div className="relative w-32 h-32 flex items-center justify-center mx-auto mb-8">
                <span className={`absolute inset-0 rounded-full border-2 border-dashed ${isDark ? "border-stone-800" : "border-stone-200"} animate-spin-slow`} />
                <span className={`absolute inset-2.5 rounded-full border border-dashed ${isDark ? "border-stone-700" : "border-stone-400/50"} animate-[spin_8s_reverse_linear_infinite]`} />
                <span className="absolute inset-5 rounded-full border border-double border-[#D44D27]/30" />
                <div className="w-18 h-18 bg-stone-900 rounded-full flex items-center justify-center text-amber-100 shadow-2xl relative">
                  <Compass className="w-9 h-9 text-[#D44D27] animate-pulse" />
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="font-serif italic text-stone-950 text-xl font-bold tracking-wide leading-none">
                  Unveiling Vintage Vessel Register...
                </h3>
                
                <div className="font-mono text-[9px] h-6 text-stone-500 uppercase tracking-widest font-semibold flex items-center justify-center">
                  <AnimatePresence mode="popLayout">
                    <motion.span
                      key={loadingStep}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -12 }}
                      transition={{ duration: 0.2 }}
                      className={pureVegOnly ? "text-emerald-700 font-extrabold" : "text-[#D44D27] font-extrabold"}
                    >
                      {loaderPhrases[loadingStep]}
                    </motion.span>
                  </AnimatePresence>
                </div>

                <div className="flex gap-2 justify-center pt-2 select-none">
                  {loaderPhrases.map((_, index) => (
                    <span 
                      key={index} 
                      className={`h-1.5 rounded-full transition-all duration-400 ${
                        index <= loadingStep 
                          ? (pureVegOnly ? "bg-emerald-700 w-6" : "bg-[#D44D27] w-6") 
                          : "bg-stone-200 w-2"
                      }`}
                    />
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* SCREEN 3: WIDESCREEN HARMONIOUS SPLIT DASHBOARD REDESIGN */}
          {screen === "dashboard" && (
            <motion.div 
              key="dashboard_screen"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5 }}
              className="w-full grid grid-cols-1 lg:grid-cols-12 gap-7 relative select-none"
            >
              
              {/* VEG NOTIFICATION TACTILE FLOAT POPUP */}
              <AnimatePresence>
                {vegNotification && (
                  <motion.div 
                    initial={{ opacity: 0, y: -25, x: "-50%" }}
                    animate={{ opacity: 1, y: 0, x: "-50%" }}
                    exit={{ opacity: 0, y: -25, x: "-50%" }}
                    className="fixed top-5 left-1/2 -translate-x-1/2 z-50 bg-stone-900 text-amber-100 py-3 px-6 rounded-full font-sans text-xs font-black uppercase tracking-widest flex items-center gap-3.5 shadow-2xl border border-stone-800"
                  >
                    <Sparkles className="w-4 h-4 text-amber-300 animate-spin-slow shrink-0" />
                    <span>{vegNotification}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* TABS FOR MOBILE ONLY */}
              <div className="lg:hidden flex border border-stone-300 bg-white rounded-2xl p-1 shadow-sm select-none gap-0.5">
                {[
                  { id: "compass_radar", label: "Navigator Map", icon: Compass },
                  { id: "matcher_quiz", label: "Spot Finder Quiz", icon: HelpCircle },
                  { id: "ledger_index", label: "Food Directory", icon: BookOpen }
                ].map((item) => {
                  const IconComp = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        playTink();
                        setActiveTab(item.id as any);
                      }}
                      className={`flex-1 py-3 px-1 rounded-xl flex flex-col items-center justify-center gap-1 text-[8.5px] font-sans font-black uppercase tracking-tight relative transition-all ${
                        isActive 
                           ? (pureVegOnly ? "text-emerald-800 bg-emerald-50/70" : "text-[#D44D27] bg-[#F5EFE4]") 
                          : "text-stone-500"
                      }`}
                    >
                      <IconComp className="w-3.5 h-3.5 shrink-0" />
                      <span className="text-[7.5px] truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* ---- COLUMN LEFT (col-span-4 on Widescreen): PLOTTER, SEARCH, DIRECTORY ---- */}
              <div className={`col-span-12 lg:col-span-5 xl:col-span-4 space-y-6 ${activeTab !== "compass_radar" && "hidden lg:block animate-fade-in"}`}>
                
                {/* Personalized Welcome Banner (Dashboard) */}
                {user && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="bg-[#FDF9F3] border border-amber-200/60 rounded-[26px] p-5 flex items-center justify-between shadow-sm"
                  >
                    <div>
                      <h2 className="font-serif italic text-lg text-stone-900">
                        Hello {user.gender === 'male' ? 'Mr.' : 'Ms.'} {user.name}
                      </h2>
                      <p className="text-[9px] font-black uppercase tracking-widest text-stone-400 mt-0.5">
                        {favorites.length} spots in your collection
                      </p>
                    </div>
                    <div className="w-10 h-10 rounded-2xl bg-white border border-amber-100 flex items-center justify-center text-amber-600 shadow-sm">
                      <Heart className="w-5 h-5 fill-amber-100" />
                    </div>
                  </motion.div>
                )}
                
                {/* 1. COMPASS RADAR GRAPHICS CARD */}
                <div className="bg-white rounded-[26px] border-2 border-stone-800 p-5 shadow-[0_4px_20px_rgba(28,22,14,0.02)] relative overflow-hidden flex flex-col items-center">
                  <div className="absolute top-0 inset-x-0 h-1 bg-[#D44D27]"></div>
                  
                  {/* Card Title */}
                  <div className="w-full flex justify-between items-center pb-3 border-b border-stone-150 select-none">
                    <span className="font-sans text-[9px] font-black text-stone-400 tracking-[0.2em] uppercase flex items-center gap-1.5 leading-none">
                      <Compass className={`w-4 h-4 ${pureVegOnly ? "text-emerald-600" : "text-[#D44D27]"}`} />
                      ROYAL MYSURU MAP REGISTER
                    </span>

                    <div className="flex gap-1.5">
                      {!isUsingDefaultLocation && (
                        <button 
                          onClick={handleResetLocation}
                          className="px-2.5 py-1.5 bg-red-50 border border-red-200 hover:border-red-400 hover:bg-red-100 rounded-lg text-[8px] font-sans font-black uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-colors text-red-700"
                        >
                          {t("unsyncGps")}
                        </button>
                      )}
                      <button 
                        onClick={() => handleRequestGPS(true)}
                        disabled={isGpsLoading}
                        className="px-2.5 py-1.5 bg-[#FAF8F5] border border-stone-300 hover:border-black rounded-lg text-[8px] font-sans font-black uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-colors content-center"
                      >
                        {isGpsLoading ? <RefreshCw className="w-3 h-3 animate-spin" /> : <MapPin className="w-3 h-3 text-[#D44D27]" />}
                        {t("syncGps")}
                      </button>
                    </div>
                  </div>

                  {/* Map Mode Segmented Selector */}
                  <div className="w-full flex bg-stone-100 p-1 rounded-xl my-3 border border-stone-200 shadow-inner select-none gap-1">
                    <button
                      onClick={() => handleToggleMapMode("radar")}
                      className={`flex-1 py-1.5 text-center rounded-lg text-[9px] font-sans font-black uppercase tracking-wider transition-all duration-200 cursor-pointer flex items-center justify-center gap-1 ${
                        mapMode === "radar"
                          ? "bg-stone-800 text-white shadow-sm"
                          : "text-stone-500 hover:text-stone-800"
                      }`}
                    >
                      <Compass className="w-3.5 h-3.5" />
                      Radar
                    </button>
                    <button
                      onClick={() => handleToggleMapMode("osm")}
                      className={`flex-1 py-1.5 text-center rounded-lg text-[9px] font-sans font-black uppercase tracking-wider transition-all duration-200 cursor-pointer flex items-center justify-center gap-1 ${
                        mapMode === "osm"
                          ? "bg-emerald-700 text-white shadow-sm"
                          : "text-stone-500 hover:text-stone-800"
                      }`}
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      Keyless Map
                    </button>
                  </div>

                  {mapMode === "osm" ? (
                    <div className="w-full h-[320px] rounded-2xl overflow-hidden border-2 border-stone-800 shadow-md relative my-4">
                      <LeafletMap
                        activeHotelsList={activeHotelsList}
                        selectedHotel={selectedHotel}
                        setSelectedHotel={setSelectedHotel}
                        userCoords={userCoords}
                        isUsingDefaultLocation={isUsingDefaultLocation}
                        isGpsLoading={isGpsLoading}
                        gpsAccuracy={gpsAccuracy}
                        handleMapClick={handleMapClick}
                        handleRequestGPS={handleRequestGPS}
                        isDark={isDark}
                        playTink={playTink}
                      />
                    </div>
                  ) : (
                    /* Show original SVG Compass Radar */
                    <div className="relative w-full max-w-[250px] aspect-square rounded-full flex items-center justify-center my-6 overflow-visible">
                      <svg 
                        viewBox="0 0 230 210" 
                        className="w-full h-full overflow-visible relative z-10 select-none touch-none touch-callout-none cursor-crosshair"
                        onPointerDown={startPress}
                        onPointerUp={endPress}
                        onPointerLeave={endPress}
                        onPointerMove={movePress}
                      >
                        {/* Concentric rings */}
                        <circle cx="115" cy="105" r="95" fill="none" stroke="#E5DEC1" strokeWidth="1" strokeDasharray="4 4" />
                        <circle cx="115" cy="105" r="66" fill="none" stroke="#D1C8A5" strokeWidth="1" />
                        <circle cx="115" cy="105" r="33" fill="none" stroke="#E5DEC1" strokeWidth="1" strokeDasharray="2 2" />
                        
                        {/* Grid cross lines */}
                        <line x1="15" y1="105" x2="215" y2="105" stroke="#D1C8A5" strokeWidth="0.8" strokeDasharray="1 3" />
                        <line x1="115" y1="10" x2="115" y2="200" stroke="#D1C8A5" strokeWidth="0.8" strokeDasharray="1 3" />

                        {/* Compass bearings */}
                        <text x="115" y="14" textAnchor="middle" className="fill-stone-900 font-sans text-[9px] font-black">N</text>
                        <text x="115" y="202" textAnchor="middle" className="fill-stone-400 font-sans text-[8.5px] font-black">S</text>
                        <text x="214" y="108" textAnchor="middle" className="fill-stone-400 font-sans text-[8.5px] font-black">E</text>
                        <text x="15" y="108" textAnchor="middle" className="fill-stone-400 font-sans text-[8.5px] font-black">W</text>

                        {/* Continuous glowing sonar arm */}
                        <motion.line
                          x1="115"
                          y1="105"
                          x2="210"
                          y2="105"
                          stroke={pureVegOnly ? "#10B981" : "#D44D27"}
                          strokeWidth="1.5"
                          strokeOpacity="0.25"
                          className="origin-[115px_105px]"
                          animate={{ rotate: 360 }}
                          transition={{ repeat: Infinity, duration: 6, ease: "linear" }}
                        />

                        {/* Center Beacon (Mysore Palace coordinates) */}
                        <g transform="translate(115, 105)">
                          <circle r="7.5" fill={pureVegOnly ? "#10B981" : "#D44D27"} fillOpacity="0.1" className="animate-ping" />
                          <circle r="4.5" fill={pureVegOnly ? "#059669" : "#D44D27"} stroke="white" strokeWidth="1.5" />
                        </g>

                        {/* Plotter Points */}
                        {radarPoints.map((item) => {
                          const isFocused = selectedHotel && selectedHotel.id === item.hotel.id;
                          return (
                            <g 
                              key={item.hotel.id}
                              className="cursor-pointer"
                              onClick={() => {
                                playTink();
                                setSelectedHotel(item.hotel);
                              }}
                            >
                              {isFocused ? (
                                <>
                                  <circle cx={item.px} cy={item.py} r="11" fill={item.hotel.isVeg ? "#059669" : "#D44D27"} fillOpacity="0.15" />
                                  <circle cx={item.px} cy={item.py} r="8" fill="none" stroke={item.hotel.isVeg ? "#059669" : "#D44D27"} strokeWidth="1.5" className="animate-pulse" />
                                  <circle cx={item.px} cy={item.py} r="4" fill={item.hotel.isVeg ? "#10B981" : "#D44D27"} />
                                </>
                              ) : (
                                <>
                                  <circle cx={item.px} cy={item.py} r="6" fill="white" stroke={item.hotel.isVeg ? "#059669" : "#D44D27"} strokeWidth="1.5" />
                                  <circle cx={item.px} cy={item.py} r="2.5" fill={item.hotel.isVeg ? "#10B981" : "#D44D27"} />
                                </>
                              )}

                              {/* Relative angle tag text */}
                              <g transform={`translate(${item.px + 7}, ${item.py + 4})`}>
                                <rect x="-1.5" y="-7" width="46" height="9" fill="white" fillOpacity="0.8" rx="2" stroke="#E5DEC1" strokeWidth="0.5" />
                                <text 
                                  className={`font-sans text-[7.5px] tracking-tight select-none ${
                                    isFocused 
                                      ? (item.hotel.isVeg ? "fill-emerald-800 font-extrabold" : "fill-[#D44D27] font-extrabold") 
                                      : "fill-stone-600 font-medium"
                                  }`}
                                >
                                  {item.hotel.name.split(" ")[0]} ({getAngleBearing(item.rawDx, item.rawDy)})
                                </text>
                              </g>
                            </g>
                          );
                        })}
                      </svg>

                      <div className="absolute inset-0 border border-stone-200/60 rounded-full pointer-events-none"></div>
                    </div>
                  )}

                  {/* Distance specs footer info */}
                  <div className="w-full text-center border-t border-stone-100 pt-3">
                    {gpsError ? (
                      <span className="text-[9.5px] font-mono text-amber-700 flex items-center justify-center gap-1 font-bold">
                        <AlertCircle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                        {gpsError}
                      </span>
                    ) : (
                      <div className="flex flex-col gap-1.5">
                        <div className="flex justify-between items-center text-[9px] font-mono text-stone-500">
                          <span>Palace Base: <strong className="text-stone-800 font-black">Synced</strong></span>
                          <span>|</span>
                          <span>Centroid Area: <strong className="text-[#D44D27] font-black">Majjige Chowk</strong></span>
                        </div>
                        <div className="pt-1 text-center">
                          <span className="text-stone-700 text-[8.5px] font-bold font-sans border border-stone-200 bg-stone-50 px-2.5 py-1 rounded-lg inline-flex items-center gap-1 select-none">
                            🗺️ {hasValidKey ? "Click directly anywhere on the map to drop a custom pin!" : "Unlock Google Map to drop manual spot pins on the grid."}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* 1.5 SAVED HERITAGE FAVORITES */}
                <div className="bg-white rounded-[24px] border border-stone-300 p-4 shadow-sm space-y-3.5 select-none animate-fade-in mb-4">
                  <div className="flex justify-between items-center">
                    <span className="font-serif text-[11px] font-black text-stone-800 flex items-center gap-1.5 uppercase tracking-wider">
                      <Heart className="w-4 h-4 text-red-500 fill-red-500 animate-pulse" />
                      Saved Heritage Favorites ({favorites.length})
                    </span>
                    {favorites.length > 0 && (
                      <button
                        onClick={() => {
                          playTink();
                          setShowFavoritesOnly(!showFavoritesOnly);
                        }}
                        className={`text-[8.5px] font-sans font-black uppercase tracking-widest px-2.5 py-1 rounded-md transition-all border ${
                          showFavoritesOnly
                            ? "bg-red-500 border-red-650 text-white shadow-xs"
                            : "bg-[#FAF8F5] border-stone-250 text-stone-600 hover:border-stone-400"
                        }`}
                      >
                        {showFavoritesOnly ? "Showing Favorites ✓" : "Filter Favorites"}
                      </button>
                    )}
                  </div>

                  {favorites.length === 0 ? (
                    <p className="text-[9.5px] text-stone-450 italic px-1 leading-normal">
                      No bookmarks saved yet. Tap the 💖 symbol on the heritage hotel spotlight details card below to pin your favorite culinary spots here!
                    </p>
                  ) : (
                    <div className="flex gap-2 overflow-x-auto pb-1.5 scrollbar-none">
                      {mergedHotels.filter(h => favorites.includes(h.id)).map(hotel => {
                        const isSelected = selectedHotel && selectedHotel.id === hotel.id;
                        return (
                          <button
                            key={hotel.id}
                            onClick={() => {
                              playTink();
                              setSelectedHotel(hotel);
                            }}
                            className={`px-3 py-1.5 rounded-xl text-[10px] font-sans font-black flex items-center gap-1.5 shrink-0 transition-all border ${
                              isSelected
                                ? "bg-stone-900 border-stone-950 text-amber-200 shadow-sm"
                                : "bg-[#FAF8F5] border-stone-250 text-stone-700 hover:border-stone-350"
                            }`}
                          >
                            <span className="text-[9.5px]">{hotel.isVeg ? "🌿" : "🍗"}</span>
                            {hotel.name}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Micro food collage preview embedded directly here on Dashboard screen */}
                  <div className="pt-2 border-t border-stone-150">
                    <FoodCollageBanner activeCategory={activeCategory} isDark={isDark} />
                  </div>
                </div>

                {/* 2. CAT REGISTRY SEARCH & CATEGORIES */}
                <div id="directory-controls" className={`bg-white rounded-[24px] border ${isVoiceListening ? "border-amber-400 ring-4 ring-amber-50 animate-pulse-slow" : "border-stone-300"} p-4 shadow-sm space-y-4 transition-all duration-500`}>
                  <div className="relative">
                    {isVoiceListening && (
                      <div className="absolute -top-7 left-2 bg-amber-500 text-white text-[8px] font-black px-2 py-0.5 rounded-full uppercase tracking-widest flex items-center gap-1 shadow-sm z-10">
                        <span className="w-1 h-1 bg-white rounded-full animate-ping" />
                        Listening Live
                      </div>
                    )}
                    {voiceError && (
                      <div className="absolute -top-7 left-2 bg-red-600 text-white text-[8px] font-black px-2 py-0.5 rounded-full uppercase tracking-widest flex items-center gap-1 shadow-sm z-10">
                        <AlertTriangle className="w-2.5 h-2.5" />
                        {voiceError}
                      </div>
                    )}
                    <Search className={`absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 shrink-0 transition-colors ${isVoiceListening ? "text-amber-500" : "text-stone-400"}`} />
                    <input 
                      type="text" 
                      placeholder="Filter by recipe: Mysuru Masala, idli, biryani, mutton..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-10 pr-12 py-3 rounded-xl bg-[#FAF8F5] border border-stone-250 text-xs font-sans placeholder-stone-400 focus:outline-none focus:border-[#D44D27] focus:bg-white transition-all shadow-inner"
                    />
                    
                    {/* Voice Typing Mic Symbol Trigger on Right Edge of Search Panel */}
                    <button
                      onClick={handleVoiceSearch}
                      title="Speech Search Typing (English, Kannada, or Hindi)"
                      className={`absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-xl transition-all flex items-center gap-2 group ${
                        isVoiceListening 
                          ? "bg-red-600 shadow-lg shadow-red-200/50 scale-105" 
                          : "text-stone-500 hover:bg-[#F5EFE4] hover:text-[#D44D27]"
                      }`}
                    >
                      {isVoiceListening && (
                        <span className="text-[8px] font-black uppercase tracking-tighter text-white animate-pulse pl-1">
                          Listening
                        </span>
                      )}
                      <Mic className={`w-4 h-4 ${isVoiceListening ? "text-white animate-bounce" : "group-hover:scale-110 transition-transform"}`} />
                      
                      {isVoiceListening && (
                        <div className="absolute -inset-1 rounded-xl border border-red-400 animate-ping opacity-25" />
                      )}
                    </button>
                  </div>

                  {/* Suggested specialties & chief recipes from uploaded hotels */}
                  {suggestedRecipes.length > 0 && (
                    <div className="space-y-1.5 pt-1 border-t border-dashed border-stone-200 dark:border-stone-800">
                      <div className="flex items-center justify-between px-1">
                        <span className="font-sans text-[9px] font-black tracking-widest text-[#D44D27] dark:text-amber-400 uppercase">
                          👨‍🍳 {customHotels.length > 0 ? "Uploaded Chef's Specialties" : "Chef's Specialties"}
                        </span>
                        <span className="text-[8px] font-mono text-stone-400 uppercase tracking-tighter">
                          {suggestedRecipes.length} premium options
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 select-none">
                        {suggestedRecipes.map((item) => {
                          const isSelected = searchQuery.toLowerCase() === item.toLowerCase();
                          return (
                            <button
                              key={item}
                              onClick={() => {
                                playTink();
                                setSearchQuery(isSelected ? "" : item);
                              }}
                              className={`px-2.5 py-1.5 rounded-xl text-[9px] font-sans font-bold tracking-tight transition-all border flex items-center gap-1.5 cursor-pointer ${
                                isSelected
                                  ? "bg-[#D44D27] border-[#D44D27] text-white shadow-xs"
                                  : "bg-[#FAF8F5] dark:bg-stone-850 hover:bg-[#FDF9F3] dark:hover:bg-stone-800 border-stone-250 dark:border-stone-750 text-stone-700 dark:text-stone-300 hover:border-amber-400"
                              }`}
                            >
                              <span className="text-[10px]">✨</span>
                              <span className="truncate">{item}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}


                </div>

                {/* 3. DIRECTORY CATALOGUE (STYLISH CARD BOXES) */}
                <motion.div
                  key={activeCategory}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-3 max-h-[290px] overflow-y-auto pr-1 select-none scrollbar-stone scroll-smooth"
                >
                  <div className="flex justify-between items-center pl-1 select-none">
                    <span className="font-sans text-[9px] text-stone-400 font-extrabold tracking-[0.2em] block">
                      VINTAGE VESSEL CATALOGUE ({filteredHotels.length} FOUND)
                    </span>
                    <span className="font-mono text-[9px] text-stone-400">INDEXED ROW</span>
                  </div>

          {showFavoritesOnly && filteredHotels.length > 0 && (
            <div className="flex justify-center mb-6">
              <button
                onClick={() => { playTink(); setShowFavoritesOnly(false); }}
                className="px-5 py-2.5 bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-2 hover:bg-stone-200 dark:hover:bg-stone-700 transition-all cursor-pointer shadow-sm active:scale-95 group"
              >
                <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-1 transition-transform" />
                Return to Full Ledger
              </button>
            </div>
          )}

          {filteredHotels.length === 0 ? (
                    <div className="bg-white py-12 rounded-2xl border-2 border-dashed border-stone-300 text-center px-6 flex flex-col items-center gap-4 relative overflow-hidden">
                      {isOutOfScope && (
                        <div className="absolute top-2 right-2 bg-amber-100 text-amber-700 px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-tighter">Heritage Guard</div>
                      )}
                      
                      <div className="w-12 h-12 bg-stone-50 rounded-full flex items-center justify-center opacity-40">
                         {isOutOfScope ? <AlertTriangle className="w-6 h-6 text-amber-600" /> : <Search className="w-6 h-6 text-stone-400" />}
                      </div>
                      
                      <div className="space-y-1">
                        <p className="text-[12px] font-black text-stone-800 uppercase tracking-tight">
                          {isOutOfScope ? "Modern Territory Detected" : isGibberish ? "Ancestral Confusion" : "No Match Found"}
                        </p>
                        <p className="text-[10px] font-serif italic text-stone-500 max-w-[240px] leading-relaxed">
                          {isOutOfScope 
                            ? "Child, leave those foreign fast foods to the mall. Stick to the traditional fires of Mysuru." 
                            : isGibberish
                            ? "Speak clearly, little one. Grandpa's ears aren't what they used to be—ensure you use real names."
                            : showFavoritesOnly 
                              ? "You haven't saved any culinary favorites matching this section yet." 
                              : "No vintage spot matches searching terms within active dietary boundaries."}
                        </p>
                      </div>

                      <button
                        onClick={() => {
                          playTink();
                          setSearchQuery("");
                          setSelectedCategory("all");
                          setShowFavoritesOnly(false);
                        }}
                        className="px-5 py-2.5 bg-stone-900 text-amber-200 rounded-full text-[9px] font-black uppercase tracking-widest hover:scale-105 active:scale-95 transition-all shadow-md cursor-pointer mt-2"
                      >
                        Reset All Filters and Show Registry
                      </button>
                    </div>
                  ) : (
                    filteredHotels.map((hotel) => {
                      const isSelected = selectedHotel && selectedHotel.id === hotel.id;
                      const dKm = calculateDistance(centerPosition.lat, centerPosition.lng, hotel.lat, hotel.lng);
                      return (
                        <div
                          key={hotel.id}
                          onClick={() => {
                            playTink();
                            setSelectedHotel(hotel);
                          }}
                          className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex justify-between items-center ${
                            isSelected 
                              ? (hotel.isVeg ? "bg-emerald-50/50 border-emerald-600 shadow-md ring-1 ring-emerald-500/20" : "bg-orange-50/50 border-[#D44D27] shadow-md ring-1 ring-[#D44D27]/10") 
                              : "bg-white border-stone-250 hover:border-stone-400 hover:shadow-xs"
                          }`}
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5 select-none text-[9.5px]">
                              <span className={`w-1.5 h-1.5 rounded-full ${hotel.isVeg ? "bg-emerald-500" : "bg-red-500"}`}></span>
                              <span className="font-serif italic font-semibold text-stone-500">Row {hotel.yearEstablished}</span>
                              <span className={`text-[7.5px] font-sans font-black uppercase tracking-widest px-1.5 py-0.2 rounded-sm ${
                                hotel.isVeg ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"
                              }`}>
                                {hotel.isVeg ? "SATVIK VEG" : "MILITARY NON-VEG"}
                              </span>
                            </div>
                            <h4 className="font-serif text-sm font-extrabold text-stone-900 leading-none">{hotel.name}</h4>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="font-mono text-[9.5px] font-bold text-stone-500 block">{dKm.toFixed(2)} km</span>
                            <span className="text-[7.5px] font-sans font-black uppercase tracking-wider text-[#D44D27] flex items-center justify-end gap-0.5 mt-0.5">
                              {isUsingDefaultLocation ? "Palace Lock" : "GPS Lock"} <ChevronRight className="w-2.5 h-2.5" />
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </motion.div>

              </div>

              {/* ---- COLUMN MIDDLE: MATCH RECOMMENDATION QUIZ GAME (col-span-4 on desktop) --- */}
              <div className={`col-span-12 lg:col-span-7 xl:col-span-4 space-y-6 ${activeTab !== "matcher_quiz" && "hidden xl:block"}`}>
                
                {/* GRANDPA'S ROYAL TASTE FINDER GAME DESIGN */}
                <div className="bg-white rounded-[30px] border-2 border-stone-800 p-5.5 shadow-sm relative overflow-hidden flex flex-col justify-between min-h-[460px]">
                  {/* Decorative stamp stamp */}
                  <div className="absolute top-3.5 right-3.5 w-10 h-10 opacity-10 bg-amber-600 rounded-full flex items-center justify-center font-bold text-xs transform rotate-12 select-none border-4 border-dashed border-red-900 z-10 pointer-events-none">MYSORE</div>
                  
                  <div>
                    {/* Header line */}
                    <div className="border-b border-stone-200 pb-3 mb-4 select-none">
                      <span className="font-sans text-[8.5px] font-black tracking-[0.22em] text-[#D44D27] uppercase block">
                        CRAVING RESOLUTION PROTOCOL
                      </span>
                      <h3 className="font-serif text-lg text-stone-900 italic font-bold">
                        Grandpa's Royal Taste Finder
                      </h3>
                      <p className="text-[10px] text-stone-500 leading-normal font-sans mt-0.5">
                        Answer three simple grandfatherly food-philosophy questions to calculate your matching centennial culinary joint.
                      </p>
                    </div>

                    {/* Step questions structure */}
                    <div className="pt-2 min-h-[220px]">
                      <AnimatePresence mode="wait">
                        {quizStep === 0 && (
                          <motion.div 
                            key="step0"
                            initial={{ opacity: 0, x: 10 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -10 }}
                            className="space-y-3.5"
                          >
                            <span className="font-mono text-[10px] uppercase font-bold text-stone-400 block">QUESTION 01 oF 03</span>
                            <h4 className="font-serif text-md text-stone-900 leading-snug">
                              "Tell me my child, what sort of heavy flavor profile is your soul screaming for right now?"
                            </h4>
                            
                            <div className="grid grid-cols-1 gap-2 pt-2 text-left">
                              <button 
                                onClick={() => handleAnswerQuiz("foodVibe", "buttery")}
                                className="w-full text-left p-3.5 bg-stone-50 hover:bg-stone-100 rounded-xl border border-stone-250 text-xs font-sans font-bold transition-colors cursor-pointer"
                              >
                                🥞 Buttery & Roasty (Mylari benne sagu dosa style)
                              </button>
                              <button 
                                onClick={() => handleAnswerQuiz("foodVibe", "spicy")}
                                className="w-full text-left p-3.5 bg-stone-50 hover:bg-stone-100 rounded-xl border border-stone-250 text-xs font-sans font-bold transition-colors cursor-pointer"
                              >
                                🍛 Rich Spiced woodfire (Fiery military pulao or RRR pepper meat style)
                              </button>
                              <button 
                                onClick={() => handleAnswerQuiz("foodVibe", "sweet")}
                                className="w-full text-left p-3.5 bg-stone-50 hover:bg-stone-100 rounded-xl border border-stone-250 text-xs font-sans font-bold transition-colors cursor-pointer"
                              >
                                🍨 Royal Wadlyar Melts (Warm crystalline pure ghee Mysore Pak)
                              </button>
                            </div>
                          </motion.div>
                        )}

                        {quizStep === 1 && (
                          <motion.div 
                            key="step1"
                            initial={{ opacity: 0, x: 10 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -10 }}
                            className="space-y-3.5"
                          >
                            <span className="font-mono text-[10px] uppercase font-bold text-stone-400 block">QUESTION 02 oF 03</span>
                            <h4 className="font-serif text-md text-stone-900 leading-snug">
                              "And what about your dietary ritual limits for this specific outing?"
                            </h4>
                            
                            <div className="grid grid-cols-1 gap-2 pt-2 text-left">
                              <button 
                                onClick={() => handleAnswerQuiz("dietPref", "pureVeg")}
                                className="w-full text-left p-3.5 bg-[#F3FAF5] hover:bg-emerald-50 rounded-xl border border-emerald-300 text-xs font-sans font-bold transition-colors text-emerald-900 cursor-pointer"
                              >
                                🌿 Strictly Pure Veg (Sattvik grains & traditional coffee)
                              </button>
                              <button 
                                onClick={() => handleAnswerQuiz("dietPref", "any")}
                                className="w-full text-left p-3.5 bg-stone-50 hover:bg-stone-100 rounded-xl border border-stone-250 text-xs font-sans font-bold transition-colors cursor-pointer"
                              >
                                🥩 Complete scope (Open to highly legendary military mutton thalis)
                              </button>
                            </div>
                          </motion.div>
                        )}

                        {quizStep === 2 && (
                          <motion.div 
                            key="step2"
                            initial={{ opacity: 0, x: 10 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -10 }}
                            className="space-y-3.5"
                          >
                            <span className="font-mono text-[10px] uppercase font-bold text-stone-400 block">QUESTION 03 oF 03</span>
                            <h4 className="font-serif text-md text-stone-900 leading-snug">
                              "How do you prefer the dining canvas environment to be framed?"
                            </h4>
                            
                            <div className="grid grid-cols-1 gap-2 pt-2 text-left">
                              <button 
                                onClick={() => handleAnswerQuiz("setting", "street")}
                                className="w-full text-left p-3.5 bg-stone-50 hover:bg-stone-100 rounded-xl border border-stone-250 text-xs font-sans font-bold transition-colors cursor-pointer"
                              >
                                🪵 Simple, humble benches (Narrow doorways with hand-painted sign boards)
                              </button>
                              <button 
                                onClick={() => handleAnswerQuiz("setting", "thali")}
                                className="w-full text-left p-3.5 bg-stone-50 hover:bg-stone-100 rounded-xl border border-stone-250 text-xs font-sans font-bold transition-colors cursor-pointer"
                              >
                                🍁 Royal Thali (Meticulous full meals served on a clean banana leaf)
                              </button>
                            </div>
                          </motion.div>
                        )}

                        {quizStep === 3 && quizRecommendation && (
                          <motion.div 
                            key="step3"
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="space-y-4 text-center pb-2"
                          >
                            <div className="w-11 h-11 rounded-full bg-emerald-100 flex items-center justify-center mx-auto text-emerald-800 border border-emerald-300 shadow-sm animate-bounce">
                              <CheckCircle2 className="w-5.5 h-5.5" />
                            </div>
                            
                            <div>
                              <span className="font-mono text-[8.5px] uppercase tracking-widest text-[#D44D27] block font-black">YOUR PROPHETIC MATCH IS RECIEVED!</span>
                              <h4 className="font-serif text-xl font-bold text-stone-900 leading-tight mt-1.5">{quizRecommendation.name}</h4>
                              <p className="text-xs text-stone-500 italic mt-1 font-serif leading-relaxed">
                                "A choice of gold value, my child. Locals have gathered here for over {new Date().getFullYear() - quizRecommendation.yearEstablished} years for this exact signature flavor: '{quizRecommendation.signatureDish}'."
                              </p>
                            </div>

                            <div className="bg-stone-50 border border-stone-200 p-3.5 rounded-2xl flex items-center justify-between gap-3 text-left">
                              <div className="space-y-0.5">
                                <span className="font-mono text-[8.5px] text-stone-400 block">ESTABLISHED TIME</span>
                                <span className="font-serif text-sm font-extrabold text-stone-800 italic">Estd {quizRecommendation.yearEstablished} • {quizRecommendation.isVeg ? "Veg" : "Non-Veg"}</span>
                              </div>
                              <button
                                onClick={() => {
                                  playTink();
                                  setSelectedHotel(quizRecommendation);
                                  setActiveTab("compass_radar");
                                }}
                                className="bg-stone-900 text-white font-sans text-[8.5px] font-black uppercase tracking-wider px-3.5 py-2.5 rounded-lg border border-black hover:bg-[#D44D27] transition-all cursor-pointer"
                              >
                                View on Map
                              </button>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>

                  {/* Reset/Control triggers bottom bar */}
                  <div className="border-t border-stone-200 pt-3 flex justify-between items-center text-[10px] select-none">
                    <span className="font-mono text-[#D44D27] font-extrabold uppercase">
                      {quizStep < 3 ? `PROGRESS STAGE: ${quizStep + 1} / 3` : "COMPLETE"}
                    </span>
                    <button
                      onClick={handleResetQuiz}
                      className="text-stone-500 hover:text-stone-800 hover:underline flex items-center gap-1 font-sans font-bold cursor-pointer"
                    >
                      <Undo2 className="w-3 h-3 text-[#D44D27]" /> Reset Finder
                    </button>
                  </div>

                </div>

                {/* DYNAMIC ATMOSPHERIC DESCRIPTION METRIC CARD */}
                <div className="bg-[#FAF8F5] rounded-[24px] border border-stone-300 p-4.5 space-y-3 shadow-xs">
                  <div className="flex justify-between items-center select-none pb-2 border-b border-stone-200/50">
                    <span className="font-sans text-[8.5px] text-stone-400 font-extrabold tracking-[0.18em]">
                      MYSURU ATMOSPHERE BAROMETER
                    </span>
                    <span className="font-mono text-[8px] uppercase tracking-wide px-2 py-0.5 bg-amber-100 text-amber-900 border border-amber-300 rounded-md font-bold">
                      {simulatedTime}
                    </span>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-xl bg-white border border-stone-250 flex items-center justify-center shrink-0 shadow-sm">
                      {(() => {
                        const VibeIcon = timeVibe.icon;
                        return <VibeIcon className={`w-5 h-5 ${timeVibe.color}`} />;
                      })()}
                    </div>
                    <div>
                      <h4 className="font-serif text-sm font-black text-stone-900 leading-snug">
                        {timeVibe.title}
                      </h4>
                      <p className="text-[11px] text-stone-500 leading-relaxed font-sans mt-0.5">
                        {timeVibe.description}
                      </p>
                    </div>
                  </div>
                </div>

              </div>
              
              {/* ---- COLUMN RIGHT: SPOTLIGHT DOSSIER DETAIL BLOCK (col-span-7 on standard, col-span-5 on widescreen) ---- */}
              <div className={`col-span-12 lg:col-span-7 xl:col-span-5 lg:block space-y-6 ${activeTab !== "compass_radar" && "hidden lg:block animate-fade-in"}`}>
                
                {/* INTERACTIVE CENSUS SPOTLIGHT CARD */}
                <AnimatePresence mode="wait">
                  {selectedHotel ? (
                    <motion.div
                      key={selectedHotel.id}
                      initial={{ x: 30, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      exit={{ x: -20, opacity: 0 }}
                      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                      className="bg-white rounded-[32px] border-2 border-stone-800 shadow-[0_12px_45px_rgba(28,22,14,0.04)] overflow-hidden relative flex flex-col pt-0"
                    >
                  
                  {/* Visual photograph segment mimicking hand-painted boards */}
                  <div className="relative aspect-[1.65] overflow-hidden bg-stone-100 border-b-2 border-stone-800">
                    <div className="absolute inset-3 border border-dashed border-stone-400/40 pointer-events-none z-10 rounded-2xl"></div>
                    
                    {selectedHotel.foodImageUrl || getHotelImage(selectedHotel) ? (
                      <img 
                        src={selectedHotel.foodImageUrl || getHotelImage(selectedHotel) || ""} 
                        alt={`${selectedHotel.name} specialty`} 
                        className="w-full h-full object-cover z-0 transition-transform duration-700 hover:scale-110"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-stone-200 text-stone-500 font-serif italic text-xs">
                        No food image available
                      </div>
                    )}

                    {/* Small overlay for the Verified Signboard if available */}
                    {IMAGES[selectedHotel.imageKey] && (
                      <div className="absolute bottom-4 left-4 z-30 group">
                        <div className="relative">
                          <img 
                            src={IMAGES[selectedHotel.imageKey]} 
                            alt="Verified signboard" 
                            className="w-14 h-14 object-cover rounded-full border-2 border-stone-900 shadow-lg cursor-help transition-all group-hover:scale-150 group-hover:z-50 origin-bottom-left"
                          />
                          <div className="absolute -top-1 -right-1 bg-amber-400 text-stone-900 p-0.5 rounded-full border border-stone-900 shadow-sm">
                            <CheckCircle2 className="w-3 h-3" />
                          </div>
                        </div>
                        <div className="hidden group-hover:block absolute bottom-full left-0 mb-2 bg-stone-900 text-white text-[9px] font-black uppercase tracking-tighter px-2 py-1 rounded border border-white/20 whitespace-nowrap shadow-2xl">
                          Verified Heritage Entry
                        </div>
                      </div>
                    )}

                    {/* Left category badge highlighting dietary standard strictly */}
                    <div className="absolute top-4 left-4 z-20 flex gap-1.5 items-center select-none">
                      <span className={`font-sans text-[8.5px] font-black uppercase tracking-widest px-3 py-1.5 rounded-lg shadow-md border text-white ${
                        selectedHotel.isVeg 
                          ? "bg-emerald-800 border-emerald-900 shadow-emerald-950/25" 
                          : "bg-red-800 border-red-900 shadow-red-950/25"
                      }`}>
                        {selectedHotel.isVeg ? "🌱 100% PURE SATVIK VEGETARIAN" : "🥩 AUTHENTIC WOOD-FIRED NON-VEG"}
                      </span>
                    </div>

                    {/* Estd Banner */}
                    <div className="absolute top-4 right-4 z-20 bg-stone-900 border border-black text-amber-200 font-mono text-[9px] uppercase font-black tracking-widest px-3 py-1.5 rounded-lg shadow-md select-none">
                      ESTD {selectedHotel.yearEstablished}
                    </div>

                    {/* Floating Add to Favorites Heart Icon Button */}
                    <button
                      onClick={() => toggleFavorite(selectedHotel.id)}
                      className={`absolute bottom-4 right-4 z-25 p-2.5 rounded-full shadow-lg border-2 transition-all hover:scale-110 active:scale-90 cursor-pointer flex items-center justify-center ${
                        favorites.includes(selectedHotel.id)
                          ? "bg-red-500 text-white border-red-600 animate-bounce-soft"
                          : "bg-white/95 text-stone-500 hover:text-red-500 border-stone-250 hover:bg-white"
                      }`}
                      style={{ backgroundColor: favorites.includes(selectedHotel.id) ? "#EF4444" : "", borderColor: favorites.includes(selectedHotel.id) ? "#DC2626" : "", color: favorites.includes(selectedHotel.id) ? "#FFFFFF" : "" }}
                      title={favorites.includes(selectedHotel.id) ? "Remove from Favorites" : "Bookmark as Favorite"}
                    >
                      <Heart className={`w-4 h-4 ${favorites.includes(selectedHotel.id) ? "fill-white text-white" : ""}`} />
                    </button>

                    {/* Bottom overlay card info banner */}
                    <div className="absolute bottom-0 inset-x-0 h-16 bg-gradient-to-t from-black/80 to-transparent flex items-end p-4">
                      <span className="font-serif italic text-white text-xs tracking-medium font-semibold">
                        Signature Dish Focus: <strong className="text-amber-200 font-black">"{selectedHotel.signatureDish}"</strong>
                      </span>
                    </div>
                  </div>

                  {/* Core detail dossier text */}
                  <div className="p-6 space-y-4">
                    <div className="flex justify-between items-start gap-4">
                      <div>
                        <div className="flex items-center gap-1.5 mb-1.5 select-none font-semibold">
                          <Compass className={`w-3.5 h-3.5 ${selectedHotel.isVeg ? "text-emerald-600" : "text-[#D44D27]"}`} />
                          <span className="text-[10px] font-sans text-stone-400 uppercase tracking-widest leading-none block">
                            MYSORE ROAD REGISTRY FILE #{selectedHotel.id.toUpperCase()}
                          </span>
                        </div>
                        <h2 className="text-2xl font-black text-stone-900 font-serif leading-tight">
                          {selectedHotel.name}
                        </h2>
                        <span className="text-[11px] font-sans font-bold text-stone-500 uppercase tracking-wider block mt-1">
                          📍 Landmark Location: {selectedHotel.landmark}
                        </span>
                      </div>

                      {/* Tactile distance badge */}
                      <div className="bg-[#FAF7F0] border border-stone-800/25 rounded-2xl p-2 px-3 text-center shrink-0">
                        <span className="font-mono text-xs font-black text-stone-800 block">
                          {calculateDistance(centerPosition.lat, centerPosition.lng, selectedHotel.lat, selectedHotel.lng).toFixed(2)} KM
                        </span>
                        <span className="text-[7.5px] font-sans font-black tracking-widest text-[#D44D27] uppercase mt-0.5 block">
                          {isUsingDefaultLocation ? "FROM PALACE" : "FROM YOUR GPS"}
                        </span>
                      </div>
                    </div>

                    {/* GRANDPA'S VERDICT EXCLUSIVE DESIGN BOX */}
                    <div className="bg-[#FAF8F5] p-4.5 rounded-2xl border-l-[4px] border-stone-800 space-y-3 relative">
                      
                      {/* Sub-header inside dossier advice */}
                      <div className="flex justify-between items-center bg-white p-2 rounded-xl border border-stone-200/80 shadow-xs select-none">
                        <div className="flex flex-col gap-0.5">
                          <span className="text-[8.5px] font-sans font-black text-[#D44D27] uppercase tracking-widest italic flex items-center gap-1 leading-none">
                            <Sparkles className="w-3.5 h-3.5 text-[#D44D27] shrink-0" /> GRANDPA'S VERDICT
                          </span>
                          <span className="text-[7.5px] font-mono uppercase tracking-[0.1em] text-stone-400 font-extrabold flex items-center gap-1">
                            <span className={`w-1 h-1 rounded-full ${verdictSource === 'live' ? 'bg-emerald-500 animate-pulse' : 'bg-[#D44D27]'}`} />
                            {verdictSource === "live" ? "Live Historical AI Mode" : "Static Legacy Archive Mode"}
                          </span>
                        </div>

                        {/* Dropdown/Switch simulation time selector inside spotlight card */}
                        <div className="flex items-center gap-1 bg-stone-50 border border-stone-200 p-1 px-2 rounded-lg">
                          <Clock className="w-3 h-3 text-stone-500 shrink-0" />
                          <button 
                            onClick={() => {
                              playTink();
                              setIsSimulatingTime(!isSimulatingTime);
                            }}
                            className="text-[9px] font-sans font-black text-stone-800 uppercase tracking-widest hover:underline flex items-center gap-0.5 cursor-pointer"
                          >
                            {simulatedTime}
                          </button>
                        </div>
                      </div>

                      {/* Dropdown time selectors */}
                      {isSimulatingTime && (
                        <motion.div 
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: "auto", height: "auto" }}
                          className="bg-white border border-stone-250 rounded-xl p-3 grid grid-cols-4 gap-1.5 shadow-sm"
                        >
                          {[
                            { label: "🌅 Breakfast", val: "8:30 AM" },
                            { label: "☀️ Lunch", val: "1:30 PM" },
                            { label: "🍵 Tea Time", val: "5:30 PM" },
                            { label: "🌙 Midnight", val: "8:30 PM" }
                          ].map((item) => (
                            <button
                              key={item.label}
                              onClick={() => {
                                playTink();
                                setSimulatedTime(item.val);
                              }}
                              className={`text-[8.5px] py-1.5 rounded-lg text-center border font-black uppercase tracking-wider transition-colors cursor-pointer ${
                                simulatedTime === item.val 
                                  ? (pureVegOnly ? "bg-emerald-700 border-emerald-800 text-white" : "bg-stone-900 border-black text-white") 
                                  : "bg-stone-50 text-stone-500 border-stone-200 hover:bg-stone-100"
                              }`}
                            >
                              {item.label}
                            </button>
                          ))}
                        </motion.div>
                      )}

                      {/* Dynamic core advice statement box */}
                      {verdictLoading ? (
                        <div className="py-2.5 flex items-center gap-2 text-stone-400 text-xs font-serif italic">
                          <RefreshCw className="w-4 h-4 animate-spin text-[#D44D27]" /> 
                          Rummaging grandpa's private culinary scrolls...
                        </div>
                      ) : (
                        <p className="text-[13px] leading-relaxed text-[#222] font-serif italic">
                          "{aiVerdict}"
                        </p>
                      )}
                    </div>

                    {/* List of Chief Recipes & Specialties */}
                    <div className="space-y-2 pt-2 border-t border-stone-100">
                      <span className="font-mono text-[8.5px] text-[#D44D27] font-black uppercase tracking-widest block leading-none select-none">
                        CHIEF RECIPES & SPECIALITIES LISTED
                      </span>
                      <div className="flex flex-wrap gap-1.5 select-none">
                        {selectedHotel.specialties.map((spec) => (
                          <span 
                            key={spec} 
                            className={`px-3 py-1 bg-stone-50 text-stone-700 border border-stone-200 rounded-full text-[9px] font-sans font-bold flex items-center gap-1`}
                          >
                            ✓ {spec}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Address details */}
                    <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200 text-[11px] text-stone-600 space-y-1">
                      <span className="font-mono text-[8.5px] text-stone-400 uppercase font-black tracking-widest select-none block">VERIFIED PHYSICAL ADDRESS</span>
                      <p className="font-sans leading-relaxed">
                        {selectedHotel.address}, {selectedHotel.landmark}
                      </p>
                    </div>

                    {/* GOOGLE INTEGRATION PORTAL FOR CROWDSOURCED ORIGINAL IMAGES & INFO */}
                    <div className="bg-[#FAF8F5] border border-stone-300 p-4 rounded-2xl space-y-2.5">
                      <div className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#D44D27] animate-pulse"></span>
                        <span className="font-mono text-[8.5px] text-[#D44D27] font-black uppercase tracking-widest block leading-none select-none">
                          🌐 GOOGLE LIVE MULTIMEDIA PORTAL
                        </span>
                      </div>
                      <p className="text-[10px] text-stone-550 leading-relaxed font-sans">
                        CORS restrictions block live Google Photos inside frames. Click below to view crowdsourced original photographs, menus, and reviews for <span className="font-serif italic font-bold text-stone-850">"{selectedHotel.name}"</span> directly on Google:
                      </p>
                      
                      <div className="grid grid-cols-3 gap-2 select-none pt-1">
                        <a 
                          href={`https://www.google.com/search?q=${encodeURIComponent(selectedHotel.name + " Mysore original food plates menu photos")}&tbm=isch`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-center gap-1.5 py-2 px-1 bg-white hover:bg-stone-50 text-stone-800 hover:text-[#D44D27] border border-stone-300 hover:border-stone-500 rounded-xl text-[9px] font-sans font-black uppercase tracking-wider transition-all duration-200 text-center shadow-xs"
                        >
                          📷 Photos
                        </a>
                        <a 
                          href={`https://www.google.com/search?q=${encodeURIComponent(selectedHotel.name + " Mysore reviews menu rating")}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-center gap-1.5 py-2 px-1 bg-white hover:bg-stone-50 text-stone-800 hover:text-[#D44D27] border border-stone-300 hover:border-stone-500 rounded-xl text-[9px] font-sans font-black uppercase tracking-wider transition-all duration-200 text-center shadow-xs"
                        >
                          📝 Reviews
                        </a>
                        <a 
                          href={selectedHotel.googleMapsLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-center gap-1.5 py-2 px-1 bg-[#D44D27] hover:bg-[#b43e1c] text-white rounded-xl text-[9px] font-sans font-black uppercase tracking-wider transition-all duration-200 text-center shadow-xs"
                        >
                          📍 Map
                        </a>
                      </div>
                    </div>

                    {/* SHARE LOCATION PORTAL */}
                    <div className={`p-4 rounded-2xl space-y-3 border ${isDark ? "bg-stone-900/60 border-stone-850" : "bg-[#FDFCFA] border-stone-250"}`}>
                      <div className="flex items-center gap-1.5">
                        <Share2 className="w-3.5 h-3.5 text-[#D44D27]" />
                        <span className="font-mono text-[8.5px] text-[#D44D27] font-black uppercase tracking-widest block leading-none select-none">
                          📤 SHARE HERITAGE GEOLOCATION
                        </span>
                      </div>
                      
                      <p className={`text-[10px] ${isDark ? "text-stone-400" : "text-stone-550"} leading-relaxed font-sans`}>
                        Share this culinary landmark via WhatsApp, Instagram stories, or native systems directly:
                      </p>
                      
                      <div className="grid grid-cols-3 gap-1.5 select-none pt-1">
                        {/* WhatsApp Share */}
                        <button
                          onClick={() => {
                            if (typeof playTink === "function") playTink();
                            const shareText = `📍 Let's go to *${selectedHotel.name}* (Established ${selectedHotel.yearEstablished}) in Mysuru! Highly recommend their legendary signature dish: *${selectedHotel.signatureDish}*.\n\nAddress: ${selectedHotel.address}, ${selectedHotel.landmark}\n\nSearch Route: https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(selectedHotel.name + ", " + selectedHotel.landmark + ", Mysuru")}`;
                            window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`, "_blank");
                          }}
                          className={`flex flex-col items-center justify-center gap-1 py-2 px-1 bg-[#25D366]/10 hover:bg-[#25D366]/20 border rounded-xl text-[9px] font-sans font-black uppercase tracking-wider transition-all duration-200 cursor-pointer ${isDark ? "border-[#25D366]/20 text-emerald-400" : "border-[#25D366]/30 text-emerald-850"}`}
                        >
                          <span className="text-[14px]">💬</span>
                          <span>WhatsApp</span>
                        </button>

                        {/* Instagram Story / Caption Copy */}
                        <button
                          onClick={() => {
                            if (typeof playTink === "function") playTink();
                            const shareText = `📍 Dining at "${selectedHotel.name}" (Est. ${selectedHotel.yearEstablished}) in Mysuru! Highly recommend their signature dish: "${selectedHotel.signatureDish}"! ✨ Found via Vintage Vessel: Heritage Food Finder 🍲 #VintageVessel #MysoreFood #HeritageDosa #MysoreCuisine #RoyalGrandpa`;
                            navigator.clipboard.writeText(shareText);
                            setCopiedTextNotification("Snap-caption copied! Paste in your dynamic Instagram Stories. 📸");
                            setTimeout(() => setCopiedTextNotification(null), 3000);
                          }}
                          className={`flex flex-col items-center justify-center gap-1 py-2 px-1 bg-[#E1306C]/10 hover:bg-[#E1306C]/20 border rounded-xl text-[9px] font-sans font-black uppercase tracking-wider transition-all duration-200 cursor-pointer ${isDark ? "border-[#E1306C]/20 text-pink-300" : "border-[#E1306C]/30 text-pink-900"}`}
                        >
                          <span className="text-[14px]">📸</span>
                          <span>Instagram</span>
                        </button>

                        {/* Native System Share / Clipboard copy fallback */}
                        <button
                          onClick={() => {
                            if (typeof playTink === "function") playTink();
                            const shareTitle = `Vintage Vessel: ${selectedHotel.name}`;
                            const shareText = `Check out this historic food spot in Mysuru: ${selectedHotel.name} (Est. ${selectedHotel.yearEstablished}), famous for ${selectedHotel.signatureDish}!`;
                            const shareUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(selectedHotel.name + ", " + selectedHotel.landmark + ", Mysuru")}`;
                            
                            if (navigator.share) {
                              navigator.share({
                                title: shareTitle,
                                text: shareText,
                                url: shareUrl
                              }).catch(() => {});
                            } else {
                              navigator.clipboard.writeText(`${shareText}\n\nSearch Route: ${shareUrl}`);
                              setCopiedTextNotification("Heritage spot link copied to clipboard! 📋");
                              setTimeout(() => setCopiedTextNotification(null), 3500);
                            }
                          }}
                          className={`flex flex-col items-center justify-center gap-1 py-1 px-1 bg-stone-100 hover:bg-stone-200 text-stone-850 border border-stone-300 rounded-xl text-[9px] font-sans font-black uppercase tracking-wider transition-all duration-200 cursor-pointer ${isDark ? "bg-stone-800 hover:bg-stone-700 text-stone-100 border-stone-600" : ""}`}
                        >
                          <span className="text-[14px]">🔗</span>
                          <span>App Share</span>
                        </button>
                      </div>
                      
                      <AnimatePresence>
                        {copiedTextNotification && (
                          <motion.div 
                            initial={{ opacity: 0, y: 5 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            className="text-[9px] text-center font-bold font-mono text-amber-700 bg-amber-50/50 p-1.5 border border-amber-200/50 rounded-lg animate-pulse"
                          >
                            {copiedTextNotification}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Navigation Trigger bottom button */}
                    <div className="pt-2 select-none">
                      <a 
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(selectedHotel.name + ", " + selectedHotel.landmark + ", Mysuru")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full bg-[#1C160E] hover:bg-[#D44D27] text-white rounded-full py-4 px-6 flex items-center justify-between shadow-lg hover:shadow-[0_12px_24px_rgba(28,22,14,0.15)] transition-all duration-300 active:scale-[0.98] cursor-pointer"
                      >
                        <span className="font-sans text-[10px] font-black uppercase tracking-[0.25em] flex items-center gap-2">
                          <Navigation className="w-4.5 h-4.5 text-amber-300 shrink-0 animate-pulse" /> ENGAGE GOOGLE GEOPLOT ROUTE
                        </span>
                        <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center shrink-0">
                          <ExternalLink className="w-3.5 h-3.5 text-white" />
                        </div>
                      </a>
                    </div>

                  </div>
                </motion.div>
                ) : (
                  <motion.div 
                    key="empty-registry"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="bg-[#FAF8F5] rounded-[32px] border-2 border-stone-300 p-8 text-center space-y-6 relative flex flex-col justify-center items-center py-16"
                  >
                    <div className="absolute inset-3 border border-dashed border-stone-250 pointer-events-none rounded-2xl"></div>
                    <div className="w-16 h-16 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 animate-pulse shadow-xs">
                      <Sparkles className="w-8 h-8 text-amber-600 shrink-0" />
                    </div>
                    <div className="space-y-2">
                      <h3 className="font-serif text-xl font-black text-stone-900 leading-tight">No Food Spots Loaded</h3>
                      <p className="text-xs text-stone-500 font-sans leading-relaxed max-w-sm mx-auto">
                        Your heritage ledger is currently empty. Click anywhere on the map to manually log a hidden culinary gem, or click the <strong>Settings</strong> button below to instantly bulk-paste or upload your custom hotels list!
                      </p>
                    </div>
                    <button
                      onClick={() => setIsSettingsOpen(true)}
                      className="px-6 py-2.5 bg-[#1C160E] hover:bg-[#D44D27] text-white text-[10px] font-black uppercase tracking-widest rounded-xl transition-all duration-200 shadow-sm cursor-pointer z-10"
                    >
                      📁 Upload Custom Hotel List
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>



              </div>

              {/* DIRECTORY LIST COMPONENT ON MOBILE */}
              <div className={`col-span-12 lg:hidden space-y-4 ${activeTab === "ledger_index" ? "" : "hidden"} animate-fade-in`}>
                <span className="font-sans text-[9px] text-[#D44D27] font-black uppercase tracking-[0.25em] block pl-1">
                  MYSURU REGISTER INDEX ({filteredHotels.length} FOUND)
                </span>

                <div className="space-y-3.5">
                  {filteredHotels.map((hotel) => {
                    const isSelected = selectedHotel && selectedHotel.id === hotel.id;
                    const dKm = calculateDistance(centerPosition.lat, centerPosition.lng, hotel.lat, hotel.lng);
                    return (
                      <div
                        key={hotel.id}
                        onClick={() => {
                          playTink();
                          setSelectedHotel(hotel);
                          setActiveTab("compass_radar"); // Return to focus
                        }}
                        className={`p-4 rounded-2xl border transition-all cursor-pointer flex justify-between items-center bg-white ${
                          isSelected 
                            ? (hotel.isVeg ? "border-emerald-600 bg-emerald-50/20" : "border-[#D44D27] bg-orange-50/20") 
                            : "border-stone-200"
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-1.5 mb-1 select-none">
                            <span className={`w-1.5 h-1.5 rounded-full ${hotel.isVeg ? "bg-emerald-500" : "bg-red-500"}`}></span>
                            <span className="font-mono text-[9px] font-semibold text-stone-400">Row {hotel.yearEstablished}</span>
                          </div>
                          <h4 className="font-serif text-md font-black text-stone-900 leading-tight">
                            {hotel.name}
                          </h4>
                          <span className="text-[10px] text-stone-500 block mt-1 font-sans font-medium">
                            📍 {hotel.landmark}
                          </span>
                        </div>

                        <div className="text-right shrink-0">
                          <span className="font-sans text-[10px] text-stone-500 block font-bold">{dKm.toFixed(2)} km</span>
                          <span className="text-[#D44D27] font-sans text-[8.5px] font-black uppercase tracking-wider flex items-center justify-end gap-0.5 mt-0.5">
                            {isUsingDefaultLocation ? "Palace Lock" : "GPS Lock"} <ChevronRight className="w-2.5 h-2.5" />
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>



            </motion.div>
          )}

        </AnimatePresence>

        {/* 7. FLOATING BACK TO TOP BUTTON */}
        <AnimatePresence>
          {screen === "dashboard" && showBackToTop && (
            <motion.button
              initial={{ opacity: 0, scale: 0.5, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.5, y: 20 }}
              onClick={() => { playTink(); scrollToFilters(); }}
              className={`fixed bottom-8 right-8 z-[300] p-4 rounded-full shadow-2xl border-2 transition-all cursor-pointer group ${
                pureVegOnly 
                  ? "bg-emerald-600 border-emerald-500 text-white hover:bg-emerald-700" 
                  : "bg-stone-900 border-stone-800 text-amber-100 hover:bg-black"
              }`}
              title="Return to Filters"
            >
              <ArrowUp className="w-6 h-6 group-hover:-translate-y-1 transition-transform" />
              <span className="absolute right-full mr-4 top-1/2 -translate-y-1/2 px-3 py-1.5 bg-stone-800 text-white text-[10px] font-black uppercase tracking-widest rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap shadow-xl border border-stone-700">
                Back to Controls
              </span>
            </motion.button>
          )}
        </AnimatePresence>
      </main>



      {/* 4. HERITAGE CHRONICLE CONTROL CENTER MODAL (SETTINGS) */}
      <AnimatePresence>
        {isSettingsOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-stone-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4 overflow-y-auto"
            onClick={() => setIsSettingsOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ type: "spring", stiffness: 350, damping: 25 }}
              onClick={(e) => e.stopPropagation()}
              className={`rounded-[32px] border-2 shadow-2xl p-6 sm:p-8 max-w-lg w-full relative overflow-hidden my-6 transition-colors duration-300 ${
                isDark 
                  ? "bg-[#14120E] border-stone-800 text-stone-100 shadow-[0_30px_70px_rgba(0,0,0,0.8)]" 
                  : "bg-white border-stone-800 text-[#1C160E]"
              }`}
            >
              {/* Traditional border styles matching main Agrahara card */}
              <div className={`absolute inset-3 border rounded-[24px] pointer-events-none ${isDark ? "border-stone-850" : "border-stone-200"}`}></div>
              
              {/* Close button with sweet tink sound */}
              <button
                onClick={() => {
                  playTink();
                  setIsSettingsOpen(false);
                }}
                className={`absolute top-6 right-6 w-8 h-8 rounded-full border flex items-center justify-center transition-colors cursor-pointer z-30 shadow-xs ${
                  isDark 
                    ? "border-stone-700 bg-stone-905 text-stone-400 hover:text-stone-200 hover:border-stone-500" 
                    : "border-stone-300 bg-[#FAF8F5] text-stone-500 hover:text-stone-900 hover:border-black"
                }`}
              >
                <X className="w-4 h-4" />
              </button>

              <div className="relative z-10 space-y-6">
                
                {/* Header */}
                <div className={`border-b pb-4 ${isDark ? "border-stone-800" : "border-stone-200"}`}>
                  <span className="font-sans text-[9px] font-black text-[#D44D27] tracking-[0.22em] uppercase block mb-1">
                    {t("settingsHeaderSub", undefined, draftLanguage)}
                  </span>
                  <h3 className={`font-serif text-2xl font-black leading-none ${isDark ? "text-amber-100" : "text-stone-900"}`}>
                    {t("settingsTitle", undefined, draftLanguage)}
                  </h3>
                  <p className={`text-xs font-sans mt-1.5 leading-relaxed font-semibold ${isDark ? "text-stone-400" : "text-stone-500"}`}>
                    {t("settingsDesc", undefined, draftLanguage)}
                  </p>
                </div>

                {/* Option 2: Theme Selection Row */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <label className={`font-serif text-sm font-black flex items-center gap-2 ${isDark ? "text-stone-200" : "text-stone-800"}`}>
                      {draftTheme === "dark" ? <Moon className="w-4 h-4 text-amber-400" /> : <Sun className="w-4 h-4 text-amber-600" />}
                      {t("themeLabel", undefined, draftLanguage)}
                    </label>
                    <span className={`text-[10px] font-mono font-bold uppercase ${isDark ? "text-stone-500" : "text-stone-400"}`}>
                      {draftLanguage === "kannada" ? "ದೃಶ್ಯ ಕಲ್ಪನೆ" : draftLanguage === "hindi" ? "दृश्य कल्पना" : "Appearance"}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => {
                        playTink();
                        setDraftTheme("light");
                      }}
                      className={`py-2.5 rounded-xl border font-sans text-[11px] font-black uppercase tracking-wider text-center transition-all cursor-pointer ${
                        draftTheme === "light" 
                          ? "bg-amber-100/70 border-amber-500 text-amber-950 font-extrabold shadow-xs" 
                          : (isDark ? "bg-stone-950/40 border-stone-800 text-stone-400 hover:text-stone-200 hover:border-stone-605" : "bg-[#FAF8F5] border-stone-200 text-stone-500 hover:border-stone-300")
                      }`}
                    >
                      {t("themeLight", undefined, draftLanguage)}
                    </button>
                    <button
                      onClick={() => {
                        playTink();
                        setDraftTheme("dark");
                      }}
                      className={`py-2.5 rounded-xl border font-sans text-[11px] font-black uppercase tracking-wider text-center transition-all cursor-pointer ${
                        draftTheme === "dark" 
                          ? "bg-amber-950/40 border-amber-500 text-amber-200 font-extrabold shadow-xs" 
                          : (isDark ? "bg-stone-950/40 border-stone-800 text-stone-400 hover:text-stone-200 hover:border-stone-605" : "bg-[#FAF8F5] border-stone-200 text-stone-500 hover:border-stone-300")
                      }`}
                    >
                      {t("themeDark", undefined, draftLanguage)}
                    </button>
                  </div>
                </div>

                {/* Option: Language Selection Row */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <label className={`font-serif text-sm font-black flex items-center gap-2 ${isDark ? "text-stone-200" : "text-stone-800"}`}>
                      <Sliders className="w-4 h-4 text-[#D44D27]" />
                      {t("languageLabel", undefined, draftLanguage)}
                    </label>
                    <span className={`text-[10px] font-mono font-bold uppercase ${isDark ? "text-stone-500" : "text-stone-400"}`}>
                      {draftLanguage === "kannada" ? "ಭಾಷೆಗಳು" : draftLanguage === "hindi" ? "भाषाएं" : "Languages"}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: "english", label: "English" },
                      { id: "kannada", label: "ಕನ್ನಡ" },
                      { id: "hindi", label: "हिन्दी" }
                    ].map((item) => (
                      <button
                        key={item.id}
                        onClick={() => {
                          playTink();
                          setDraftLanguage(item.id as any);
                        }}
                        className={`py-2.5 rounded-xl border font-sans text-[11px] font-black uppercase tracking-wider text-center transition-all cursor-pointer ${
                          draftLanguage === item.id 
                            ? (draftPureVegOnly ? "bg-emerald-800 border-emerald-950 text-white font-extrabold shadow-xs" : "bg-[#D44D27] border-[#D44D27] text-white font-extrabold shadow-xs") 
                            : (isDark ? "bg-stone-950/40 border-stone-800 text-stone-400 hover:text-stone-200" : "bg-[#FAF8F5] border-stone-200 text-stone-500 hover:border-stone-300")
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>



                {/* Option 4: Location Calibration (Palace centroid vs GPS) */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <label className={`font-serif text-sm font-black flex items-center gap-2 ${isDark ? "text-stone-200" : "text-stone-800"}`}>
                      <MapPin className="w-4 h-4 text-[#D44D27]" />
                      {t("gpsLabel", undefined, draftLanguage)}
                    </label>
                    <span className={`text-[10.5px] font-mono font-extrabold ${isDark ? "text-stone-400" : "text-stone-500"}`}>GPS</span>
                  </div>
                  <div className={`border p-3.5 rounded-2xl flex flex-col md:flex-row gap-3 items-center justify-between font-sans ${isDark ? "bg-stone-950/40 border-stone-800/80" : "bg-[#FAF8F5] border-stone-200"}`}>
                    <span className={`text-[11px] font-sans font-semibold ${isDark ? "text-stone-300" : "text-stone-700"}`}>
                      {draftIsUsingDefaultLocation 
                        ? (draftLanguage === "kannada" ? "📍 ಅರಮನೆ ಕೇಂದ್ರಿತ ಆಧಾರ" : draftLanguage === "hindi" ? "📍 महल केंद्रक आधार" : "📍 Palace Centroid Basis") 
                        : (draftLanguage === "kannada" ? "🟢 ಸಕ್ರಿಯ ಲೈವ್ ಸ್ಥಾನ" : draftLanguage === "hindi" ? "🟢 सक्रिय लाइव निर्देशांक" : "🟢 Active Live Coordinates")}
                    </span>
                    <div className="flex gap-2 w-full md:w-auto">
                      {!draftIsUsingDefaultLocation && (
                        <button
                          onClick={handleDraftResetLocation}
                          className={`flex-1 md:flex-none px-4 py-2 font-sans text-[10px] font-extrabold uppercase tracking-widest rounded-lg transition-colors cursor-pointer border flex items-center justify-center gap-2 ${
                            isDark 
                              ? "bg-red-955/40 border-red-900/60 hover:bg-red-900/50 text-red-200" 
                              : "bg-red-50 border-red-200 hover:bg-red-105 text-red-700"
                          }`}
                        >
                          <X className="w-3.5 h-3.5" />
                          {t("unsyncGps", undefined, draftLanguage)}
                        </button>
                      )}
                      <button
                        onClick={handleDraftRequestGPS}
                        disabled={isGpsLoading}
                        className={`flex-1 md:flex-none px-4 py-2 font-sans text-[10px] font-extrabold uppercase tracking-widest rounded-lg transition-colors cursor-pointer border flex items-center justify-center gap-2 ${
                          isDark 
                            ? "bg-stone-900 border-stone-750 hover:bg-[#D44D27] hover:border-[#D44D27] text-amber-200 disabled:bg-stone-800 disabled:text-stone-600" 
                            : "bg-stone-900 border-black hover:bg-[#D44D27] text-amber-100 disabled:bg-stone-300"
                        }`}
                      >
                        {isGpsLoading ? <RefreshCw className="w-3 block h-3 animate-spin" /> : <MapPin className="w-3.5 h-3.5" />}
                        {draftLanguage === "kannada" ? "ಲೈವ್ ಜಿಪಿಎಸ್ ಸಿಂಕ್" : draftLanguage === "hindi" ? "लाइव जीपीएस सिंक" : "Sync Your Location"}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Settings footer close button */}
                <div className="pt-2">
                  <button
                    onClick={handleConfirmSettings}
                    className="w-full bg-[#1C160E] hover:bg-stone-800 text-white py-3.5 rounded-xl font-sans text-[11px] font-extrabold uppercase tracking-widest cursor-pointer border-t border-white/10"
                  >
                    {t("confirmButton", undefined, draftLanguage)}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 5. ADD CUSTOM HERITAGE SPOT PIN MODAL */}
      <AnimatePresence>
        {isNewPinModalOpen && newPinCoords && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-stone-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4 overflow-y-auto"
            onClick={() => setIsNewPinModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ type: "spring", stiffness: 350, damping: 25 }}
              onClick={(e) => e.stopPropagation()}
              className={`rounded-[32px] border-2 shadow-2xl p-6 sm:p-8 max-w-lg w-full relative overflow-hidden my-6 transition-colors duration-300 ${
                isDark 
                  ? "bg-[#14120E] border-stone-800 text-stone-100 shadow-[0_30px_70px_rgba(0,0,0,0.8)]" 
                  : "bg-[#FAFAF7] border-stone-800 text-[#1C160E]"
              }`}
            >
              {/* Palace Style Traditional Arch Borders */}
              <div className={`absolute inset-3 border rounded-[24px] pointer-events-none ${isDark ? "border-stone-850" : "border-stone-200"}`}></div>
              
              {/* Close button */}
              <button
                onClick={() => {
                  playTink();
                  setIsNewPinModalOpen(false);
                }}
                className={`absolute top-6 right-6 w-8 h-8 rounded-full border flex items-center justify-center transition-colors cursor-pointer z-30 shadow-xs ${
                  isDark 
                    ? "border-stone-700 bg-stone-905 text-stone-400 hover:text-stone-200" 
                    : "border-stone-300 bg-[#FAF8F5] text-stone-500 hover:text-stone-900"
                }`}
              >
                <X className="w-4 h-4" />
              </button>

              <div className="relative z-10 space-y-4">
                {/* Header */}
                <div className={`border-b pb-3 ${isDark ? "border-stone-800" : "border-stone-200"}`}>
                  <span className="font-sans text-[9px] font-black text-[#D44D27] tracking-[0.22em] uppercase block mb-1">
                    🗺️ MANUALLY RECORD SPOT
                  </span>
                  <h3 className={`font-serif text-2xl font-black leading-none ${isDark ? "text-amber-100" : "text-stone-900"}`}>
                    Map Custom Heritage Spot
                  </h3>
                  <p className={`text-[10px] font-sans mt-1 leading-relaxed ${isDark ? "text-stone-400" : "text-stone-555"}`}>
                    Enter the coordinates or descriptions for this food marvel to plot a custom pinned dot on the map registry.
                  </p>
                </div>

                {/* Coordinates Info Line */}
                <div className="bg-[#FAF8F5]/10 border border-stone-250 p-2.5 rounded-xl flex items-center justify-between text-[10px] font-mono">
                  <span className="text-stone-500">Draft Plotting Location:</span>
                  <span className="text-[#D44D27] font-bold">
                    {newPinCoords.lat.toFixed(5)}° N, {newPinCoords.lng.toFixed(5)}° E
                  </span>
                </div>

                {/* Form fields */}
                <div className="space-y-3.5 text-left max-h-[300px] overflow-y-auto pr-1">
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono uppercase tracking-wider block font-bold text-stone-500">
                      Spot Name (English) *
                    </label>
                    <input 
                      type="text" 
                      required
                      placeholder="e.g., Mylari Hotel Old Extension"
                      value={newPinData.name}
                      onChange={(e) => setNewPinData(d => ({ ...d, name: e.target.value }))}
                      className="w-full px-3 py-2 text-xs rounded-xl bg-white border border-stone-300 focus:outline-none focus:border-[#D44D27] font-sans text-stone-900"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-mono uppercase tracking-wider block font-bold text-stone-500">
                        Year Established (Est.)
                      </label>
                      <input 
                        type="number" 
                        placeholder="e.g., 1968"
                        value={newPinData.yearEstablished}
                        onChange={(e) => setNewPinData(d => ({ ...d, yearEstablished: parseInt(e.target.value) || 2026 }))}
                        className="w-full px-3 py-2 text-xs rounded-xl bg-white border border-stone-300 focus:outline-none focus:border-[#D44D27] font-sans text-stone-900"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-mono uppercase tracking-wider block font-bold text-stone-500">
                        Dietary Category
                      </label>
                      <select 
                        value={newPinData.isVeg ? "veg" : "non-veg"}
                        onChange={(e) => setNewPinData(d => ({ ...d, isVeg: e.target.value === "veg" }))}
                        className="w-full px-3 py-2 text-xs rounded-xl bg-white border border-stone-300 focus:outline-none focus:border-[#D44D27] font-sans text-stone-900 cursor-pointer"
                      >
                        <option value="veg">🌿 Pure Vegetarian</option>
                        <option value="non-veg">🍗 Combined Non-Veg</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-mono uppercase tracking-wider block font-bold text-stone-500">
                      Signature Heritage Dish *
                    </label>
                    <input 
                      type="text" 
                      placeholder="e.g., Ghee Butter Sagu Masala, Mutton Military Pulav"
                      value={newPinData.signatureDish}
                      onChange={(e) => setNewPinData(d => ({ ...d, signatureDish: e.target.value }))}
                      className="w-full px-3 py-2 text-xs rounded-xl bg-white border border-stone-300 focus:outline-none focus:border-[#D44D27] font-sans text-stone-900"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-mono uppercase tracking-wider block font-bold text-stone-500">
                      Physical verified address
                    </label>
                    <input 
                      type="text" 
                      placeholder="e.g., Shop No. 4, Nazarbad Main Road, Mysore"
                      value={newPinData.address}
                      onChange={(e) => setNewPinData(d => ({ ...d, address: e.target.value }))}
                      className="w-full px-3 py-2 text-xs rounded-xl bg-white border border-stone-300 focus:outline-none focus:border-[#D44D27] font-sans text-stone-900"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-mono uppercase tracking-wider block font-bold text-stone-500">
                      Nearby Landmark
                    </label>
                    <input 
                      type="text" 
                      placeholder="e.g., Near Ganesha Temple"
                      value={newPinData.landmark}
                      onChange={(e) => setNewPinData(d => ({ ...d, landmark: e.target.value }))}
                      className="w-full px-3 py-2 text-xs rounded-xl bg-white border border-stone-300 focus:outline-none focus:border-[#D44D27] font-sans text-stone-900"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-mono uppercase tracking-wider block font-bold text-stone-500">
                      Key Specialties (Comma-separated list)
                    </label>
                    <input 
                      type="text" 
                      placeholder="e.g., Soft Rava Idli, Saffron filter coffee"
                      value={newPinData.specialties}
                      onChange={(e) => setNewPinData(d => ({ ...d, specialties: e.target.value }))}
                      className="w-full px-3 py-2 text-xs rounded-xl bg-white border border-stone-300 focus:outline-none focus:border-[#D44D27] font-sans text-stone-900"
                    />
                  </div>
                </div>

                {/* Footer Save Action */}
                <div className="pt-2 flex gap-3">
                  <button
                    onClick={() => setIsNewPinModalOpen(false)}
                    className="flex-1 bg-stone-100 hover:bg-stone-200 text-stone-800 py-3 rounded-xl font-sans text-[10px] font-bold uppercase tracking-widest cursor-pointer transition-colors border border-stone-300"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveCustomPin}
                    disabled={!newPinData.name.trim() || !newPinData.signatureDish.trim()}
                    className="flex-1 bg-[#D44D27] hover:bg-[#B33A18] disabled:bg-stone-300 disabled:text-stone-500 text-white py-3 rounded-xl font-sans text-[10px] font-black uppercase tracking-widest cursor-pointer transition-colors border-t border-white/10"
                  >
                    💾 Record PIN
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FOOTER BAR: IMMERSIVE STAT DECORATOR (DESKTOP) */}
      <footer className="w-full max-w-7xl mt-8 pt-4 border-t border-stone-850/20 flex flex-col sm:flex-row justify-between items-center text-[10px] text-stone-400 gap-2.5 font-mono select-none">
        <span>© {new Date().getFullYear()} MYSURU CULINARY SOIL CHRONICLES • DELEGATED ROYAL REGISTER</span>
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${pureVegOnly ? "bg-emerald-500 animate-pulse" : "bg-[#D44D27] animate-pulse"}`}></span>
          <span className="font-extrabold uppercase tracking-widest text-[#D44D27]">
            {pureVegOnly ? "MYSURU SATVIK PURE VEG MODE ON 🌿" : "MYSURU FULL VEG & NON-VEG REGISTER ENGAGED 🍲"}
          </span>
        </div>
      </footer>
      
      <LoginModal 
        isOpen={isLoginModalOpen} 
        onClose={() => setIsLoginModalOpen(false)} 
      />

      <ProfileModal 
        isOpen={isProfileModalOpen} 
        onClose={() => setIsProfileModalOpen(false)} 
      />
    </div>
  );
}

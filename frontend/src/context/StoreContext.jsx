import React, { createContext, useContext, useState, useEffect, useRef, useMemo } from 'react';
import api from '../services/api';
import { useServerSync } from '../services/serverSync';
import { computeTotals, resolveVariantOptions, unitPrice, getCartItemKey } from '../utils/pricing';
import { getDeliverySchedule } from '../utils/deliverySchedule';
import orderAlertAudio from '../assets/WhatsApp Audio 2026-11-12 at 23.04.00.mpeg';
import { auth, googleProvider } from '../config/firebase';
import en from '../i18n/en.json';
import hi from '../i18n/hi.json';
import {
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import {
  trackPageView,
  trackAddToCart,
  trackRemoveFromCart,
  trackPurchase,
  trackUserLogin,
  trackUserSignUp,
} from '../services/analyticsService';
import {
  registerServiceWorker,
  sendCustomerOrderNotification,
  sendNativeNotification,
  requestNotificationPermission,
  getNotificationPermission,
  isNotificationSupported,
  getFcmToken,
  listenForForegroundMessages,
  syncFcmTokenWithBackend,
} from '../services/pushNotificationService';
import {
  PRODUCTS as INITIAL_PRODUCTS,
  CATEGORIES as INITIAL_CATEGORIES,
  CATEGORY_SECTIONS as INITIAL_CATEGORY_SECTIONS,
  MOCK_ORDERS as INITIAL_ORDERS,
  MOCK_ADDRESSES,
  MOCK_NOTIFICATIONS,
  MOCK_FAQS as INITIAL_FAQS,
  TOP_BRANDS,
  CITIES as INITIAL_CITIES,
} from '../data/mockData';

const StoreContext = createContext(null);

// Clean Data Migration
const DATA_VERSION = 'mistri_clean_v4_empty';
if (typeof window !== 'undefined') {
  try {
    if (localStorage.getItem('mistri_app_version') !== DATA_VERSION) {
      const keysToPurge = [
        'mistri_products', 'mistri_categories', 'mistri_category_sections',
        'mistri_orders', 'mistri_services', 'mistri_mistris', 'mistri_bookings',
        'mistri_users_list', 'mistri_coupons', 'mistri_quotations', 'mistri_banners',
        'mistri_faqs', 'mistri_cart', 'mistri_wishlist', 'mistri_saved_addresses',
        'mistri_notifications', 'mistri_admin_notifications', 'mistri_support_messages',
        'mistri_applied_coupon'
      ];
      keysToPurge.forEach((k) => localStorage.removeItem(k));
      localStorage.setItem('mistri_app_version', DATA_VERSION);
    }
  } catch (e) {
    console.warn('Failed to purge legacy mock storage', e);
  }
}

// Sub-category ghost fix migration (v6): wipe ALL auto-generated fake subcategories from stored categories
const GHOST_SUB_VERSION = 'mistri_ghost_sub_fix_v6';
if (typeof window !== 'undefined') {
  try {
    if (localStorage.getItem('mistri_ghost_sub_version') !== GHOST_SUB_VERSION) {
      // Clear all subcategories from every category — none were legitimately created by admin.
      // Previous code auto-injected ghost subs (e.g. 'Accessories', 'Premium Grade', 'Standard Grade',
      // 'Fast Dispatch', and even the category's own name) every time a category or parent section
      // was created. This migration removes them all in one shot.
      const rawCats = localStorage.getItem('mistri_categories');
      if (rawCats) {
        const cats = JSON.parse(rawCats);
        const cleaned = cats.map((cat) => ({
          ...cat,
          subcategories: [],
          subcategoryImages: {},
        }));
        localStorage.setItem('mistri_categories', JSON.stringify(cleaned));
      }
      localStorage.setItem('mistri_ghost_sub_version', GHOST_SUB_VERSION);
    }
  } catch (e) {
    console.warn('Failed to run ghost sub migration', e);
  }
}


// Initial Service Catalogue
const INITIAL_SERVICES = [];

// Initial Technicians (Mistris)
const INITIAL_MISTRIS = [];

// Initial Technician Bookings
const INITIAL_BOOKINGS = [];

// Initial Registered Users & Contractors
const INITIAL_USERS_LIST = [];

// Initial Coupons & Promos
const INITIAL_COUPONS = [
  {
    code: 'MISTRI100',
    description: 'Flat ₹100 Instant Discount on your material orders',
    discountType: 'flat',
    flatAmount: 100,
    discountPercentage: 0,
    minOrderValue: 999,
    maxDiscount: 100,
    badge: 'FIRST ORDER',
    isActive: true,
    usageCount: 42,
  },
  {
    code: 'BUILDER10',
    description: '10% Contractor Discount on structural materials & tools',
    discountType: 'percentage',
    discountPercentage: 10,
    flatAmount: 0,
    minOrderValue: 2500,
    maxDiscount: 1000,
    badge: 'TRENDING',
    isActive: true,
    usageCount: 88,
  },
  {
    code: 'BULK500',
    description: 'Flat ₹500 Mega Savings on cement bags & steel rebar orders',
    discountType: 'flat',
    flatAmount: 500,
    discountPercentage: 0,
    minOrderValue: 10000,
    maxDiscount: 500,
    badge: 'BEST VALUE',
    isActive: true,
    usageCount: 29,
  },
  {
    code: 'SITE20',
    description: '20% Off on electrical cables, switches & plumbing fittings',
    discountType: 'percentage',
    discountPercentage: 20,
    flatAmount: 0,
    minOrderValue: 1500,
    maxDiscount: 600,
    badge: 'SPECIAL',
    isActive: true,
    usageCount: 54,
  },
];

// Initial Quotation Requests
const INITIAL_QUOTATIONS = [];

// Initial Marketing Banners
const INITIAL_BANNERS = [];


// Initial Site Settings
const INITIAL_SETTINGS = {
  storeName: 'MISTRI – Construction Material & Technician Booking Platform',
  tagline: 'From Foundation to Finish',
  supportPhone: '+91 96309 38487',
  whatsappNumber: '+91 96309 38487',
  supportEmail: 'care@mistri.com',
  depotAddress: 'Central Logistics Park, Near Vavdimohala, Kod, Dist- Dhar, MP - 454001',
  depotCity: 'Dhar',
  depotPincode: '454001',
  depotState: 'Madhya Pradesh',
  maxDeliveryRadiusKm: 50,
  restrictToServiceableAreas: true,
  serviceableCities: ['Indore', 'Bhopal', 'Ujjain', 'Dewas', 'Dhar', 'Pithampur', 'Gwalior', 'Jabalpur'],
  serviceablePincodes: ['452001', '452002', '452003', '452005', '452010', '453331', '454001', '456001', '455001', '462001'],
  gstRatePercent: 18,
  isGstInclusive: false,
  deliveryType: 'free', // 'free' | 'km_based' | 'min_order_free' | 'flat'
  flatDeliveryFee: 49,
  minFreeDeliveryOrder: 500,
  deliveryBaseKm: 5,
  deliveryBaseFee: 0,
  deliveryPerKmFee: 15,
  estimatedDeliveryKm: 5,
  enableUnloadingFee: true,
  unloadingChargeStandard: 199,
  unloadingHelperText: '1 Helper',
  unloadingDescription: "Includes unloading & keeping at designated place on ground level. Doesn't include shifting to upper floors.",
  freeUnloadingThreshold: 50000,
  tickerMessage: '🚚 EXPRESS SITE DISPATCH IN 60 MINS • OFFICIAL MTC LAB TEST CERTIFICATES INCLUDED WITH EVERY STEEL & CEMENT ORDER • GST 100% ITC COMPLIANT',
  isMaintenanceMode: false,
  // One logistics partner, set once by the admin, shown on every order's tracking/details
  // page - not assigned per order.
  defaultDriverName: 'Vishal Patidar',
  defaultDriverPhone: '',
  defaultVehicleNumber: '',
  // Express Delivery: whether same-day orders (placed before the shop's closing time)
  // are promoted as fast/express, and what estimate is shown for them.
  expressDeliveryEnabled: true,
  expressDeliveryEstimate: '60-90 Mins',
  expressDeliveryFee: 0,
  // Shop hours (24-hour "HH:mm"). Orders placed outside this window are scheduled for
  // next-day delivery instead of same-day.
  shopOpeningTime: '06:00',
  shopClosingTime: '20:00',
  newOrderAlertDurationSeconds: 30,
  cancellationPolicy: [
    'Orders cannot be modified once packed.',
    'Delivery location of an Order cannot be changed. INR 249 additional charges in unavoidable cases.',
    'Orders cannot be cancelled once packed. Cancellation charges of INR 199 would apply.',
  ],
};

// Storage helper with fallback
const getStored = (key, fallback) => {
  try {
    const item = localStorage.getItem(`mistri_${key}`);
    return item ? JSON.parse(item) : fallback;
  } catch (err) {
    console.warn(`Error reading localStorage for ${key}`, err);
    return fallback;
  }
};

const setStored = (key, value) => {
  try {
    localStorage.setItem(`mistri_${key}`, JSON.stringify(value));
  } catch (err) {
    console.warn(`Error writing localStorage for ${key}`, err);
  }
};

// URL Router helpers
const parseRouteFromUrl = () => {
  try {
    let rawPath = window.location.pathname || '/';
    let rawSearch = window.location.search || '';

    let rawHash = window.location.hash || '';
    if (rawHash) {
      if (rawHash.startsWith('#/')) {
        rawHash = rawHash.slice(2);
      } else if (rawHash.startsWith('#')) {
        rawHash = rawHash.slice(1);
      }
      if (rawHash) {
        const [hashPath, hashQuery] = rawHash.split('?');
        if (hashPath) {
          rawPath = '/' + hashPath.replace(/^\/+/, '');
        }
        if (hashQuery && !rawSearch) {
          rawSearch = '?' + hashQuery;
        }
      }
    }

    const cleanPath = rawPath.replace(/^\/+/, '').replace(/\/+$/, '');
    const viewName = cleanPath || 'home';

    const params = {};
    if (rawSearch) {
      const searchParams = new URLSearchParams(rawSearch);
      for (const [key, value] of searchParams.entries()) {
        params[key] = value;
      }
    }

    if (params.id && !params.orderId && (viewName === 'order-details' || viewName === 'order-tracking' || viewName === 'order-confirmation')) {
      params.orderId = params.id;
    }
    if (params.id && !params.productId && viewName === 'product-details') {
      params.productId = params.id;
    }
    if (params.q && !params.query) {
      params.query = params.q;
    }

    return { view: viewName, params };
  } catch (err) {
    console.error('Failed to parse route from URL', err);
    return { view: 'home', params: {} };
  }
};

const buildUrlFromRoute = (view, params = {}) => {
  if (!view || view === 'home') return '/';

  const queryParams = new URLSearchParams();

  if (view === 'order-details') {
    const id = params.order?.id || params.orderId || params.id;
    if (id) queryParams.set('id', id);
  } else if (view === 'order-confirmation') {
    const id = params.order?.id || params.orderId || params.id;
    if (id) queryParams.set('id', id);
  } else if (view === 'order-tracking') {
    const id = params.orderId || params.id || params.order?.id;
    if (id) queryParams.set('id', id);
  } else if (view === 'product-details') {
    const id = params.product?.id || params.productId || params.id;
    if (id) queryParams.set('id', id);
  } else if (view === 'category-products') {
    const slug = params.slug || params.categorySlug;
    if (slug) queryParams.set('slug', slug);
  } else if (view === 'search') {
    const q = params.query || params.q || '';
    if (q) queryParams.set('query', q);
  } else if (view === 'admin') {
    if (params.tab) queryParams.set('tab', params.tab);
  } else {
    Object.keys(params).forEach((key) => {
      if (typeof params[key] === 'string' || typeof params[key] === 'number') {
        queryParams.set(key, String(params[key]));
      }
    });
  }

  const queryString = queryParams.toString();
  return queryString ? `/${view}?${queryString}` : `/${view}`;
};

export const StoreProvider = ({ children }) => {
  // Navigation State
  const initialRoute = parseRouteFromUrl();
  const [currentView, setCurrentView] = useState(initialRoute.view);
  const [viewParams, setViewParams] = useState(initialRoute.params);
  const [searchQuery, setSearchQuery] = useState(initialRoute.params.query || '');

  // Admin Active Tab
  const [adminActiveTab, setAdminActiveTab] = useState(initialRoute.params.tab || 'dashboard');

  // Language (English / Hindi)
  const [language, setLanguageState] = useState(() => getStored('language', 'en'));

  // Dynamic Reactive Entities (Initialized from LocalStorage with fallback)
  const [products, setProducts] = useState(() => getStored('products', INITIAL_PRODUCTS));
  const [isProductsLoaded, setIsProductsLoaded] = useState(() => {
    try {
      const stored = localStorage.getItem('mistri_products');
      return !!(stored && JSON.parse(stored)?.length > 0);
    } catch {
      return false;
    }
  });
  const [categories, setCategories] = useState(() => getStored('categories', INITIAL_CATEGORIES));
  const [categorySections, setCategorySections] = useState(() => getStored('category_sections', INITIAL_CATEGORY_SECTIONS));
  const [orders, setOrders] = useState(() => getStored('orders', INITIAL_ORDERS));
  const [services, setServices] = useState(() => getStored('services', INITIAL_SERVICES));
  const [mistris, setMistris] = useState(() => getStored('mistris', INITIAL_MISTRIS));
  const [bookings, setBookings] = useState(() => getStored('bookings', INITIAL_BOOKINGS));
  const [usersList, setUsersList] = useState(() => getStored('users_list', INITIAL_USERS_LIST));
  const [coupons, setCoupons] = useState(() => getStored('coupons', INITIAL_COUPONS));
  const [quotations, setQuotations] = useState(() => getStored('quotations', INITIAL_QUOTATIONS));
  const [banners, setBanners] = useState(() => getStored('banners', INITIAL_BANNERS));
  const [faqs, setFaqs] = useState(() => getStored('faqs', INITIAL_FAQS));
  const [supportMessages, setSupportMessages] = useState(() => getStored('support_messages', []));
  const [siteSettings, setSiteSettings] = useState(() => {
    const stored = getStored('settings', null);
    if (stored && typeof stored === 'object') {
      return { 
        ...INITIAL_SETTINGS, 
        ...stored,
        enableUnloadingFee: stored.enableUnloadingFee !== undefined ? stored.enableUnloadingFee : true,
        unloadingChargeStandard: stored.unloadingChargeStandard !== undefined ? stored.unloadingChargeStandard : 199,
        unloadingHelperText: stored.unloadingHelperText || '1 Helper',
        unloadingDescription: stored.unloadingDescription || "Includes unloading & keeping at designated place on ground level. Doesn't include shifting to upper floors.",
      };
    }
    return INITIAL_SETTINGS;
  });
  const [cities, setCities] = useState(() => getStored('cities', INITIAL_CITIES));

  // Deliver to Location (Persistent in LocalStorage)
  const [currentCity, setCurrentCity] = useState(() => getStored('current_city', cities[0] || 'Indore'));
  const [currentPincode, setCurrentPincode] = useState(() => getStored('current_pincode', '452005'));
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);

  // Wallet / Cashback Balance
  const [walletBalance, setWalletBalance] = useState(0);
  const [isWalletVisible, setIsWalletVisible] = useState(false);
  const toggleWalletVisibility = () => setIsWalletVisible((prev) => !prev);

  // Product Options Modal
  const [optionsModalProduct, setOptionsModalProduct] = useState(null);
  const [isOptionsModalOpen, setIsOptionsModalOpen] = useState(false);

  const openOptionsModal = (product) => {
    setOptionsModalProduct(product);
    setIsOptionsModalOpen(true);
  };

  const closeOptionsModal = () => {
    setIsOptionsModalOpen(false);
    setOptionsModalProduct(null);
  };

  // Quotation / WhatsApp Requirement Modal
  const [isQuotationOpen, setIsQuotationOpen] = useState(false);
  const isPriceDropOpen = isQuotationOpen;
  const setIsPriceDropOpen = setIsQuotationOpen;

  // Login & Registration Modal State
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [loginModalMode, setLoginModalMode] = useState('login'); // 'login' | 'register'
  const [authSuccessCallback, setAuthSuccessCallback] = useState(null);

  const openLoginModal = (mode = 'login', callback = null) => {
    setLoginModalMode(mode);
    setAuthSuccessCallback(() => (typeof callback === 'function' ? callback : null));
    setIsLoginModalOpen(true);
  };

  const closeLoginModal = () => {
    setIsLoginModalOpen(false);
    setAuthSuccessCallback(null);
  };

  // Cart Drawer
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);

  // Current Logged-in User (Defaults to null for new visitors / guests)
  const [user, setUser] = useState(() => getStored('current_user', null));

  // Exclusive Admin Authentication State
  const [adminUser, setAdminUser] = useState(() => getStored('admin_user', null));

  // Language dictionaries (static UI strings) and dynamic (DB-content) translation cache
  const dictionaries = { en, hi };
  // v3: bumped because earlier builds cached a failed /api/translate call's fallback
  // (the original English text) as if it were a real translation, which then never
  // retried - permanently stuck showing English for anyone who hit that failure once
  // (e.g. while CORS/build misconfiguration was breaking the live translate endpoint).
  // This discards those stale no-op entries so they get re-translated now that it's fixed.
  const dynTranslationCacheRef = useRef(getStored('i18n_dyn_v3', {}));
  // Coalesces calls to translateDynamic that land within the same short window (many
  // product/category cards mounting at once) into a single batched /api/translate
  // request instead of one request per card.
  const dynPendingRef = useRef({ texts: new Set(), resolvers: [], timer: null });

  const t = (key, fallback) => {
    return dictionaries[language]?.[key] ?? dictionaries.en[key] ?? fallback ?? key;
  };

  // skipServerSync: true when the language is being applied FROM a server value
  // (e.g. right after login) so it isn't immediately written straight back.
  const setLanguage = (lang, { skipServerSync } = {}) => {
    if (!['en', 'hi'].includes(lang)) return;
    setLanguageState(lang);
    setStored('language', lang);
    document.documentElement.lang = lang;
    document.documentElement.setAttribute('data-lang', lang);
    if (!skipServerSync && user) {
      api.saveAccountData({ preferredLanguage: lang }).catch(() => {});
    }
  };

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.setAttribute('data-lang', language);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Flushes whatever text is queued in dynPendingRef as one batched translate call,
  // resolving every caller waiting on it (cache hits already resolved immediately).
  const flushDynQueue = async () => {
    const pending = dynPendingRef.current;
    const misses = [...pending.texts];
    const resolvers = pending.resolvers;
    dynPendingRef.current = { texts: new Set(), resolvers: [], timer: null };
    if (!misses.length) return;

    const cache = dynTranslationCacheRef.current;
    let translations = {};
    try {
      const res = await api.translate(misses, language);
      translations = res?.data || {};
    } catch (err) {
      // Translate endpoint unreachable - every miss falls back to its original text below.
    }
    // Only persist real translations. A miss (API down, or this text absent from the
    // response) must NOT be cached as its own English fallback - otherwise a single
    // transient failure would poison the cache with a permanent no-op, hiding the text
    // from ever being retried again instead of just showing English for this one render.
    misses.forEach((text) => {
      if (translations[text]) {
        cache[`${language}::${text}`] = translations[text];
      }
    });
    setStored('i18n_dyn_v3', cache);
    resolvers.forEach((resolve) => resolve());
  };

  // Translates admin-entered dynamic content (product/category/service names &
  // descriptions) for display only - never overwrites the original English DB value.
  // Cache-first, and coalesces concurrent callers (many cards mounting at once) into
  // one batched request; falls back to the original text for anything the API can't
  // translate so a slow/broken translate endpoint never blanks out real content.
  const translateDynamic = async (texts) => {
    const list = (Array.isArray(texts) ? texts : [texts]).filter((x) => typeof x === 'string' && x.trim());
    if (language === 'en' || !list.length) return Object.fromEntries(list.map((x) => [x, x]));

    const cache = dynTranslationCacheRef.current;
    const result = {};
    const misses = [];
    list.forEach((text) => {
      const cacheKey = `${language}::${text}`;
      if (cache[cacheKey]) result[text] = cache[cacheKey];
      else misses.push(text);
    });

    if (misses.length) {
      const pending = dynPendingRef.current;
      misses.forEach((text) => pending.texts.add(text));
      const waitForFlush = new Promise((resolve) => pending.resolvers.push(resolve));
      if (!pending.timer) {
        pending.timer = setTimeout(flushDynQueue, 30);
      }
      await waitForFlush;
      misses.forEach((text) => {
        result[text] = cache[`${language}::${text}`] || text;
      });
    }

    return result;
  };

  // Cart State (Initialized from storage or starts empty for real shopping)
  const [cart, setCart] = useState(() => getStored('cart', []));

  const [appliedCoupon, setAppliedCoupon] = useState(() => getStored('applied_coupon', null));
  const [appliedPartnerCode, setAppliedPartnerCode] = useState(() => getStored('applied_partner_code', null));
  const [isUnloadingSelected, setIsUnloadingSelected] = useState(false);

  // Wishlist State
  const [wishlist, setWishlist] = useState(() => getStored('wishlist', []));

  // Addresses State
  const [addresses, setAddresses] = useState(() => getStored('saved_addresses', MOCK_ADDRESSES));
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);

  // Notifications State (Customer): order-confirmation entries created locally, merged
  // with anything the admin has sent (see the sync effect further down). Cached under a
  // single shared localStorage key, so it is tagged with the account it belongs to - a
  // fresh load for a different (or no) account must not show it what was cached.
  const [notifications, setNotifications] = useState(() => {
    const cachedOwner = getStored('notifications_owner', null);
    return cachedOwner === (user?.id || null) ? getStored('notifications', MOCK_NOTIFICATIONS) : MOCK_NOTIFICATIONS;
  });

  // Admin Real-time Notifications State
  const INITIAL_ADMIN_NOTIFICATIONS = [];
  const [adminNotifications, setAdminNotifications] = useState(() => getStored('admin_notifications', INITIAL_ADMIN_NOTIFICATIONS));
  const [incomingOrderAlerts, setIncomingOrderAlerts] = useState(() => {
    const durationSeconds = Math.max(5, Math.min(180, Number(siteSettings.newOrderAlertDurationSeconds) || 30));
    return getStored('pending_order_alerts', []).map((alert) => ({
      ...alert,
      // Preserve the original deadline across reloads so an expired alert never rings again.
      expiresAt: Number(alert.expiresAt) || Date.now() + durationSeconds * 1000,
    }));
  });
  const orderAudioRef = useRef(null);
  const orderAudioTimerRef = useRef(null);
  const orderAudioRunRef = useRef(0);

  // Notifications the admin has sent out to customers (recent-send history for the composer)
  const [sentNotifications, setSentNotifications] = useState([]);

  // Loop the supplied alert sound until the admin-configured ring duration elapses.
  const stopOrderNotificationSound = () => {
    orderAudioRunRef.current += 1;
    if (orderAudioTimerRef.current) clearTimeout(orderAudioTimerRef.current);
    orderAudioTimerRef.current = null;
    if (orderAudioRef.current) {
      orderAudioRef.current.pause();
      try { orderAudioRef.current.currentTime = 0; } catch { /* Audio metadata may not be ready yet. */ }
    }
  };

  const playOrderNotificationSound = (durationSeconds = siteSettings.newOrderAlertDurationSeconds) => {
    try {
      stopOrderNotificationSound();
      if (!orderAudioRef.current) {
        orderAudioRef.current = new Audio(orderAlertAudio);
        orderAudioRef.current.loop = true;
      }
      orderAudioRef.current.currentTime = 0;
      const runId = orderAudioRunRef.current;
      orderAudioRef.current.play()
        .then(() => {
          // A staff action may stop the alert before the browser finishes starting playback.
          if (runId !== orderAudioRunRef.current) {
            orderAudioRef.current.pause();
            orderAudioRef.current.currentTime = 0;
          }
        })
        .catch((e) => console.debug('Order alert audio could not autoplay:', e));
      const seconds = Math.max(5, Math.min(180, Number(durationSeconds) || 30));
      orderAudioTimerRef.current = setTimeout(() => {
        if (runId === orderAudioRunRef.current) stopOrderNotificationSound();
      }, seconds * 1000);
    } catch (e) {
      console.log('Order alert audio error:', e);
    }
  };

  useEffect(() => () => stopOrderNotificationSound(), []);

  useEffect(() => {
    setStored('pending_order_alerts', incomingOrderAlerts);
  }, [incomingOrderAlerts]);

  useEffect(() => {
    const alert = incomingOrderAlerts[0];
    if (adminUser && alert) {
      const remainingSeconds = Math.ceil((Number(alert.expiresAt) - Date.now()) / 1000);
      if (remainingSeconds > 0) playOrderNotificationSound(remainingSeconds);
    }
  }, []); // Restore and ring unresolved orders once after an admin refreshes.

  const resolveIncomingOrderAlert = (orderId) => {
    const remaining = incomingOrderAlerts.filter((alert) => String(alert.orderId) !== String(orderId));
    setIncomingOrderAlerts(remaining);
    setStored('pending_order_alerts', remaining);
    stopOrderNotificationSound();
  };

  // Fetches this device's real FCM token and registers it with the server, so the
  // server can push to it later even when nobody has a tab open. Silently does nothing
  // if permission isn't granted, VAPID key is missing, or the browser lacks support -
  // the local, same-tab notification still works either way.
  const registerPushToken = async (kind = 'user') => {
    try {
      const fcmToken = await getFcmToken();
      if (!fcmToken) return null;
      const authToken = localStorage.getItem(kind === 'admin' ? 'mistri_admin_token' : 'mistri_token');
      return await syncFcmTokenWithBackend(fcmToken, authToken);
    } catch (err) {
      console.debug('registerPushToken note:', err);
      return null;
    }
  };

  const markAdminNotificationRead = (id) => {
    setAdminNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, unread: false } : n))
    );
  };

  const markAllAdminNotificationsRead = () => {
    setAdminNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  const clearAdminNotifications = () => {
    setAdminNotifications([]);
  };

  // Toast System
  const [toasts, setToasts] = useState([]);

  const addToast = (message, type = 'success', duration = 3500) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, duration);
  };

  const removeToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Persistent storage sync effects
  useEffect(() => { setStored('current_user', user); }, [user]);
  useEffect(() => { setStored('admin_user', adminUser); }, [adminUser]);
  useEffect(() => { setStored('admin_notifications', adminNotifications); }, [adminNotifications]);
  useEffect(() => {
    setStored('notifications', notifications);
    setStored('notifications_owner', user?.id || null);
  }, [notifications, user?.id]);
  useEffect(() => { setStored('cart', cart); }, [cart]);
  useEffect(() => { setStored('applied_coupon', appliedCoupon); }, [appliedCoupon]);
  useEffect(() => { setStored('applied_partner_code', appliedPartnerCode); }, [appliedPartnerCode]);
  useEffect(() => { setStored('wishlist', wishlist); }, [wishlist]);
  useEffect(() => { setStored('products', products); }, [products]);
  useEffect(() => { setStored('categories', categories); }, [categories]);
  useEffect(() => { setStored('category_sections', categorySections); }, [categorySections]);
  useEffect(() => { setStored('orders', orders); }, [orders]);
  useEffect(() => { setStored('services', services); }, [services]);
  useEffect(() => { setStored('mistris', mistris); }, [mistris]);
  useEffect(() => { setStored('bookings', bookings); }, [bookings]);
  useEffect(() => { setStored('users_list', usersList); }, [usersList]);
  useEffect(() => { setStored('coupons', coupons); }, [coupons]);
  useEffect(() => { setStored('quotations', quotations); }, [quotations]);
  useEffect(() => { setStored('banners', banners); }, [banners]);
  useEffect(() => { setStored('faqs', faqs); }, [faqs]);
  useEffect(() => { setStored('support_messages', supportMessages); }, [supportMessages]);
  useEffect(() => { setStored('settings', siteSettings); }, [siteSettings]);
  useEffect(() => { setStored('cities', cities); }, [cities]);
  useEffect(() => { setStored('current_city', currentCity); }, [currentCity]);
  useEffect(() => { setStored('current_pincode', currentPincode); }, [currentPincode]);

  // MongoDB sync: load every collection from the API and save changes back to it.
  // localStorage above stays as an offline cache for the first paint.
  const hasToken = (key) => {
    try {
      return !!localStorage.getItem(key);
    } catch (e) {
      return false;
    }
  };
  const { reloadFromServer, markSynced } = useServerSync({
    collections: {
      products: [products, setProducts],
      categories: [categories, setCategories],
      categorySections: [categorySections, setCategorySections],
      services: [services, setServices],
      mistris: [mistris, setMistris],
      banners: [banners, setBanners],
      faqs: [faqs, setFaqs],
      coupons: [coupons, setCoupons],
      cities: [cities, setCities],
      orders: [orders, setOrders],
      bookings: [bookings, setBookings],
      quotations: [quotations, setQuotations],
      supportMessages: [supportMessages, setSupportMessages],
      adminNotifications: [adminNotifications, setAdminNotifications],
      usersList: [usersList, setUsersList],
    },
    settings: [siteSettings, setSiteSettings],
    account: [{ addresses, wishlist }, { setAddresses, setWishlist }],
    session: {
      isAdmin: !!adminUser && hasToken('mistri_admin_token'),
      isUser: !!user && hasToken('mistri_token'),
      isAdminPanelActive: currentView === 'admin',
      userKey: user?.id || user?.email || '',
    },
    onError: (message) => addToast(message, 'error', 6000),
    onSettingsSaved: () => addToast('Settings saved', 'success', 2500),
    onNewItems: (name, items) => {
      // A customer placed something while the admin panel was open. This fires in the
      // admin's own browser, so it is the one place a device notification for the admin
      // can actually reach them - a previous attempt tried to fire this from the
      // customer's browser instead, which could never reach the admin's device.
      if (name !== 'adminNotifications') return;
      const newOrders = items.filter((item) => item.type === 'new_order' && item.orderId);
      if (newOrders.length) {
        const now = Date.now();
        const durationSeconds = Math.max(5, Math.min(180, Number(siteSettings.newOrderAlertDurationSeconds) || 30));
        const known = new Set(incomingOrderAlerts.map((alert) => String(alert.orderId)));
        const fresh = newOrders.filter((item) => !known.has(String(item.orderId)));
        if (fresh.length) {
          setIncomingOrderAlerts((prev) => [...prev, ...fresh.map((notification) => ({
            notification,
            orderId: notification.orderId,
            expiresAt: now + durationSeconds * 1000,
          }))]);
          playOrderNotificationSound(durationSeconds);
        }
      }
      (getNotificationPermission() === 'default' ? requestNotificationPermission() : Promise.resolve())
        .then((result) => {
          if (result === 'granted' || getNotificationPermission() === 'granted') registerPushToken('admin');
        })
        .then(() =>
          Promise.all(
            items.map((n) =>
              sendNativeNotification(n.title || 'New order received', {
                body: n.message || '',
                tag: `admin-${n.id || n.orderId || Date.now()}`,
                vibrate: [350, 120, 350, 120, 350],
                data: { url: `${window.location.origin}/admin?tab=orders`, orderId: n.orderId },
              })
            )
          )
        )
        .catch((err) => console.debug('Admin push notification note:', err));
    },
    onLoaded: (name, items) => {
      if (name === 'products') {
        setIsProductsLoaded(true);
        reconcileWithCatalog(items);
      }
    },
    onAuthError: (err, kind) => endExpiredSession(kind),
  });

  // Notifications the admin has sent (broadcasts, or one addressed to this account) are
  // merged into the existing local list rather than replacing it, since that list also
  // holds order-confirmation entries created client-side with no server record. Already
  //-seen notifications keep whatever read state the customer gave them; only genuinely
  // new ones are added, marked unread.
  const fetchAndMergeNotifications = async () => {
    try {
      const res = await api.getMyNotifications();
      const fromServer = res?.data || [];
      if (!fromServer.length) return;
      setNotifications((prev) => {
        const known = new Set(prev.map((n) => n.id));
        const fresh = fromServer
          .filter((n) => !known.has(n.id))
          .map((n) => ({ ...n, unread: true, time: 'Just now' }));
        return fresh.length ? [...fresh, ...prev] : prev;
      });
    } catch (err) {
      // Not signed in, or offline - the locally cached list is still shown.
    }
  };

  // Notifications persist in localStorage under one shared key, not scoped per account -
  // if a different person signs in on the same browser, clear the previous account's
  // notifications first so they never leak into the new session.
  const lastNotificationsOwner = useRef(undefined);
  useEffect(() => {
    const owner = user?.id || null;
    if (lastNotificationsOwner.current !== undefined && lastNotificationsOwner.current !== owner) {
      setNotifications([]);
    }
    lastNotificationsOwner.current = owner;

    if (!user || !hasToken('mistri_token')) return undefined;
    fetchAndMergeNotifications();
    const timer = setInterval(fetchAndMergeNotifications, 30000);
    return () => clearInterval(timer);
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep the cart and wishlist in step with the live catalogue: products the admin
  // deleted (or marked out of stock) leave the cart, and prices follow the latest ones.
  const latestCart = useRef(cart);
  const latestWishlist = useRef(wishlist);
  latestCart.current = cart;
  latestWishlist.current = wishlist;
  const reconcileWithCatalog = (catalog) => {
    const byId = new Map(catalog.map((p) => [p.id, p]));
    const removed = [];
    const nextCart = [];
    latestCart.current.forEach((item) => {
      const fresh = byId.get(item.product?.id);
      const selection = item.product?.variantSelection || {};
      const { options, error } = fresh ? resolveVariantOptions(fresh, selection) : { options: [], error: 'gone' };
      if (!fresh || fresh.inStock === false || error) {
        removed.push(item.product?.name || 'An item');
        return;
      }
      const price = unitPrice(fresh, item.quantity, options);
      const itemKey = item.cartItemId || getCartItemKey(item.product || fresh);
      nextCart.push({
        ...item,
        cartItemId: itemKey,
        price,
        product: {
          ...fresh,
          name: item.product?.name || fresh.name,
          price,
          variantSelection: item.product?.variantSelection,
          selectedVariant: item.product?.selectedVariant,
        },
      });
    });
    if (JSON.stringify(nextCart) !== JSON.stringify(latestCart.current)) setCart(nextCart);
    if (removed.length) {
      addToast(`Removed from your cart (no longer available): ${removed.join(', ')}`, 'warning', 8000);
    }

    const nextWishlist = latestWishlist.current.filter((p) => byId.has(p.id)).map((p) => byId.get(p.id));
    if (JSON.stringify(nextWishlist) !== JSON.stringify(latestWishlist.current)) setWishlist(nextWishlist);
  };

  // A session the server no longer accepts (expired, or issued before an update) is
  // signed out with an explanation, instead of every save failing with a cryptic error.
  const lastSessionNotice = useRef(0);
  const endExpiredSession = (kind) => {
    const notify = Date.now() - lastSessionNotice.current > 5000;
    lastSessionNotice.current = Date.now();
    try {
      localStorage.removeItem(kind === 'admin' ? 'mistri_admin_token' : 'mistri_token');
    } catch (e) {}
    if (kind === 'admin') {
      setAdminUser(null);
      if (notify) addToast('Your admin session has expired. Please sign in again - changes made since then were not saved.', 'warning', 10000);
    } else {
      setUser(null);
      if (notify) addToast('Your session has expired. Please sign in again.', 'warning', 8000);
    }
  };

  // Check stored sessions with the server when the app opens, so an outdated admin
  // login is caught before any edits are made with it.
  useEffect(() => {
    if (!adminUser || !hasToken('mistri_admin_token')) return;
    api
      .getMe('admin')
      .then((res) => {
        if (res?.data?.role !== 'admin') endExpiredSession('admin');
      })
      .catch((err) => {
        if (err?.status === 401 || err?.status === 403) endExpiredSession('admin');
      });
  }, [adminUser?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!user || !hasToken('mistri_token')) return;
    api.getMe('user').catch((err) => {
      if (err?.status === 401) endExpiredSession('user');
    });
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // URL change listener for browser Back/Forward & popstate
  useEffect(() => {
    const handleLocationChange = () => {
      const { view, params } = parseRouteFromUrl();
      setCurrentView(view);
      setViewParams(params);
      if (params.query) setSearchQuery(params.query);
      if (params.tab) setAdminActiveTab(params.tab);
    };

    if (window.location.hash) {
      const { view, params } = parseRouteFromUrl();
      const cleanUrl = buildUrlFromRoute(view, params);
      window.history.replaceState({ view, params }, '', cleanUrl);
    }

    window.addEventListener('popstate', handleLocationChange);
    // Initialize push notification service worker
    registerServiceWorker();
    listenForForegroundMessages();
    // A returning visitor who already granted permission needs their token registered
    // again on load - FCM tokens can rotate, and this device may not have synced one yet.
    if (getNotificationPermission() === 'granted') {
      registerPushToken(adminUser ? 'admin' : 'user');
    }

    return () => {
      window.removeEventListener('popstate', handleLocationChange);
    };
  }, []);

  // Navigation Helper
  const navigateTo = (view, params = {}, replace = false) => {
    const targetUrl = buildUrlFromRoute(view, params);
    const currentUrl = window.location.pathname + (window.location.search || '');

    if (currentUrl !== targetUrl || window.location.hash) {
      if (replace) {
        window.history.replaceState({ view, params }, '', targetUrl);
      } else {
        window.history.pushState({ view, params }, '', targetUrl);
      }
    }

    setCurrentView(view);
    setViewParams(params);
    if (params.query) setSearchQuery(params.query);
    if (params.tab) setAdminActiveTab(params.tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    trackPageView(view, params);
  };

  // Cart Calculations
  // Uses the same pricing rules as the server (utils/pricing.js), so the total shown at
  // checkout is the total the order is charged.
  const cartSubtotal = cart.reduce((acc, item) => acc + (item.price || 0) * item.quantity, 0);
  const cartItemCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  useEffect(() => {
    if (!appliedCoupon?.code || cart.length === 0) return undefined;
    let cancelled = false;
    const code = appliedCoupon.code;
    api.validateCoupon({
      items: cart.map((item) => ({
        product: { id: item.product?.id ?? item.id, variantSelection: item.product?.variantSelection || undefined },
        quantity: item.quantity,
      })),
      couponCode: code,
      includeUnloading: Boolean(isUnloadingSelected),
    }).then(({ data }) => {
      if (!cancelled) {
        setAppliedCoupon((current) => current?.code === code ? {
          ...data.coupon,
          code,
          discountType: 'flat',
          discountPercentage: 0,
          flatAmount: Number(data.discountAmount) || 0,
          discountAmount: Number(data.discountAmount) || 0,
        } : current);
      }
    }).catch((error) => {
      if (!cancelled) {
        setAppliedCoupon((current) => current?.code === code ? null : current);
        addToast(error.message || 'The applied coupon is no longer valid', 'warning');
      }
    });
    return () => { cancelled = true; };
  }, [cart, appliedCoupon?.code, isUnloadingSelected]);
  // Re-check the applied coupon against the current coupon list and cart, so a coupon
  // that was deactivated or no longer meets its minimum stops discounting.
  const activeCoupon = appliedCoupon || null;
  const {
    discount: discountAmount,
    cashbackAmount,
    cashbackNote,
    deliveryFee,
    expressDeliveryFee,
    deliveryNote,
    unloadingCharge,
    gstAmount,
    isGstInclusive,
    grandTotal,
  } = computeTotals({
    subtotal: cartSubtotal,
    coupon: activeCoupon,
    settings: siteSettings,
    includeUnloading: isUnloadingSelected,
    // Express is only charged after the customer selects it at checkout.
    // The shared cart total should always represent standard delivery.
    isExpressDelivery: false,
  });

  // Cart Operations
  const addToCart = (product, quantity = 1) => {
    const itemKey = product.cartItemId || getCartItemKey(product);
    setCart((prev) => {
      const existingIndex = prev.findIndex(
        (item) => (item.cartItemId || getCartItemKey(item.product)) === itemKey
      );
      let newPrice = product.price;
      const newQty = existingIndex > -1 ? prev[existingIndex].quantity + quantity : quantity;
      if (Array.isArray(product.wholesaleTiers)) {
        const matchedTier = [...product.wholesaleTiers]
          .sort((a, b) => (b.minQty || 0) - (a.minQty || 0))
          .find((t) => newQty >= (t.minQty || 0));
        if (matchedTier && matchedTier.price) {
          newPrice = matchedTier.price;
        }
      }

      if (existingIndex > -1) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          cartItemId: itemKey,
          quantity: newQty,
          price: newPrice,
          product: {
            ...updated[existingIndex].product,
            ...product,
            price: newPrice,
          },
        };
        return updated;
      }
      return [...prev, { cartItemId: itemKey, product, quantity, price: newPrice }];
    });

    trackAddToCart(product, quantity);
  };

  const removeFromCart = (targetId) => {
    trackRemoveFromCart(targetId);
    setCart((prev) =>
      prev.filter((item) => {
        const itemKey = item.cartItemId || getCartItemKey(item.product);
        return itemKey !== targetId && item.product?.id !== targetId;
      })
    );
    addToast('Item removed from cart', 'info');
  };

  const updateCartQty = (targetId, newQty) => {
    if (newQty <= 0) {
      removeFromCart(targetId);
      return;
    }
    setCart((prev) =>
      prev.map((item) => {
        const itemKey = item.cartItemId || getCartItemKey(item.product);
        if (itemKey === targetId || item.product?.id === targetId) {
          let price = item.product.price;
          if (Array.isArray(item.product.wholesaleTiers)) {
            const matchedTier = [...item.product.wholesaleTiers]
              .sort((a, b) => (b.minQty || 0) - (a.minQty || 0))
              .find((t) => newQty >= (t.minQty || 0));
            if (matchedTier && matchedTier.price) {
              price = matchedTier.price;
            }
          }
          return { ...item, cartItemId: itemKey, quantity: newQty, price };
        }
        return item;
      })
    );
  };

  const clearCart = () => {
    setCart([]);
  };

  // Coupon Application
  const applyCoupon = async (code) => {
    if (!code) return { success: false, message: 'Please enter promo code' };
    const enteredCodes = String(code).split(',').map((value) => value.trim().toUpperCase()).filter(Boolean);
    const requestedCodes = siteSettings.couponSettings?.allowCouponStacking && appliedCoupon?.code
      ? [...new Set([...String(appliedCoupon.code).split(','), ...enteredCodes].map((value) => value.trim()).filter(Boolean))]
      : [...new Set(enteredCodes)];
    const requestedCode = requestedCodes.join(',');
    if (!requestedCode) return { success: false, message: 'Please enter promo code' };
    try {
      const { data } = await api.validateCoupon({
        items: cart.map((item) => ({
          product: { id: item.product?.id ?? item.id, variantSelection: item.product?.variantSelection || undefined },
          quantity: item.quantity,
        })),
        couponCode: requestedCode,
        includeUnloading: Boolean(isUnloadingSelected),
      });
      const foundCoupon = data.coupon;
      const calculatedDiscount = Number(data.discountAmount) || 0;
      setAppliedCoupon({
        ...foundCoupon,
        code: requestedCode,
        discountType: 'flat',
        discountPercentage: 0,
        flatAmount: calculatedDiscount,
        discountAmount: calculatedDiscount,
      });
      addToast(`Coupon${requestedCodes.length > 1 ? 's' : ''} applied! Saved ₹${calculatedDiscount.toLocaleString('en-IN')}`, 'success');
      return { success: true, discountAmount: calculatedDiscount, coupon: foundCoupon };
    } catch (error) {
      const message = error.message || 'This coupon code is invalid';
      addToast(message, 'warning');
      return { success: false, message };
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    addToast('Coupon removed', 'info');
  };

  // Partner code (e.g. shared by a plumber/electrician): pays the code's owner a wallet
  // commission once a qualifying order using it is delivered - never a discount to the
  // customer placing the order, so it never affects pricing shown at checkout.
  const applyPartnerCode = async (code) => {
    const cleanCode = String(code || '').trim().toUpperCase();
    if (!cleanCode) return { success: false, message: 'Please enter a partner code' };
    try {
      const { data } = await api.validatePartnerCode(cleanCode);
      setAppliedPartnerCode(data);
      addToast(`Partner code ${data.code} applied`, 'success');
      return { success: true, partnerCode: data };
    } catch (error) {
      const message = error.message || 'This partner code is invalid';
      addToast(message, 'warning');
      return { success: false, message };
    }
  };

  const removePartnerCode = () => {
    setAppliedPartnerCode(null);
    addToast('Partner code removed', 'info');
  };

  // Wishlist Operations
  const toggleWishlist = (product) => {
    setWishlist((prev) => {
      const exists = prev.some((item) => item.id === product.id);
      if (exists) {
        addToast(`Removed ${product.name} from Wishlist`, 'info');
        return prev.filter((item) => item.id !== product.id);
      } else {
        addToast(`Saved ${product.name} to Wishlist`, 'success');
        return [...prev, product];
      }
    });
  };

  const isInWishlist = (productId) => {
    return wishlist.some((item) => item.id === productId);
  };

  // Order Operations
  // Place an order. The server prices it from its own product data (the numbers shown at
  // checkout come from the same rules) and, for online orders, confirms the Razorpay
  // payment. Only the customer's choices and delivery details are sent. Throws with a
  // readable message when the order is not accepted.
  const placeOrder = async (orderData = {}) => {
    const paymentMethod = orderData.paymentMethod || 'Cash on Delivery (Pay on Site)';
    const isOnline = /online|upi|card|net ?banking|wallet/i.test(paymentMethod) && !/cash/i.test(paymentMethod);
    const siteAddress = orderData.siteAddress || addresses[0];
    const orderItems = orderData.items && orderData.items.length > 0 ? orderData.items : [...cart];
    const now = new Date();
    const deliveryInfo = getDeliverySchedule(now, siteSettings);

    const request = {
      items: orderItems.map((item) => ({
        product: {
          id: item.product?.id ?? item.id,
          variantSelection: item.product?.variantSelection || undefined,
        },
        quantity: item.quantity,
      })),
      couponCode: appliedCoupon?.code || null,
      partnerCode: appliedPartnerCode?.code || null,
      deliveryOption: orderData.deliveryOption || 'normal',
      paymentMethod,
      customerName: user?.name || siteAddress?.recipientName || '',
      customerPhone: user?.phone || siteAddress?.phone || '',
      deliverySlot: orderData.deliverySlot || (orderData.deliveryOption === 'express' ? 'Express Delivery' : 'Normal Delivery'),
      vehicleAccess: orderData.siteVehicleAccess || 'Heavy 10-Wheeler Truck Access',
      unloadingNotes: orderData.unloadingNotes || '',
      expectedDelivery: orderData.deliveryOption === 'express' ? (deliveryInfo.isAfter8PM ? `Tomorrow (${deliveryInfo.deliveryDate}), Express in ${siteSettings.expressDeliveryEstimate || '60-90 Mins'}` : `Today (${deliveryInfo.deliveryDate}), Express in ${siteSettings.expressDeliveryEstimate || '60-90 Mins'}`) : deliveryInfo.deliveryMessage,
      deliveryDate: deliveryInfo.deliveryDate,
      deliveryMessage: deliveryInfo.deliveryMessage,
      isAfter8PMOrder: deliveryInfo.isAfter8PM,
      siteAddress,
      shippingAddress: siteAddress,
      date: now.toISOString().split('T')[0],
      time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      ...(isOnline
        ? {
            payment: {
              razorpayOrderId: orderData.razorpayOrderId,
              razorpayPaymentId: orderData.razorpayPaymentId,
              razorpaySignature: orderData.razorpaySignature,
            },
          }
        : {}),
    };

    let newOrder;
    try {
      newOrder = (await api.createOrder(request)).data;
    } catch (err) {
      const message =
        err?.status === 0
          ? 'Cannot reach the server - your order was not placed. Please try again.'
          : err?.message || 'Your order could not be placed. Please try again.';
      addToast(message, 'error', 7000);
      throw new Error(message);
    }

    markSynced('orders', newOrder);
    setOrders((prev) => [newOrder, ...prev.filter((o) => o.id !== newOrder.id)]);

    // Customer notification
    const customerNotification = {
      id: `notif_${Date.now()}`,
      type: 'delivery',
      title: `Order Placed Successfully (${newOrder.id})`,
      message: `Your material order for ₹${Number(newOrder.grandTotal || 0).toLocaleString('en-IN')} is confirmed for delivery. Payment: ${newOrder.payment?.method || paymentMethod}.`,
      time: 'Just now',
      unread: true,
      orderId: newOrder.id,
    };
    setNotifications((prev) => [customerNotification, ...prev]);

    // The admin notification is created by the server (see backend notificationHooks) and
    // reaches the admin's own browser via useServerSync's polling, which is also where a
    // real device notification for the admin is triggered (see onNewItems below) - not
    // here, since this code runs in the CUSTOMER's browser and could never reach the admin.

    // "Place Order" is a real click, so this is a valid moment to ask for notification
    // permission if the browser hasn't been asked yet. Asking silently on page load (the
    // old behavior) gets ignored or auto-blocked by most browsers, which is why the
    // customer never saw this confirmation before.
    // The server already sent a real push for this order (see orderController.js) based
    // on whatever token was registered before checkout started. Registering here is too
    // late for this order but sets things up for the next one.
    (getNotificationPermission() === 'default' ? requestNotificationPermission() : Promise.resolve())
      .then((result) => {
        if (result === 'granted' || getNotificationPermission() === 'granted') registerPushToken('user');
        return sendCustomerOrderNotification(newOrder);
      })
      .catch((err) => console.debug('Customer push notification note:', err));

    clearCart();

    // Track e-commerce purchase in Firebase Analytics
    trackPurchase(newOrder);

    addToast(`Order #${newOrder.id} placed successfully! (${isOnline ? 'Online Paid' : 'Cash on Delivery'})`, 'success');
    return newOrder;
  };

  const getOrderById = (id) => {
    if (!id) return orders[0] || INITIAL_ORDERS[0];
    const target = String(id).toLowerCase();
    return orders.find((o) => o.id?.toLowerCase() === target) ||
           INITIAL_ORDERS.find((o) => o.id?.toLowerCase() === target) ||
           orders[0] ||
           INITIAL_ORDERS[0];
  };

  // Returns null for a product that does not exist (e.g. deleted by the admin) - never a
  // different product in its place.
  const getProductById = (id) => {
    if (!id) return null;
    const target = String(id).toLowerCase().trim();
    return (
      products.find((p) => {
        const pId = String(p.id || p._id || '').toLowerCase().trim();
        return (
          pId === target ||
          pId === `prod_${target}` ||
          target === `prod_${pId}` ||
          (p.slug && String(p.slug).toLowerCase().trim() === target)
        );
      }) || null
    );
  };



  // Auth Operations
  // Turn the API's account payload into the profile object the UI uses.
  const profileFromServer = (data, extra = {}) => ({
    id: String(data._id),
    name: data.name,
    email: data.email,
    phone: data.phone || '',
    avatar: data.avatar,
    role: data.role === 'customer' ? 'Customer' : data.role,
    company: data.company || '',
    gstin: data.gstin || '',
    tier: data.tier || 'Standard Builder Tier',
    status: 'Active',
    city: currentCity,
    preferredLanguage: ['en', 'hi'].includes(data.preferredLanguage) ? data.preferredLanguage : 'en',
    ...extra,
  });

  // Shared tail of every successful sign-in.
  const completeSignIn = (profile, token, callback, welcome) => {
    localStorage.setItem('mistri_token', token);
    setUser(profile);
    setIsLoginModalOpen(false);
    addToast(welcome, 'success');
    if (profile.preferredLanguage) setLanguage(profile.preferredLanguage, { skipServerSync: true });

    const execCb = callback || authSuccessCallback;
    if (typeof execCb === 'function') {
      execCb(profile);
      setAuthSuccessCallback(null);
    }
    return { success: true, user: profile };
  };

  const loginWithGoogle = async (callback = null) => {
    let result;
    try {
      result = await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error('Google Sign-In error:', err);
      if (err.code === 'auth/popup-closed-by-user') {
        addToast('Google Sign-In was cancelled.', 'warning');
      } else if (err.code === 'auth/popup-blocked') {
        addToast('Google popup was blocked by browser. Please allow popups.', 'error');
      } else {
        addToast(err.message || 'Google Sign-In failed', 'error');
      }
      throw err;
    }

    // The server verifies the Google identity and returns this customer's account.
    try {
      const idToken = await result.user.getIdToken();
      const res = await api.firebaseLogin(idToken);
      const profile = profileFromServer(res.data, {
        avatar: res.data.avatar || result.user.photoURL,
        authProvider: 'firebase_google',
      });
      trackUserLogin('google');
      return completeSignIn(profile, res.data.token, callback, `Welcome to MISTRI, ${profile.name}! (Signed in via Google)`);
    } catch (err) {
      signOut(auth).catch(() => {});
      const message =
        err?.status === 0
          ? 'Cannot reach the server. Please check your connection and try again.'
          : err?.message || 'Google sign-in could not be completed';
      addToast(message, 'error');
      throw new Error(message);
    }
  };

  const login = async (emailOrPhone, password, callback = null) => {
    const identifier = String(emailOrPhone || '').trim();

    // The server is the source of truth for accounts. Firebase is only asked as well so
    // its analytics/session stays in step; its answer does not decide the login.
    if (identifier.includes('@')) {
      signInWithEmailAndPassword(auth, identifier.toLowerCase(), password).catch(() => {});
    }

    let res;
    try {
      res = await api.login(identifier, password);
    } catch (err) {
      const message =
        err?.status === 0
          ? 'Cannot reach the server. Please check your connection and try again.'
          : err?.status === 401
            ? 'Incorrect email/phone or password.'
            : err?.message || 'Login failed. Please try again.';
      throw new Error(message);
    }

    const profile = profileFromServer(res.data);
    trackUserLogin(identifier.includes('@') ? 'email' : 'phone');
    return completeSignIn(profile, res.data.token, callback, `Welcome back, ${profile.name}!`);
  };

  const signup = async (formData, callback = null) => {
    if (!formData.password) {
      throw new Error('Please choose a password.');
    }

    let res;
    try {
      res = await api.register({
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        password: formData.password,
        role: 'customer',
        company: formData.company || '',
        gstin: formData.gstin || '',
        referralCode: formData.referralCode || '',
      });
    } catch (err) {
      const message =
        err?.status === 0
          ? 'Cannot reach the server. Please check your connection and try again.'
          : err?.message || 'Registration failed. Please try again.';
      throw new Error(message);
    }

    // Also create the Firebase account for its email features; failure here is not fatal.
    if (formData.email) {
      createUserWithEmailAndPassword(auth, formData.email, formData.password).catch(() => {});
    }

    const profile = profileFromServer(res.data, { company: formData.company || '', gstin: formData.gstin || '' });
    trackUserSignUp('email_or_form');
    return completeSignIn(profile, res.data.token, callback, `Account created successfully! Welcome to MISTRI, ${profile.name}.`);
  };

  const logout = () => {
    signOut(auth).catch(() => {});
    setUser(null);
    try {
      localStorage.removeItem('mistri_current_user');
      localStorage.removeItem('mistri_token');
    } catch (e) {}
    addToast('Logged out of your MISTRI account', 'info');
  };

  // Exclusive Admin Authentication Handler
  const adminLogin = async (email, password) => {
    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanPassword = (password || '').trim();

    if (!cleanEmail || !cleanPassword) {
      addToast('Please enter both Administrator Email and Password', 'warning');
      return { success: false, message: 'Please enter both email and password' };
    }

    // The server is the only judge of administrator credentials; nothing secret ships
    // in the browser bundle, and without a token the admin panel could not save.
    try {
      const res = await api.login(cleanEmail, cleanPassword);
      const data = res?.data;
      if (!data?.token || data.role !== 'admin') {
        addToast('Access Denied: this account is not an administrator', 'error');
        return { success: false, message: 'This account is not an administrator' };
      }

      localStorage.setItem('mistri_admin_token', data.token);
      const authAdmin = {
        id: String(data._id),
        name: data.name || 'Administrator',
        company: 'MISTRI Platform Admin HQ',
        email: data.email,
        phone: data.phone || '',
        role: 'Admin',
        tier: 'Root Administrator (Full Access)',
        status: 'Active',
      };
      setAdminUser(authAdmin);
      addToast('Administrator authenticated successfully! Welcome back.', 'success');
      return { success: true, user: authAdmin };
    } catch (err) {
      const message =
        err?.status === 0
          ? 'Cannot reach the server. Please check your connection and try again.'
          : 'Access Denied: Invalid administrator email or password';
      addToast(message, 'error');
      return { success: false, message };
    }
  };

  const adminLogout = () => {
    setAdminUser(null);
    try {
      localStorage.removeItem('mistri_admin_token');
      localStorage.removeItem('mistri_admin_user');
    } catch (e) {}
    addToast('Administrator session ended', 'info');
  };

  // Auth Gate: Checks if user is logged in before proceeding with ordering / bookings
  const requireAuth = (actionCallback) => {
    if (user) {
      if (typeof actionCallback === 'function') actionCallback(user);
      return true;
    }

    addToast('Please sign in or create an account to proceed with your order', 'warning');
    openLoginModal('login', actionCallback);
    return false;
  };

  // =========================================================================
  // ADMIN PANEL DYNAMIC MANAGEMENT CRUD FUNCTIONS
  // =========================================================================

  // 1. PRODUCT CRUD
  const addProduct = async (newProduct) => {
    const id = newProduct.id || `prod_${Date.now()}`;
    const name = newProduct.name || 'New Construction Material';
    const slug = newProduct.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const price = Number(newProduct.price) >= 0 ? Number(newProduct.price) : 0;
    const mrp = Number(newProduct.mrp) > 0 ? Number(newProduct.mrp) : Math.round((price || 300) * 1.25);
    const stockCount = newProduct.stockCount !== undefined && newProduct.stockCount !== '' && !isNaN(newProduct.stockCount) ? Number(newProduct.stockCount) : 500;
    const inStock = newProduct.status === 'OUT_OF_STOCK' || stockCount <= 0 ? false : (newProduct.inStock !== undefined ? Boolean(newProduct.inStock) : true);
    const category = newProduct.category || categories[0]?.name || 'Cement';
    const matchedCategory = categories.find((c) => c.name?.toLowerCase() === category.toLowerCase() || c.slug === newProduct.categorySlug);
    const categorySlug = newProduct.categorySlug || matchedCategory?.slug || category.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const image = newProduct.image || 'https://images.unsplash.com/photo-1590069261209-f8e9b8642343?auto=format&fit=crop&q=80&w=800';

    const created = {
      rating: 4.8,
      reviewsCount: 0,
      freeDelivery: true,
      freeDeliveryMin: 500,
      minOrderQty: 1,
      hasOptions: false,
      optionsCount: 0,
      isFeatured: true,
      isPopular: true,
      section: matchedCategory?.section || matchedCategory?.sectionName || 'Civil & Interiors',
      brand: newProduct.brand || 'UltraTech',
      unit: newProduct.unit || 'Standard Unit',
      description: newProduct.description || `${name} - High performance genuine building material supplied with manufacturer certificate.`,
      ...newProduct,
      id,
      name,
      slug,
      price,
      mrp,
      stockCount,
      inStock,
      category,
      categorySlug,
      image,
      gallery: Array.isArray(newProduct.gallery) && newProduct.gallery.length > 0 ? newProduct.gallery : [image],
    };

    setProducts((prev) => [created, ...prev.filter((p) => p.id !== id)]);

    try {
      await api.createProduct(created);
      markSynced('products', created);
      addToast(`Product "${created.name}" saved to database!`, 'success');
    } catch (err) {
      console.warn('Backend product save warning:', err);
      if (err?.status === 401 || err?.status === 403) {
        addToast(`Product added locally, but admin token is missing or expired. Please re-login as Admin to save to Database.`, 'warning', 7000);
      } else {
        addToast(`Product saved locally. Server sync will retry in the background.`, 'info');
      }
    }

    return created;
  };

  const updateProduct = async (id, updatedFields) => {
    let updatedDoc = null;
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id === id) {
          const updated = { ...p, ...updatedFields };
          if (updatedFields.price !== undefined) updated.price = Number(updatedFields.price) || 0;
          if (updatedFields.mrp !== undefined) updated.mrp = Number(updatedFields.mrp) || 0;
          if (updatedFields.stockCount !== undefined) updated.stockCount = Number(updatedFields.stockCount) || 0;
          if (updatedFields.status === 'OUT_OF_STOCK') updated.inStock = false;
          updatedDoc = updated;
          return updated;
        }
        return p;
      })
    );

    if (updatedDoc) {
      try {
        await api.updateProduct(id, updatedFields);
        markSynced('products', updatedDoc);
        addToast('Product updated successfully in database', 'success');
      } catch (err) {
        console.warn('Backend product update warning:', err);
        if (err?.status === 401 || err?.status === 403) {
          addToast('Change NOT saved - admin token is missing or expired. Please re-login as Admin.', 'error', 8000);
        } else {
          // This must look like a failure, not a success - it previously showed a
          // reassuring "updated locally" message on ANY error, so a failed save was
          // indistinguishable from a real one until the change reverted on refresh.
          addToast(`Change NOT saved to database: ${err?.message || 'unknown error'}. It will revert on refresh.`, 'error', 9000);
        }
      }
    }
  };

  const deleteProduct = async (id) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
    try {
      await api.deleteProduct(id);
      addToast('Product removed from catalog and database', 'info');
    } catch (err) {
      console.warn('Backend product delete warning:', err);
      if (err?.status === 401 || err?.status === 403) {
        addToast('NOT deleted from the database - admin token is missing or expired. It will reappear on refresh.', 'error', 8000);
      } else {
        addToast(`NOT deleted from the database: ${err?.message || 'unknown error'}. It will reappear on refresh.`, 'error', 9000);
      }
    }
  };

  const toggleProductStock = (id) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, inStock: !p.inStock } : p))
    );
    addToast('Product stock status toggled', 'success');
  };

  const toggleProductFeatured = (id) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, isFeatured: !p.isFeatured } : p))
    );
    addToast('Product featured status toggled', 'success');
  };

  // 2. CATEGORY CRUD
  const addCategory = async (newCat) => {
    const id = newCat.id || `cat_${Date.now()}`;
    const slug = newCat.slug || newCat.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const sectionName = newCat.section || 'Civil & Interiors';
    const created = {
      id,
      slug,
      itemCount: '25+ Products',
      subcategories: Array.isArray(newCat.subcategories) ? newCat.subcategories : [],
      ...newCat,
      section: sectionName,
    };
    setCategories((prev) => [created, ...prev]);

    try {
      await api.createCategory(created);
      markSynced('categories', created);
      addToast(`Category "${created.name}" saved to database!`, 'success');
    } catch (err) {
      console.warn('Backend category save warning:', err);
      if (err?.status === 401 || err?.status === 403) {
        addToast(`Category created locally, but admin token is missing or expired. Please re-login as Admin.`, 'warning', 7000);
      } else {
        // Any other failure (validation, network, server error) must surface too - it was
        // silently swallowed before, so the category looked saved until a refresh revealed
        // it never actually reached the database.
        addToast(`Category NOT saved to database: ${err?.message || 'unknown error'}. It will disappear on refresh.`, 'error', 9000);
      }
    }

    // Also update or create matching category section
    setCategorySections((prev) => {
      const existing = prev.find(
        (sec) =>
          sec.id === newCat.sectionId ||
          (sec.title && sec.title.toLowerCase() === sectionName.toLowerCase()) ||
          (sec.name && sec.name.toLowerCase() === sectionName.toLowerCase())
      );
      if (existing) {
        return prev.map((sec) =>
          sec.id === existing.id
            ? { ...sec, categories: [...(sec.categories || []), created] }
            : sec
        );
      } else {
        const newSecObj = {
          id: newCat.sectionId || `sec_${Date.now()}`,
          title: sectionName,
          slug: sectionName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          description: `All products under ${sectionName}`,
          image: newCat.image || 'https://images.unsplash.com/photo-1541888946425-d0fbb18086f6?auto=format&fit=crop&q=80&w=600',
          categories: [created],
          isActive: true,
        };
        api.collection.save('/category-sections', newSecObj.id, newSecObj, { auth: 'admin' })
          .then(() => markSynced('categorySections', newSecObj))
          .catch((err) => {
            console.warn('Backend section save warning:', err);
            addToast(`New section "${sectionName}" NOT saved to database: ${err?.message || 'unknown error'}. It will disappear on refresh.`, 'error', 9000);
          });
        return [newSecObj, ...prev];
      }
    });

    return created;
  };

  const updateCategory = async (id, updatedFields) => {
    let updatedDoc = null;
    setCategories((prev) =>
      prev.map((c) => {
        if (c.id === id) {
          const updated = { ...c, ...updatedFields };
          updatedDoc = updated;
          return updated;
        }
        return c;
      })
    );
    if (updatedDoc) {
      try {
        await api.updateCategory(id, updatedFields);
        markSynced('categories', updatedDoc);
        addToast('Category updated in database', 'success');
      } catch (err) {
        console.warn('Backend category update warning:', err);
        if (err?.status === 401 || err?.status === 403) {
          addToast('Change NOT saved - admin token is missing or expired. Please re-login as Admin.', 'error', 8000);
        } else {
          addToast(`Change NOT saved to database: ${err?.message || 'unknown error'}. It will revert on refresh.`, 'error', 9000);
        }
      }
    }
    // Keep the copy stored inside its storefront section in step.
    setCategorySections((prev) =>
      prev.map((sec) =>
        Array.isArray(sec.categories) && sec.categories.some((c) => c?.id === id)
          ? { ...sec, categories: sec.categories.map((c) => (c?.id === id ? { ...c, ...updatedFields } : c)) }
          : sec
      )
    );
  };

  const deleteCategory = async (id) => {
    const target = categories.find((c) => c.id === id || c.slug === id);
    const isTarget = (c) => !!c && (c.id === id || c.slug === id || (target && c.id === target.id));
    setCategories((prev) => prev.filter((c) => c.id !== id && c.slug !== id));
    // Also remove the copy stored inside its storefront section, so it cannot show up there.
    setCategorySections((prev) =>
      prev.map((sec) =>
        Array.isArray(sec.categories) && sec.categories.some(isTarget)
          ? { ...sec, categories: sec.categories.filter((c) => !isTarget(c)) }
          : sec
      )
    );
    try {
      await api.deleteCategory(id);
      addToast('Category deleted from database', 'info');
    } catch (err) {
      console.warn('Backend category delete warning:', err);
      if (err?.status === 401 || err?.status === 403) {
        addToast('NOT deleted from the database - admin token is missing or expired. It will reappear on refresh.', 'error', 8000);
      } else {
        addToast(`NOT deleted from the database: ${err?.message || 'unknown error'}. It will reappear on refresh.`, 'error', 9000);
      }
    }
  };

  // Parent Categories / Sections CRUD
  const addCategorySection = async (newSec) => {
    const id = newSec.id || `sec_${Date.now()}`;
    const title = newSec.title || newSec.name;
    const slug = newSec.slug || title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const created = {
      id,
      title,
      slug,
      description: newSec.description || '',
      image: newSec.image || 'https://images.unsplash.com/photo-1541888946425-d0fbb18086f6?auto=format&fit=crop&q=80&w=600',
      categories: newSec.categories || [],
      isActive: newSec.isActive !== false,
      ...newSec,
    };
    setCategorySections((prev) => [created, ...prev]);

    try {
      await api.collection.save('/category-sections', created.id, created, { auth: 'admin' });
      markSynced('categorySections', created);
      addToast(`Parent Category "${created.title}" saved to database!`, 'success');
    } catch (err) {
      console.warn('Backend section save warning:', err);
      if (err?.status === 401 || err?.status === 403) {
        addToast('Parent Category NOT saved - admin token is missing or expired. Please re-login as Admin.', 'error', 8000);
      } else {
        addToast(`Parent Category NOT saved to database: ${err?.message || 'unknown error'}. It will disappear on refresh.`, 'error', 9000);
      }
    }

    return created;
  };

  const updateCategorySection = async (id, updatedFields) => {
    let updatedDoc = null;
    setCategorySections((prev) =>
      prev.map((s) => {
        if (s.id === id) {
          const updated = { ...s, ...updatedFields };
          updatedDoc = updated;
          return updated;
        }
        return s;
      })
    );
    if (updatedDoc) {
      try {
        await api.collection.save('/category-sections', id, updatedDoc, { auth: 'admin' });
        markSynced('categorySections', updatedDoc);
        addToast('Parent Category updated in database', 'success');
      } catch (err) {
        console.warn('Backend section update warning:', err);
        if (err?.status === 401 || err?.status === 403) {
          addToast('Change NOT saved - admin token is missing or expired. Please re-login as Admin.', 'error', 8000);
        } else {
          addToast(`Change NOT saved to database: ${err?.message || 'unknown error'}. It will revert on refresh.`, 'error', 9000);
        }
      }
    }
  };

  const deleteCategorySection = async (id) => {
    setCategorySections((prev) => prev.filter((s) => s.id !== id));
    try {
      await api.collection.remove('/category-sections', id, { auth: 'admin' });
      addToast('Parent Category removed from database', 'info');
    } catch (err) {
      console.warn('Backend section delete warning:', err);
      if (err?.status === 401 || err?.status === 403) {
        addToast('NOT deleted from the database - admin token is missing or expired. It will reappear on refresh.', 'error', 8000);
      } else {
        addToast(`NOT deleted from the database: ${err?.message || 'unknown error'}. It will reappear on refresh.`, 'error', 9000);
      }
    }
  };

  // Subcategories CRUD
  const addSubCategory = (categoryIdentifier, subName, subImage = '') => {
    setCategories((prev) =>
      prev.map((cat) => {
        if (cat.id === categoryIdentifier || cat.slug === categoryIdentifier || cat.name.toLowerCase() === categoryIdentifier.toLowerCase()) {
          const currentSubs = Array.isArray(cat.subcategories) ? cat.subcategories : [];
          if (!currentSubs.includes(subName)) {
            return {
              ...cat,
              subcategories: [...currentSubs, subName],
              subcategoryImages: {
                ...(cat.subcategoryImages || {}),
                [subName]: subImage,
              },
            };
          }
        }
        return cat;
      })
    );
    addToast(`Subcategory "${subName}" added!`, 'success');
  };

  const updateSubCategory = (categoryIdentifier, oldName, newName, newImage = null) => {
    setCategories((prev) =>
      prev.map((cat) => {
        if (cat.id === categoryIdentifier || cat.slug === categoryIdentifier || cat.name.toLowerCase() === categoryIdentifier.toLowerCase()) {
          const currentSubs = Array.isArray(cat.subcategories) ? cat.subcategories : [];
          const updatedSubs = currentSubs.map((s) => (s === oldName ? newName : s));
          const subImages = { ...(cat.subcategoryImages || {}) };
          if (newImage !== null) {
            delete subImages[oldName];
            subImages[newName] = newImage;
          } else if (subImages[oldName]) {
            subImages[newName] = subImages[oldName];
            delete subImages[oldName];
          }
          return {
            ...cat,
            subcategories: updatedSubs,
            subcategoryImages: subImages,
          };
        }
        return cat;
      })
    );
    addToast(`Subcategory updated!`, 'success');
  };

  const deleteSubCategory = (categoryIdentifier, subName) => {
    setCategories((prev) =>
      prev.map((cat) => {
        if (cat.id === categoryIdentifier || cat.slug === categoryIdentifier || cat.name.toLowerCase() === categoryIdentifier.toLowerCase()) {
          const currentSubs = Array.isArray(cat.subcategories) ? cat.subcategories : [];
          const subImages = { ...(cat.subcategoryImages || {}) };
          delete subImages[subName];
          return {
            ...cat,
            subcategories: currentSubs.filter((s) => s !== subName),
            subcategoryImages: subImages,
          };
        }
        return cat;
      })
    );
    addToast(`Subcategory "${subName}" deleted`, 'info');
  };

  // 3. ORDERS & LIVE LOGISTICS CRUD
  const updateOrderStatus = (orderId, status, statusCode) => {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id === orderId) {
          return {
            ...o,
            status,
            statusCode: statusCode || status.toLowerCase().replace(/\s+/g, '-'),
          };
        }
        return o;
      })
    );
    addToast(`Order ${orderId} status set to "${status}"`, 'success');
  };

  const decideIncomingOrder = (orderId, decision) => {
    const rejected = decision === 'rejected';
    // Stop before updating state so the click silences the ringtone immediately.
    stopOrderNotificationSound();
    setOrders((prev) => prev.map((order) => String(order.id) === String(orderId)
      ? {
          ...order,
          adminDecision: rejected ? 'rejected' : 'accepted',
          adminDecisionAt: new Date().toISOString(),
          ...(rejected ? { status: 'Cancelled', statusCode: 'cancelled' } : {}),
        }
      : order));
    resolveIncomingOrderAlert(orderId);
    addToast(rejected ? `Order ${orderId} rejected` : `Order ${orderId} accepted`, rejected ? 'info' : 'success');
  };

  const updateOrderTracking = (orderId, currentStep, customSteps = null) => {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id === orderId) {
          const updatedSteps = customSteps || o.tracking?.steps?.map((step, idx) => ({
            ...step,
            done: idx < currentStep,
            time: idx === currentStep - 1 ? 'Updated Live' : (idx < currentStep ? 'Completed' : 'Pending'),
          })) || [];

          return {
            ...o,
            tracking: {
              ...(o.tracking || {}),
              currentStep,
              steps: updatedSteps,
            },
          };
        }
        return o;
      })
    );
    addToast(`Live tracking step for ${orderId} set to step ${currentStep}`, 'success');
  };

  const updateOrderDriver = (orderId, driverData) => {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id === orderId) {
          return {
            ...o,
            tracking: {
              ...(o.tracking || {}),
              driverName: driverData.driverName || o.tracking?.driverName,
              driverPhone: driverData.driverPhone || o.tracking?.driverPhone,
              vehicleNumber: driverData.vehicleNumber || o.tracking?.vehicleNumber,
              liveEtaMinutes: driverData.liveEtaMinutes || o.tracking?.liveEtaMinutes,
            },
          };
        }
        return o;
      })
    );
    addToast(`Driver & Logistics for ${orderId} updated`, 'success');
  };

  const updateOrderPayment = (orderId, paymentStatus) => {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id === orderId) {
          return {
            ...o,
            payment: {
              ...(o.payment || {}),
              status: paymentStatus,
            },
          };
        }
        return o;
      })
    );
    addToast(`Payment status for ${orderId} set to "${paymentStatus}"`, 'success');
  };

  const deleteOrder = (orderId) => {
    setOrders((prev) => prev.filter((o) => o.id !== orderId));
    addToast(`Order ${orderId} deleted from records`, 'info');
  };

  // 4. SERVICES & MISTRIS CRUD
  const addService = (newService) => {
    const id = `srv_${Date.now()}`;
    const slug = newService.slug || newService.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const created = {
      id,
      slug,
      rating: 4.9,
      reviewCount: 0,
      isPopular: false,
      features: ['Genuine parts', '30-day warranty', 'Verified technician'],
      ...newService,
    };
    setServices((prev) => [created, ...prev]);
    addToast(`Service "${created.title}" added!`, 'success');
    return created;
  };

  const updateService = (id, updatedFields) => {
    setServices((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...updatedFields } : s))
    );
    addToast('Service updated successfully', 'success');
  };

  const deleteService = (id) => {
    setServices((prev) => prev.filter((s) => s.id !== id));
    addToast('Service removed', 'info');
  };

  const addMistri = (newMistri) => {
    const id = `mst_${Date.now()}`;
    const created = {
      id,
      rating: 4.9,
      reviewCount: 0,
      jobsCompleted: 0,
      isVerified: true,
      isAvailable: true,
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=300',
      serviceAreas: ['Vijay Nagar', 'Super Corridor', 'Palasia'],
      specializations: ['General Repairs', 'Installation'],
      ...newMistri,
    };
    setMistris((prev) => [created, ...prev]);
    addToast(`Mistri "${created.fullName}" registered!`, 'success');
    return created;
  };

  const updateMistri = (id, updatedFields) => {
    setMistris((prev) =>
      prev.map((m) => (m.id === id ? { ...m, ...updatedFields } : m))
    );
    addToast('Technician profile updated', 'success');
  };

  const deleteMistri = (id) => {
    setMistris((prev) => prev.filter((m) => m.id !== id));
    addToast('Technician removed from directory', 'info');
  };

  const toggleMistriAvailability = (id) => {
    setMistris((prev) =>
      prev.map((m) => (m.id === id ? { ...m, isAvailable: !m.isAvailable } : m))
    );
    addToast('Technician availability toggled', 'success');
  };

  const toggleMistriVerified = (id) => {
    setMistris((prev) =>
      prev.map((m) => (m.id === id ? { ...m, isVerified: !m.isVerified } : m))
    );
    addToast('Technician verification status updated', 'success');
  };

  // 5. BOOKINGS CRUD
  const addBooking = (bookingData) => {
    const id = `BKG-${Math.floor(10000 + Math.random() * 90000)}`;
    const created = {
      id,
      createdAt: new Date().toISOString(),
      status: 'Pending',
      paymentStatus: 'Pending',
      mistriName: 'Unassigned',
      ...bookingData,
    };
    setBookings((prev) => [created, ...prev]);
    addToast(`Service booking ${id} scheduled!`, 'success');
    return created;
  };

  const updateBookingStatus = (id, newStatus) => {
    setBookings((prev) =>
      prev.map((b) => (b.id === id ? { ...b, status: newStatus } : b))
    );
    addToast(`Booking ${id} status set to "${newStatus}"`, 'success');
  };

  const assignMistriToBooking = (bookingId, mistriId, mistriName) => {
    setBookings((prev) =>
      prev.map((b) => (b.id === bookingId ? { ...b, mistriId, mistriName, status: 'Confirmed' } : b))
    );
    addToast(`Assigned ${mistriName} to booking ${bookingId}`, 'success');
  };

  const deleteBooking = (id) => {
    setBookings((prev) => prev.filter((b) => b.id !== id));
    addToast(`Booking ${id} removed`, 'info');
  };

  // 6. USERS & CONTRACTORS CRUD
  const addUser = (newUserData) => {
    const id = `usr_${Date.now()}`;
    const created = {
      id,
      status: 'Active',
      totalOrders: 0,
      totalSpend: 0,
      tier: newUserData.tier || 'Standard Builder Tier',
      ...newUserData,
    };
    setUsersList((prev) => [created, ...prev]);
    addToast(`User account for "${created.name}" created!`, 'success');
    return created;
  };

  const updateUser = (id, updatedFields) => {
    setUsersList((prev) =>
      prev.map((u) => (u.id === id ? { ...u, ...updatedFields } : u))
    );
    // If updating current active user
    if (user && user.id === id) {
      setUser((prev) => ({ ...prev, ...updatedFields }));
    }
    addToast('User details updated', 'success');
  };

  const deleteUser = (id) => {
    setUsersList((prev) => prev.filter((u) => u.id !== id));
    addToast('User account removed', 'info');
  };

  const updateUserTier = (id, newTier) => {
    setUsersList((prev) =>
      prev.map((u) => (u.id === id ? { ...u, tier: newTier } : u))
    );
    if (user && user.id === id) {
      setUser((prev) => ({ ...prev, tier: newTier }));
    }
    addToast(`Contractor tier updated to "${newTier}"`, 'success');
  };

  const toggleUserStatus = (id) => {
    let nextStatus = 'Active';
    setUsersList((prev) =>
      prev.map((u) => {
        if (u.id === id) {
          nextStatus = u.status === 'Active' ? 'Deactivated' : 'Active';
          return { ...u, status: nextStatus };
        }
        return u;
      })
    );
    addToast(`User account status set to ${nextStatus}`, 'info');
  };

  // 7. COUPONS CRUD
  // Send a notification to everyone, or to one named customer. Persisted on the server
  // (so it is there next time that person opens the app) and pushed to their device(s)
  // right away if they have push enabled.
  const sendUserNotification = async ({ audience, userId, title, message }) => {
    try {
      const res = await api.sendUserNotification({ audience, userId, title, message });
      setSentNotifications((prev) => [res.data, ...prev]);
      const who = audience === 'all' ? 'everyone' : res.data.userName || 'the selected user';
      const devices = res.recipientDevices || 0;
      addToast(
        `Sent to ${who}${devices ? ` - reached ${devices} device${devices === 1 ? '' : 's'} instantly` : ' - saved, will show next time they open the app'}`,
        'success'
      );
      return res.data;
    } catch (err) {
      addToast(err.message || 'Could not send the notification', 'error');
      throw err;
    }
  };

  const loadSentNotifications = async () => {
    try {
      const res = await api.getSentNotifications();
      setSentNotifications(res?.data || []);
    } catch (err) {
      // Admin panel just shows an empty history; not worth surfacing.
    }
  };

  const addCoupon = async (newCoupon) => {
    const cleanCode = String(newCoupon.code || '').toUpperCase().trim();
    if (!cleanCode) {
      addToast('Please enter a valid coupon code', 'warning');
      return null;
    }

    const created = {
      isActive: newCoupon.isActive !== false,
      usageCount: Number(newCoupon.usageCount) || 0,
      discountType: newCoupon.discountType || (newCoupon.flatAmount ? 'flat' : 'percentage'),
      discountPercentage: Number(newCoupon.discountPercentage) || 0,
      flatAmount: Number(newCoupon.flatAmount || newCoupon.discountAmount) || 0,
      minOrderValue: Number(newCoupon.minOrderValue) || 0,
      maxDiscount: Number(newCoupon.maxDiscount) || 0,
      description: newCoupon.description || '',
      badge: newCoupon.badge || '',
      expiryDate: newCoupon.expiryDate || null,
      scope: newCoupon.scope || 'All Customers',
      ...newCoupon,
      code: cleanCode,
    };

    try {
      await api.createCoupon(created);
      setCoupons((prev) => [created, ...prev.filter((c) => c.code?.toUpperCase() !== cleanCode)]);
      markSynced('coupons', created);
      addToast(`Coupon "${created.code}" created and saved to database!`, 'success');
      return created;
    } catch (err) {
      addToast(err.message || `Could not create coupon "${created.code}"`, 'error');
      return null;
    }
  };

  const updateCoupon = async (code, updatedFields) => {
    const cleanCode = String(code || '').toUpperCase().trim();
    let updatedDoc = null;

    const current = coupons.find((c) => c.code?.toUpperCase() === cleanCode);
    if (!current) return null;
    updatedDoc = { ...current, ...updatedFields, code: cleanCode };
    try {
      await api.updateCoupon(cleanCode, updatedDoc);
      setCoupons((prev) => prev.map((c) => c.code?.toUpperCase() === cleanCode ? updatedDoc : c));
      markSynced('coupons', updatedDoc);
      addToast(`Coupon "${cleanCode}" updated in database`, 'success');
      return updatedDoc;
    } catch (err) {
      addToast(err.message || `Could not update coupon "${cleanCode}"`, 'error');
      return null;
    }
  };

  const deleteCoupon = async (code) => {
    const cleanCode = String(code || '').toUpperCase().trim();
    try {
      await api.deleteCoupon(cleanCode);
      setCoupons((prev) => prev.filter((c) => c.code?.toUpperCase() !== cleanCode));
      addToast(`Coupon "${cleanCode}" removed from database`, 'info');
      return true;
    } catch (err) {
      addToast(err.message || `Could not delete coupon "${cleanCode}"`, 'error');
      return false;
    }
  };

  const toggleCouponStatus = async (code) => {
    const cleanCode = String(code || '').toUpperCase().trim();
    const target = coupons.find((c) => c.code?.toUpperCase() === cleanCode);
    if (!target) return;

    const nextActive = !target.isActive;
    await updateCoupon(cleanCode, { isActive: nextActive });
  };

  // 8. QUOTATIONS CRUD
  const addQuotation = (quoteData) => {
    const id = `QUO-${Math.floor(1000 + Math.random() * 9000)}`;
    const created = {
      id,
      createdAt: new Date().toISOString(),
      status: 'Received',
      estimatedTotal: 0,
      adminNotes: 'Awaiting engineering assessment',
      ...quoteData,
    };
    setQuotations((prev) => [created, ...prev]);
    addToast(`Quotation inquiry ${id} submitted! Specialist will call shortly.`, 'success');
    return created;
  };

  const updateQuotationStatus = (id, status, adminNotes = '', estimatedTotal = null) => {
    setQuotations((prev) =>
      prev.map((q) => {
        if (q.id === id) {
          return {
            ...q,
            status,
            adminNotes: adminNotes || q.adminNotes,
            estimatedTotal: estimatedTotal !== null ? estimatedTotal : q.estimatedTotal,
          };
        }
        return q;
      })
    );
    addToast(`Quotation ${id} updated to "${status}"`, 'success');
  };

  const deleteQuotation = (id) => {
    setQuotations((prev) => prev.filter((q) => q.id !== id));
    addToast(`Quotation ${id} removed`, 'info');
  };

  // 9. BANNERS CRUD
  const addBanner = (newBanner) => {
    const id = `bnr_${Date.now()}`;
    const created = { id, isActive: true, ...newBanner };
    setBanners((prev) => [created, ...prev]);
    addToast('Hero banner added to homepage slider', 'success');
    return created;
  };

  const updateBanner = (id, updatedFields) => {
    setBanners((prev) =>
      prev.map((b) => (b.id === id ? { ...b, ...updatedFields } : b))
    );
    addToast('Banner updated', 'success');
  };

  const toggleBannerStatus = (id) => {
    setBanners((prev) =>
      prev.map((b) => (b.id === id ? { ...b, isActive: !b.isActive } : b))
    );
    addToast('Banner status updated', 'info');
  };

  const deleteBanner = (id) => {
    setBanners((prev) => prev.filter((b) => b.id !== id));
    addToast('Banner removed', 'info');
  };

  // 10. FAQS CRUD
  const addFaq = (categoryName, newQuestion) => {
    setFaqs((prev) => {
      const catIndex = prev.findIndex((c) => c.category === categoryName);
      if (catIndex > -1) {
        const updated = [...prev];
        updated[catIndex] = {
          ...updated[catIndex],
          questions: [...updated[catIndex].questions, newQuestion],
        };
        return updated;
      } else {
        return [...prev, { category: categoryName, questions: [newQuestion] }];
      }
    });
    addToast('FAQ item added', 'success');
  };

  const updateFaq = (categoryName, qIndex, updatedFaq) => {
    setFaqs((prev) =>
      prev.map((cat) => {
        if (cat.category === categoryName) {
          const updatedQs = [...cat.questions];
          updatedQs[qIndex] = updatedFaq;
          return { ...cat, questions: updatedQs };
        }
        return cat;
      })
    );
    addToast('FAQ updated', 'success');
  };

  const deleteFaq = (categoryName, qIndex) => {
    setFaqs((prev) =>
      prev.map((cat) => {
        if (cat.category === categoryName) {
          return {
            ...cat,
            questions: cat.questions.filter((_, idx) => idx !== qIndex),
          };
        }
        return cat;
      })
    );
    addToast('FAQ deleted', 'info');
  };

  // 11. SUPPORT MESSAGES CRUD
  const addSupportMessage = (msgData) => {
    const id = `msg_${Date.now()}`;
    const created = {
      id,
      createdAt: new Date().toISOString(),
      status: 'Open',
      ...msgData,
    };
    setSupportMessages((prev) => [created, ...prev]);
    addToast('Your message has been sent to our customer care team!', 'success');
    return created;
  };

  const updateSupportMessageStatus = (id, status) => {
    setSupportMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, status } : m))
    );
    addToast('Support inquiry status updated', 'success');
  };

  // 12. STORE SETTINGS & RESET TO FACTORY DEFAULTS
  // Only updates local state here - the actual "saved" confirmation (or a failure
  // toast) comes from useServerSync's onSettingsSaved/onError once the debounced push
  // to the database actually completes, so typing one field doesn't fire a premature
  // "saved" toast per keystroke while lying about whether it reached the server.
  const updateSiteSettings = (newSettings) => {
    setSiteSettings((prev) => ({ ...prev, ...newSettings }));
  };

  const addCity = (newCity) => {
    if (!newCity || cities.includes(newCity)) return;
    setCities((prev) => [...prev, newCity]);
    addToast(`City "${newCity}" added to delivery network`, 'success');
  };

  const removeCity = (cityToRemove) => {
    setCities((prev) => prev.filter((c) => c !== cityToRemove));
    addToast(`City "${cityToRemove}" removed`, 'info');
  };

  // Site Address Management
  const addAddress = (addr) => {
    const newAddrObj = {
      id: addr.id || `addr_${Date.now()}`,
      title: addr.title || 'Site Location',
      recipientName: addr.recipientName || user?.name || 'Site In-Charge',
      phone: addr.phone || user?.phone || '+91 98260 11223',
      addressLine: addr.addressLine || '',
      locality: addr.locality || '',
      city: addr.city || currentCity || 'Indore',
      state: addr.state || 'Madhya Pradesh',
      pincode: addr.pincode || currentPincode || '452001',
      unloadingNotes: addr.unloadingNotes || '',
      isDefault: addr.isDefault || false,
      ...addr,
    };
    if (newAddrObj.isDefault) {
      if (newAddrObj.pincode) setCurrentPincode(newAddrObj.pincode);
      if (newAddrObj.city) setCurrentCity(newAddrObj.city);
    }
    setAddresses((prev) => {
      const updated = newAddrObj.isDefault
        ? [newAddrObj, ...prev.map((a) => ({ ...a, isDefault: false }))]
        : [newAddrObj, ...prev];
      setStored('saved_addresses', updated);
      return updated;
    });
    addToast('Site address saved successfully!', 'success');
    return newAddrObj;
  };

  const updateAddress = (id, changes) => {
    setAddresses((prev) => {
      const updated = prev.map((address) => address.id === id ? { ...address, ...changes, id } : address);
      setStored('saved_addresses', updated);
      return updated;
    });
    addToast('Delivery address updated', 'success');
  };

  const deleteAddress = (id) => {
    setAddresses((prev) => {
      const updated = prev.filter((a) => a.id !== id);
      setStored('saved_addresses', updated);
      return updated;
    });
    addToast('Address removed', 'info');
  };

  const setDefaultAddress = (id) => {
    setAddresses((prev) => {
      const target = prev.find((a) => a.id === id);
      if (target) {
        if (target.pincode) setCurrentPincode(target.pincode);
        if (target.city) setCurrentCity(target.city);
      }
      const updated = prev.map((a) => ({
        ...a,
        isDefault: a.id === id,
      }));
      setStored('saved_addresses', updated);
      return updated;
    });
    addToast('Default delivery site address updated', 'success');
  };

  // Real-time GPS Geolocation Fetcher with high accuracy reverse geocoding
  const fetchCurrentGpsLocation = async () => {
    setIsDetectingLocation(true);
    addToast('📍 Requesting GPS satellite coordinates...', 'info');

    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        setIsDetectingLocation(false);
        addToast('Geolocation is not supported by your browser', 'error');
        reject(new Error('Geolocation not supported'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          try {
            const { latitude, longitude } = position.coords;
            let detectedCity = currentCity || 'Indore';
            let detectedPincode = currentPincode || '452001';
            let detectedState = 'Madhya Pradesh';
            let detectedRoad = '';
            let detectedArea = '';
            let formattedAddress = `Lat: ${latitude.toFixed(4)}, Lon: ${longitude.toFixed(4)}`;

            // 1. Try reverse geocoding via OpenStreetMap Nominatim
            try {
              const res = await fetch(
                `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&addressdetails=1`,
                { headers: { 'Accept-Language': 'en' } }
              );
              if (res.ok) {
                const data = await res.json();
                if (data && data.address) {
                  const addr = data.address;
                  detectedCity = addr.city || addr.town || addr.county || addr.state_district || addr.village || detectedCity;
                  detectedPincode = addr.postcode ? addr.postcode.replace(/\D/g, '').slice(0, 6) : detectedPincode;
                  detectedState = addr.state || detectedState;
                  detectedRoad = addr.road || addr.suburb || addr.neighbourhood || addr.residential || '';
                  detectedArea = addr.suburb || addr.neighbourhood || addr.commercial || addr.industrial || '';
                  formattedAddress = data.display_name || `${detectedRoad}, ${detectedArea}, ${detectedCity}`;
                }
              }
            } catch (geoErr) {
              console.warn('Nominatim reverse geocode fallback:', geoErr);
              try {
                const bdcRes = await fetch(
                  `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
                );
                if (bdcRes.ok) {
                  const bdcData = await bdcRes.json();
                  detectedCity = bdcData.city || bdcData.locality || detectedCity;
                  detectedPincode = (bdcData.postcode || detectedPincode).replace(/\D/g, '').slice(0, 6);
                  detectedState = bdcData.principalSubdivision || detectedState;
                  formattedAddress = `${bdcData.locality || ''}, ${detectedCity}, ${detectedState}`;
                }
              } catch (bdcErr) {
                console.warn('BDC reverse geocode error:', bdcErr);
              }
            }

            // Create GPS Address Object
            const addressLineText = detectedRoad
              ? `${detectedRoad}${detectedArea ? ', ' + detectedArea : ''}`
              : formattedAddress.split(',').slice(0, 3).join(',');

            const gpsAddress = {
              id: `addr_gps_${Date.now()}`,
              title: 'Current Location (GPS)',
              recipientName: user?.name || 'Site In-Charge',
              phone: user?.phone || '+91 98260 11223',
              addressLine: addressLineText || 'Current Site Location',
              city: detectedCity,
              state: detectedState,
              pincode: detectedPincode,
              isDefault: true,
              isGps: true,
              coordinates: { latitude, longitude },
            };

            // Update state
            setCurrentCity(detectedCity);
            if (detectedPincode && detectedPincode.length === 6) {
              setCurrentPincode(detectedPincode);
            }
            setAddresses((prev) => {
              const updated = [gpsAddress, ...prev.filter((a) => !a.isGps)];
              setStored('saved_addresses', updated);
              return updated;
            });

            setIsDetectingLocation(false);
            addToast(`📍 Location fetched: ${detectedCity} (${detectedPincode})`, 'success');
            resolve(gpsAddress);
          } catch (err) {
            console.error('Error processing GPS coordinates:', err);
            setIsDetectingLocation(false);
            addToast('Could not convert GPS to address. Location fallback applied.', 'warning');
            resolve(null);
          }
        },
        (error) => {
          console.warn('Geolocation error:', error);
          setIsDetectingLocation(false);
          let errMsg = 'Failed to get location';
          if (error.code === 1) {
            errMsg = 'Location permission denied. Please allow GPS access in browser settings.';
          } else if (error.code === 2) {
            errMsg = 'Position unavailable. Checking network location...';
          } else if (error.code === 3) {
            errMsg = 'Location request timed out.';
          }
          addToast(errMsg, 'error');

          // Fallback to IP-based location
          fetch('https://ipapi.co/json/')
            .then((r) => r.json())
            .then((ipData) => {
              if (ipData && ipData.city) {
                const ipCity = ipData.city;
                const ipPin = (ipData.postal || '452001').replace(/\D/g, '').slice(0, 6) || '452001';
                const ipAddress = {
                  id: `addr_ip_${Date.now()}`,
                  title: 'Network Location',
                  recipientName: user?.name || 'Site In-Charge',
                  phone: user?.phone || '+91 98260 11223',
                  addressLine: `${ipData.region || ipCity} Area`,
                  city: ipCity,
                  state: ipData.region || 'Madhya Pradesh',
                  pincode: ipPin,
                  isDefault: true,
                };
                setCurrentCity(ipCity);
                setCurrentPincode(ipPin);
                setAddresses((prev) => [ipAddress, ...prev]);
                addToast(`📍 Network location applied: ${ipCity} (${ipPin})`, 'success');
                resolve(ipAddress);
              }
            })
            .catch(() => {
              reject(error);
            });
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        }
      );
    });
  };

  // Discard this browser's cached copy and reload everything from the server.
  // Deliberately deletes nothing: with MongoDB behind the store, clearing the
  // collections here would delete them for every user.
  const resetToDefaultData = async () => {
    await reloadFromServer();
    addToast('Data reloaded from the server', 'success');
  };

  // Restore the platform settings (only) to their built-in defaults.
  const resetSiteSettings = () => {
    setSiteSettings(INITIAL_SETTINGS);
    addToast('Settings reset to system defaults', 'info');
  };

  // Admin sets an "order" number on a category/product (1 shows first, 2 second, ...).
  // Items with no number set keep their original relative order and sort after every
  // item that does have one. Everything that reads `categories`/`products` from the
  // store automatically gets this order - the sort happens once, here.
  const sortByOrder = (items) =>
    [...items]
      .map((item, index) => ({ item, index }))
      .sort((a, b) => {
        const aHas = a.item.order !== undefined && a.item.order !== null && a.item.order !== '';
        const bHas = b.item.order !== undefined && b.item.order !== null && b.item.order !== '';
        if (aHas && bHas) return Number(a.item.order) - Number(b.item.order) || a.index - b.index;
        if (aHas) return -1;
        if (bHas) return 1;
        return a.index - b.index;
      })
      .map(({ item }) => item);

  const sortedCategories = useMemo(() => sortByOrder(categories), [categories]);
  const sortedProducts = useMemo(() => sortByOrder(products), [products]);

  return (
    <StoreContext.Provider
      value={{
        // Navigation & Admin Tab
        currentView,
        viewParams,
        navigateTo,
        searchQuery,
        setSearchQuery,
        adminActiveTab,
        setAdminActiveTab,

        // Language (English / Hindi)
        language,
        setLanguage,
        t,
        translateDynamic,

        // Location & Cities
        currentCity,
        setCurrentCity,
        currentPincode,
        setCurrentPincode,
        cities,
        addCity,
        removeCity,
        isLocationModalOpen,
        setIsLocationModalOpen,

        // Wallet
        walletBalance,
        setWalletBalance,
        isWalletVisible,
        toggleWalletVisibility,

        // Modals
        optionsModalProduct,
        isOptionsModalOpen,
        openOptionsModal,
        closeOptionsModal,
        isQuotationOpen,
        setIsQuotationOpen,
        isPriceDropOpen,
        setIsPriceDropOpen,
        isCartDrawerOpen,
        setIsCartDrawerOpen,
        isLoginModalOpen,
        setIsLoginModalOpen,
        loginModalMode,
        setLoginModalMode,
        openLoginModal,
        closeLoginModal,
        requireAuth,

        // Current Auth
        user,
        setUser,
        login,
        loginWithGoogle,
        signup,
        logout,

        // Admin Auth
        adminUser,
        setAdminUser,
        adminLogin,
        adminLogout,

        // Cart State & Calculations
        cart,
        addToCart,
        removeFromCart,
        updateCartQty,
        clearCart,
        cartSubtotal,
        cartItemCount,
        appliedCoupon,
        applyCoupon,
        removeCoupon,
        appliedPartnerCode,
        applyPartnerCode,
        removePartnerCode,
        discountAmount,
        cashbackAmount,
        cashbackNote,
        deliveryFee,
        expressDeliveryFee,
        deliveryNote,
        unloadingCharge,
        isUnloadingSelected,
        setIsUnloadingSelected,
        gstAmount,
        isGstInclusive,
        grandTotal,

        // Wishlist
        wishlist,
        toggleWishlist,
        isInWishlist,

        // Addresses & Notifications
        addresses,
        addAddress,
        updateAddress,
        deleteAddress,
        setDefaultAddress,
        fetchCurrentGpsLocation,
        isDetectingLocation,
        notifications,
        setNotifications,
        adminNotifications,
        setAdminNotifications,
        sentNotifications,
        sendUserNotification,
        loadSentNotifications,
        markAdminNotificationRead,
        markAllAdminNotificationsRead,
        clearAdminNotifications,
        playOrderNotificationSound,
        stopOrderNotificationSound,
        incomingOrderAlerts,
        resolveIncomingOrderAlert,
        requestNotificationPermission,
        getNotificationPermission,
        isNotificationSupported,
        registerPushToken,

        // Toast
        toasts,
        addToast,
        removeToast,

        // DYNAMIC PLATFORM DATA & ADMIN CRUD OPERATIONS
        products: sortedProducts,
        isProductsLoaded,
        addProduct,
        updateProduct,
        deleteProduct,
        toggleProductStock,
        toggleProductFeatured,
        getProductById,

        categories: sortedCategories,
        categorySections,
        addCategory,
        updateCategory,
        deleteCategory,
        addCategorySection,
        updateCategorySection,
        deleteCategorySection,
        addSubCategory,
        updateSubCategory,
        deleteSubCategory,

        orders,
        placeOrder,
        getOrderById,
        updateOrderStatus,
        decideIncomingOrder,
        updateOrderTracking,
        updateOrderDriver,
        updateOrderPayment,
        deleteOrder,

        services,
        addService,
        updateService,
        deleteService,

        mistris,
        addMistri,
        updateMistri,
        deleteMistri,
        toggleMistriAvailability,
        toggleMistriVerified,

        bookings,
        addBooking,
        updateBookingStatus,
        assignMistriToBooking,
        deleteBooking,

        usersList,
        addUser,
        updateUser,
        deleteUser,
        updateUserTier,
        toggleUserStatus,

        coupons,
        addCoupon,
        updateCoupon,
        deleteCoupon,
        toggleCouponStatus,

        quotations,
        addQuotation,
        updateQuotationStatus,
        deleteQuotation,

        banners,
        addBanner,
        updateBanner,
        toggleBannerStatus,
        deleteBanner,

        faqs,
        addFaq,
        updateFaq,
        deleteFaq,

        supportMessages,
        addSupportMessage,
        updateSupportMessageStatus,

        siteSettings,
        updateSiteSettings,
        resetToDefaultData,
        resetSiteSettings,

        topBrands: TOP_BRANDS,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
};

export default StoreContext;

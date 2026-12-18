import { useCallback, useEffect, useRef } from 'react';
import api from './api';

/**
 * Keeps the store's collections in step with the MongoDB-backed API.
 *
 * The store's CRUD functions only change React state. This hook loads each collection
 * from the server, then watches it: whenever a collection changes it compares it with
 * the last known server copy and sends just the records that were added, changed or
 * removed. localStorage remains an offline cache for the first paint.
 *
 * Access modes
 *   read:  'public' - anyone          'owner' - a signed-in shopper (their own records) or an admin
 *          'admin'  - admins only
 *   write: 'admin'  - admins only     'owner' - shoppers create their own, admins manage all
 *          'public' - anyone creates, admins manage all      'none' - never written from the app
 */
// `critical: true` collections are what the home page actually needs for first paint
// (products, categories, banners, ...). They're requested immediately. Everything else
// is requested a beat later (see DEFERRED_LOAD_DELAY_MS below) so it doesn't compete with
// them for the browser's ~6 concurrent-connections-per-origin limit - without this, a
// fresh visitor's /products request was queued behind admin-only endpoints like
// /admin/users or /orders that they don't even have permission to read yet.
export const SYNC_COLLECTIONS = [
  { name: 'products', path: '/products', key: 'id', read: 'public', write: 'admin', critical: true },
  { name: 'categories', path: '/categories', key: 'id', read: 'public', write: 'admin', critical: true },
  { name: 'categorySections', path: '/category-sections', key: 'id', read: 'public', write: 'admin', critical: true },
  { name: 'banners', path: '/banners', key: 'id', read: 'public', write: 'admin', critical: true },
  { name: 'services', path: '/services', key: 'id', read: 'public', write: 'admin' },
  // Only the Admin panel's Mistri tab reads this - no live customer-facing page does - so
  // it should not be downloaded by every anonymous visitor, and adminPanelOnly keeps it from
  // firing even for a signed-in admin just browsing the storefront instead of /admin.
  { name: 'mistris', path: '/mistris', key: 'id', read: 'admin', write: 'admin', adminPanelOnly: true },
  { name: 'faqs', path: '/faqs', key: 'category', read: 'public', write: 'admin' },
  { name: 'coupons', path: '/coupons', key: 'code', read: 'public', write: 'admin' },
  {
    name: 'cities',
    path: '/cities',
    key: 'name',
    read: 'public',
    write: 'admin',
    // The store keeps cities as plain strings.
    toServer: (city) => ({ name: city }),
    fromServer: (doc) => doc.name,
    keyOf: (city) => city,
  },
  { name: 'orders', path: '/orders', key: 'id', read: 'owner', write: 'owner', poll: true },
  { name: 'bookings', path: '/bookings', key: 'id', read: 'owner', write: 'owner', poll: true },
  { name: 'quotations', path: '/quotations', key: 'id', read: 'owner', write: 'owner', poll: true },
  { name: 'supportMessages', path: '/support-messages', key: 'id', read: 'admin', write: 'public', poll: true, adminPanelOnly: true },
  // Not adminPanelOnly: this is what lets a new-order alert reach the admin even while
  // they're browsing the storefront instead of /admin, which is the whole point of it.
  { name: 'adminNotifications', path: '/admin/notifications', key: 'id', read: 'admin', write: 'admin', poll: true },
  { name: 'usersList', path: '/admin/users', key: 'id', read: 'admin', write: 'admin', poll: true, adminPanelOnly: true },
];

const PUSH_DELAY_MS = 400;
const DEFERRED_LOAD_DELAY_MS = 250;
const POLL_INTERVAL_MS = 30000;
// How often every visitor re-reads the public catalogue (products, categories, ...), so
// what an admin adds or deletes reaches open storefronts without a reload.
const CATALOG_REFRESH_MS = 60000;
const FOCUS_REFRESH_MIN_GAP_MS = 15000;

// Key-order independent serialisation, so the same record always compares equal.
const stableStringify = (value) => {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value)
      .sort()
      .filter((k) => value[k] !== undefined)
      .map((k) => `${JSON.stringify(k)}:${stableStringify(value[k])}`)
      .join(',')}}`;
  }
  return JSON.stringify(value);
};

const keyFn = (cfg) => cfg.keyOf || ((item) => item?.[cfg.key]);

const toSnapshot = (cfg, items) => {
  const getKey = keyFn(cfg);
  const map = new Map();
  (Array.isArray(items) ? items : []).forEach((item) => {
    const k = getKey(item);
    if (k !== undefined && k !== null && k !== '') map.set(String(k), stableStringify(item));
  });
  return map;
};

const canRead = (cfg, session) => {
  // Admin-dashboard-only data (the Mistri/Users/Support tabs): only fetch it once the
  // admin is actually looking at /admin, not just because they're signed in as admin
  // while browsing the storefront like anyone else.
  if (cfg.adminPanelOnly && !session.isAdminPanelActive) return false;
  return (
    cfg.read === 'public' ||
    (cfg.read === 'owner' && (session.isAdmin || session.isUser)) ||
    (cfg.read === 'admin' && session.isAdmin)
  );
};

/**
 * @param {object}   params.collections  { [name]: [state, setState] } for every SYNC_COLLECTIONS entry
 * @param {Array}    params.settings     [siteSettings, setSiteSettings]
 * @param {Array}    params.account      [{ addresses, wishlist }, { setAddresses, setWishlist }]
 * @param {object}   params.session      { isAdmin, isUser, userKey }
 * @param {Function} params.onError      (message) => void, shown to the person using the app
 * @param {Function} params.onNewItems   (name, items) => void, for records that appeared on the server
 * @param {Function} params.onLoaded     (name, items) => void, after a collection was loaded from the server
 * @param {Function} params.onAuthError  (err, session: 'admin' | 'user') => void, when the server rejects a sign-in
 * @returns {{ reloadFromServer: () => Promise<void>, markSynced: (name: string, item: object) => void }}
 */
export const useServerSync = ({ collections, settings, account, session, onError, onNewItems, onLoaded, onAuthError }) => {
  const snapshots = useRef({}); // name -> Map(key -> serialised record) of the server copy
  const hydrated = useRef({}); // name -> true once loaded, pushes wait for this
  const timers = useRef({});
  const busy = useRef({}); // name -> push in flight
  const pending = useRef({}); // name -> a push is scheduled but not finished
  const previousValues = useRef({});
  const generation = useRef(0); // bumps on sign-in/out so late responses from the old session are ignored
  const latest = useRef({}); // name -> latest state, read by async code
  const settingsSnapshot = useRef(null);
  const accountSnapshot = useRef(null);
  const sessionRef = useRef(session);
  const callbacks = useRef({ onError, onNewItems, onLoaded, onAuthError });

  sessionRef.current = session;
  callbacks.current = { onError, onNewItems, onLoaded, onAuthError };
  SYNC_COLLECTIONS.forEach((cfg) => {
    latest.current[cfg.name] = collections[cfg.name]?.[0];
  });
  latest.current.__settings = settings[0];
  latest.current.__account = account[0];

  const reportError = useCallback((what, err, sessionKind = 'admin') => {
    // Unreachable server: stay quiet, the cached data is still usable.
    if (err?.status === 0) return;
    // A rejected or expired sign-in is a session problem, not a data problem.
    if ((err?.status === 401 || err?.status === 403) && callbacks.current.onAuthError) {
      callbacks.current.onAuthError(err, sessionKind);
      return;
    }
    callbacks.current.onError?.(`Could not save ${what} to the server: ${err?.message || 'unknown error'}`);
  }, []);

  // ---------------------------------------------------------------------------
  // Loading
  // ---------------------------------------------------------------------------

  const loadCollection = useCallback(async (cfg, { initial = false } = {}) => {
    const sess = sessionRef.current;
    const gen = generation.current;
    const setState = collections[cfg.name]?.[1];
    if (!setState) return;

    if (!canRead(cfg, sess)) {
      // Nothing this session may see: drop any cached copy (e.g. a previous shopper's
      // orders) and start from an empty baseline so new records are still sent.
      snapshots.current[cfg.name] = new Map();
      hydrated.current[cfg.name] = true;
      setState([]);
      return;
    }

    let res;
    try {
      res = await api.collection.list(cfg.path, { quiet: true, auth: cfg.read === 'admin' ? 'admin' : undefined });
    } catch (err) {
      // Keep the cached copy but do not push it: it may be stale.
      if (initial && gen === generation.current) hydrated.current[cfg.name] = false;
      return;
    }
    if (gen !== generation.current) return;

    const serverItems = (res?.data || []).map(cfg.fromServer || ((x) => x));

    const nextSnapshot = toSnapshot(cfg, serverItems);
    const previous = snapshots.current[cfg.name];

    // Determine if data has actually changed compared to our previous server snapshot
    let hasChanged = !previous || previous.size !== nextSnapshot.size;
    if (!hasChanged && previous) {
      for (const [k, v] of nextSnapshot.entries()) {
        if (previous.get(k) !== v) {
          hasChanged = true;
          break;
        }
      }
    }

    snapshots.current[cfg.name] = nextSnapshot;
    hydrated.current[cfg.name] = true;

    // Only update React state if the data is genuinely new or on initial load
    if (initial || hasChanged) {
      setState(serverItems);
      callbacks.current.onLoaded?.(cfg.name, serverItems);
    }

    if (!initial && previous && callbacks.current.onNewItems) {
      const getKey = keyFn(cfg);
      const fresh = serverItems.filter((item) => !previous.has(String(getKey(item))));
      if (fresh.length) callbacks.current.onNewItems(cfg.name, fresh);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const pushSettings = async () => {
    try {
      await api.updateSettings(latest.current.__settings);
      settingsSnapshot.current = stableStringify(latest.current.__settings);
      callbacks.current.onSettingsSaved?.();
    } catch (err) {
      // Unlike background catalogue reads, this is an admin actively editing contact
      // info/settings and waiting for it to take effect, so a server-unreachable error
      // is surfaced too instead of staying quiet (reportError's default for status 0).
      if (err?.status === 0) {
        callbacks.current.onError?.('Settings NOT saved - server unreachable. Your change will revert on refresh.');
        return;
      }
      reportError('settings', err);
    }
  };

  const loadSettings = useCallback(async () => {
    const gen = generation.current;
    try {
      const res = await api.getSettings();
      if (gen !== generation.current) return;
      if (res?.data) {
        const merged = { ...latest.current.__settings, ...res.data };
        const serialized = stableStringify(merged);
        if (settingsSnapshot.current !== serialized) {
          settingsSnapshot.current = serialized;
          settings[1](merged);
        }
      } else if (sessionRef.current.isAdmin) {
        // Nothing saved on the server yet: store this administrator's settings.
        settingsSnapshot.current = '';
        pushSettings();
      } else {
        settingsSnapshot.current = stableStringify(latest.current.__settings);
      }
    } catch (err) {
      settingsSnapshot.current = null;
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Union by id: keeps every server record, plus any local-only record the server
  // doesn't have yet (e.g. a shopper added a site address in the brief window between
  // sign-in and this load finishing - before the fix here, that record was either
  // silently never pushed, or outright overwritten in state once this resolved).
  const mergeById = (serverItems, localItems) => {
    const serverArr = Array.isArray(serverItems) ? serverItems : [];
    const localArr = Array.isArray(localItems) ? localItems : [];
    if (!serverArr.length) return localArr;
    if (!localArr.length) return serverArr;
    const byId = new Map(serverArr.map((item) => [item?.id, item]));
    let addedLocalOnly = false;
    localArr.forEach((item) => {
      if (item?.id && !byId.has(item.id)) {
        byId.set(item.id, item);
        addedLocalOnly = true;
      }
    });
    return addedLocalOnly ? Array.from(byId.values()) : serverArr;
  };

  const loadAccount = useCallback(async () => {
    const gen = generation.current;
    accountSnapshot.current = null;
    if (!sessionRef.current.isUser) return;
    try {
      const res = await api.getAccountData();
      if (gen !== generation.current) return;
      const server = res?.data || {};
      const local = latest.current.__account || {};
      const serverAddresses = server.addresses || [];
      const serverWishlist = server.wishlist || [];
      const next = {
        addresses: mergeById(serverAddresses, local.addresses),
        wishlist: mergeById(serverWishlist, local.wishlist),
      };
      // The snapshot must match what we are about to commit to state (next), not the
      // raw server response - otherwise, whenever next pulled in a local-only record,
      // setAddresses/setWishlist below is a no-op (same local array reference as
      // before), so the push effect's dependency never changes again and that record
      // is never sent to the server.
      accountSnapshot.current = stableStringify(next);
      account[1].setAddresses(next.addresses);
      account[1].setWishlist(next.wishlist);
      // mergeById returns the server array back unchanged (same reference) whenever
      // there was nothing local-only to fold in, so a reference check is enough to tell
      // whether `next` actually has data the server has never seen.
      const hasLocalOnlyData = (next.addresses !== serverAddresses && next.addresses.length) || (next.wishlist !== serverWishlist && next.wishlist.length);
      if (hasLocalOnlyData) {
        api.saveAccountData(next).catch(() => {
          // Let the regular push effect retry next time addresses/wishlist change.
          accountSnapshot.current = null;
        });
      }
    } catch (err) {
      accountSnapshot.current = null;
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const reloadFromServer = useCallback(async () => {
    await Promise.all([
      ...SYNC_COLLECTIONS.map((cfg) => loadCollection(cfg)),
      loadSettings(),
      loadAccount(),
    ]);
  }, [loadCollection, loadSettings, loadAccount]);

  // ---------------------------------------------------------------------------
  // Pushing
  // ---------------------------------------------------------------------------

  const pushCollection = async (cfg) => {
    if (busy.current[cfg.name]) {
      schedulePush(cfg); // try again once the current push finishes
      return;
    }
    const sess = sessionRef.current;
    if (!hydrated.current[cfg.name] || cfg.write === 'none') return;

    const items = latest.current[cfg.name] || [];
    const snapshot = snapshots.current[cfg.name] || new Map();
    const getKey = keyFn(cfg);
    const toServer = cfg.toServer || ((x) => x);

    const current = new Map();
    items.forEach((item) => {
      const k = getKey(item);
      if (k !== undefined && k !== null && k !== '') current.set(String(k), item);
    });

    const ops = [];
    current.forEach((item, k) => {
      const serialised = stableStringify(item);
      if (snapshot.get(k) === serialised) return;
      const isNew = !snapshot.has(k);

      if (isNew && cfg.write === 'owner' && sess.isUser) {
        // Created by the shopper, so send it as them: the server links it to their account.
        ops.push({ k, serialised, run: () => api.collection.create(cfg.path, toServer(item), { auth: 'user', quiet: true }) });
      } else if (sess.isAdmin) {
        ops.push({ k, serialised, run: () => api.collection.save(cfg.path, k, toServer(item), { auth: 'admin', quiet: true }) });
      } else if (isNew && cfg.write === 'public') {
        ops.push({ k, serialised, run: () => api.collection.create(cfg.path, toServer(item), { auth: 'user', quiet: true }) });
      }
    });

    if (sess.isAdmin && cfg.write !== 'none') {
      snapshot.forEach((_v, k) => {
        if (!current.has(k)) {
          ops.push({ k, serialised: null, run: () => api.collection.remove(cfg.path, k, { auth: 'admin', quiet: true }) });
        }
      });
    }

    if (!ops.length) {
      pending.current[cfg.name] = false;
      return;
    }

    busy.current[cfg.name] = true;
    let failure = null;
    for (const op of ops) {
      try {
        await op.run();
        if (op.serialised === null) snapshot.delete(op.k);
        else snapshot.set(op.k, op.serialised);
      } catch (err) {
        if (err?.status === 409) {
          snapshot.set(op.k, op.serialised); // already on the server
        } else {
          failure = failure || err;
        }
      }
    }
    snapshots.current[cfg.name] = snapshot;
    busy.current[cfg.name] = false;
    pending.current[cfg.name] = false;
    if (failure) reportError(cfg.name, failure, sess.isAdmin ? 'admin' : 'user');
  };

  const schedulePush = (cfg) => {
    pending.current[cfg.name] = true;
    clearTimeout(timers.current[cfg.name]);
    timers.current[cfg.name] = setTimeout(() => pushCollection(cfg), PUSH_DELAY_MS);
  };

  // Push whichever collections changed since the last render.
  const collectionValues = SYNC_COLLECTIONS.map((cfg) => collections[cfg.name]?.[0]);
  useEffect(() => {
    SYNC_COLLECTIONS.forEach((cfg, i) => {
      const value = collectionValues[i];
      if (previousValues.current[cfg.name] === value) return;
      previousValues.current[cfg.name] = value;
      if (hydrated.current[cfg.name]) schedulePush(cfg);
    });
  }, collectionValues); // eslint-disable-line react-hooks/exhaustive-deps

  // Settings (single document, admin only)
  useEffect(() => {
    if (!sessionRef.current.isAdmin || settingsSnapshot.current === null) return;
    const serialised = stableStringify(settings[0]);
    if (serialised === settingsSnapshot.current) return;
    clearTimeout(timers.current.__settings);
    timers.current.__settings = setTimeout(pushSettings, PUSH_DELAY_MS);
  }, [settings[0]]); // eslint-disable-line react-hooks/exhaustive-deps

  // Saved addresses & wishlist (per signed-in shopper)
  const accountValue = account[0];
  useEffect(() => {
    if (!sessionRef.current.isUser || accountSnapshot.current === null) return;
    const serialised = stableStringify(accountValue);
    if (serialised === accountSnapshot.current) return;
    clearTimeout(timers.current.__account);
    timers.current.__account = setTimeout(async () => {
      try {
        await api.saveAccountData(latest.current.__account);
        accountSnapshot.current = stableStringify(latest.current.__account);
      } catch (err) {
        reportError('your saved addresses', err, 'user');
      }
    }, PUSH_DELAY_MS);
  }, [accountValue.addresses, accountValue.wishlist]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------------------------------------------------------------------------
  // Lifecycle
  // ---------------------------------------------------------------------------

  // Load everything on start and whenever someone signs in or out. Critical collections
  // (what the home page needs for first paint) go out immediately; everything else is
  // held back briefly so it doesn't steal connection slots from them (see SYNC_COLLECTIONS).
  useEffect(() => {
    Object.values(timers.current).forEach(clearTimeout);
    generation.current += 1;
    hydrated.current = {};
    pending.current = {};
    const gen = generation.current;
    SYNC_COLLECTIONS.filter((cfg) => cfg.critical).forEach((cfg) => loadCollection(cfg, { initial: true }));
    loadSettings();
    const deferredTimer = setTimeout(() => {
      if (gen !== generation.current) return;
      SYNC_COLLECTIONS.filter((cfg) => !cfg.critical).forEach((cfg) => loadCollection(cfg, { initial: true }));
      loadAccount();
    }, DEFERRED_LOAD_DELAY_MS);
    return () => clearTimeout(deferredTimer);
  }, [session.userKey, session.isAdmin]); // eslint-disable-line react-hooks/exhaustive-deps

  // The admin-dashboard-only collections (see adminPanelOnly above) were skipped at
  // startup if the admin wasn't on /admin yet. Load them fresh the moment they open it,
  // and again each time they come back to it.
  useEffect(() => {
    if (!session.isAdminPanelActive) return;
    SYNC_COLLECTIONS.filter((cfg) => cfg.adminPanelOnly).forEach((cfg) => loadCollection(cfg, { initial: true }));
  }, [session.isAdminPanelActive]); // eslint-disable-line react-hooks/exhaustive-deps

  // Administrators see new orders, messages and notifications without reloading.
  useEffect(() => {
    if (!session.isAdmin) return undefined;
    const timer = setInterval(() => {
      SYNC_COLLECTIONS.filter((cfg) => cfg.poll && !busy.current[cfg.name] && !pending.current[cfg.name]).forEach((cfg) => loadCollection(cfg));
    }, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [session.isAdmin, loadCollection]);

  // Everyone: re-read the public catalogue periodically and when the tab regains focus,
  // so products an admin adds or deletes show up (or disappear) without a reload.
  useEffect(() => {
    let lastRefresh = Date.now();
    const refresh = () => {
      lastRefresh = Date.now();
      SYNC_COLLECTIONS.filter((cfg) => cfg.read === 'public' && !busy.current[cfg.name] && !pending.current[cfg.name]).forEach((cfg) => loadCollection(cfg));
      // Admins edit settings themselves; everyone else picks up changed fees and GST.
      if (!sessionRef.current.isAdmin) loadSettings();
    };
    const onFocus = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastRefresh > FOCUS_REFRESH_MIN_GAP_MS) refresh();
    };
    const timer = setInterval(refresh, CATALOG_REFRESH_MS);
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [loadCollection, loadSettings]);

  // Record that an item was already saved by a direct API call, so it is not sent again.
  const markSynced = useCallback((name, item) => {
    const cfg = SYNC_COLLECTIONS.find((c) => c.name === name);
    if (!cfg) return;
    const k = keyFn(cfg)(item);
    if (k === undefined || k === null || k === '') return;
    if (!snapshots.current[name]) snapshots.current[name] = new Map();
    snapshots.current[name].set(String(k), stableStringify(item));
  }, []);

  return { reloadFromServer, markSynced };
};

export default useServerSync;

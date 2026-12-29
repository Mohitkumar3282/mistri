const API_BASE = import.meta.env.DEV
  ? (import.meta.env.VITE_DEV_API_URL || '/api')
  : (import.meta.env.VITE_API_URL || '/api');

/**
 * Resolve the bearer token to send.
 *  - 'admin': the administrator session only
 *  - 'user':  the shopper session only (so their own orders are stamped as theirs)
 *  - default: prefer an admin session, otherwise the shopper session
 */
function getAuthToken(auth) {
  try {
    if (auth === 'admin') return localStorage.getItem('mistri_admin_token');
    if (auth === 'user') return localStorage.getItem('mistri_token');
    return localStorage.getItem('mistri_admin_token') || localStorage.getItem('mistri_token');
  } catch (err) {
    return null;
  }
}

/**
 * Common request helper. Options beyond fetch's own:
 *  - auth:  which session token to send (see getAuthToken)
 *  - quiet: do not log failures (for calls the caller handles itself)
 * Thrown errors carry the HTTP `status` (0 when the server was unreachable).
 */
async function request(endpoint, options = {}) {
  const { auth, quiet, ...fetchOptions } = options;
  const token = getAuthToken(auth);

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...fetchOptions.headers,
  };

  try {
    let response;
    try {
      response = await fetch(`${API_BASE}${endpoint}`, { ...fetchOptions, headers });
    } catch (networkErr) {
      const err = new Error('Server unreachable');
      err.status = 0;
      throw err;
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const err = new Error(data.message || `Request failed (${response.status})`);
      err.status = response.status;
      throw err;
    }

    return data;
  } catch (err) {
    if (!quiet) console.error(`API Error on ${endpoint}:`, err);
    throw err;
  }
}

const withQuery = (path, params = {}) => {
  const query = new URLSearchParams(params).toString();
  return `${path}${query ? `?${query}` : ''}`;
};

const json = (method, body, extra = {}) => ({ method, body: JSON.stringify(body), ...extra });

/**
 * Generic access to a server collection addressed by a string key
 * (`/products/prod_1`, `/coupons/SAVE10`, ...).
 */
const collection = {
  list: (path, opts = {}) => request(path, opts),
  create: (path, body, opts = {}) => request(path, json('POST', body, opts)),
  save: (path, key, body, opts = {}) => request(`${path}/${encodeURIComponent(key)}`, json('PUT', body, opts)),
  remove: (path, key, opts = {}) => request(`${path}/${encodeURIComponent(key)}`, { method: 'DELETE', ...opts }),
};

export const api = {
  collection,

  // Authentication
  // Callers show these errors to the person signing in, so they are not logged here.
  login: (email, password) => request('/auth/login', json('POST', { email, password }, { quiet: true })),
  register: (userData) => request('/auth/register', json('POST', userData, { quiet: true })),
  firebaseLogin: (idToken) => request('/auth/firebase', json('POST', { idToken }, { quiet: true })),
  getMe: (auth) => request('/auth/me', { auth, quiet: true }),
  getReferralSummary: () => request('/referrals/me', { auth: 'user', quiet: true }),
  getWalletHistory: () => request('/referrals/wallet', { auth: 'user', quiet: true }),
  saveWalletBankAccount: (data) => request('/referrals/wallet/bank-account', json('PUT', data, { auth: 'user', quiet: true })),
  requestWalletWithdrawal: (amount) => request('/referrals/wallet/withdrawals', json('POST', { amount }, { auth: 'user', quiet: true })),
  getAdminReferrals: () => request('/admin/referrals', { auth: 'admin', quiet: true }),
  saveReferralConfig: (data) => request('/admin/referrals/config', json('PUT', data, { auth: 'admin' })),
  updateReferralUser: (id, data) => request(`/admin/referrals/users/${encodeURIComponent(id)}`, json('PATCH', data, { auth: 'admin' })),
  updateReferralStatus: (id, status) => request(`/admin/referrals/${encodeURIComponent(id)}/status`, json('PATCH', { status }, { auth: 'admin' })),
  updateWalletWithdrawal: (id, status) => request(`/admin/wallet/withdrawals/${encodeURIComponent(id)}`, json('PATCH', { status }, { auth: 'admin' })),

  // Purchase milestone gifts: "spend ₹X, get a ₹Y wallet gift"
  getMilestoneProgress: () => request('/milestones/me', { auth: 'user', quiet: true }),
  getAdminMilestoneConfig: () => request('/admin/milestones/config', { auth: 'admin', quiet: true }),
  saveMilestoneConfig: (data) => request('/admin/milestones/config', json('PUT', data, { auth: 'admin' })),

  // Partner codes: an admin-issued code (e.g. given to a plumber) that pays the code's
  // owner a wallet commission when someone else places a qualifying order with it
  validatePartnerCode: (code) => request(withQuery('/partner-codes/validate', { code }), { auth: 'user', quiet: true }),
  getAdminPartnerCodes: () => request('/admin/partner-codes', { auth: 'admin', quiet: true }),
  createAdminPartnerCode: (data) => request('/admin/partner-codes', json('POST', data, { auth: 'admin' })),
  updateAdminPartnerCode: (code, data) => request(`/admin/partner-codes/${encodeURIComponent(code)}`, json('PUT', data, { auth: 'admin' })),
  deleteAdminPartnerCode: (code) => request(`/admin/partner-codes/${encodeURIComponent(code)}`, { method: 'DELETE', auth: 'admin' }),

  // Saved addresses, wishlist & language preference of the signed-in shopper
  getAccountData: () => request('/auth/account', { auth: 'user', quiet: true }),
  saveAccountData: (data) => request('/auth/account', json('PUT', data, { auth: 'user', quiet: true })),

  // Dynamic (DB-sourced) content translation - public, cached server-side
  translate: (texts, target) => request('/translate', json('POST', { texts, target }, { quiet: true })),

  // Products (Materials)
  getProducts: (params = {}) => request(withQuery('/products', params)),
  getProductById: (id) => request(`/products/${encodeURIComponent(id)}`),
  createProduct: (data) => request('/products', json('POST', data, { auth: 'admin' })),
  updateProduct: (id, data) => request(`/products/${encodeURIComponent(id)}`, json('PATCH', data, { auth: 'admin' })),
  deleteProduct: (id) => request(`/products/${encodeURIComponent(id)}`, { method: 'DELETE', auth: 'admin' }),

  // Categories & storefront sections
  getCategories: () => request('/categories'),
  getCategoryById: (id) => request(`/categories/${encodeURIComponent(id)}`),
  createCategory: (data) => request('/categories', json('POST', data, { auth: 'admin' })),
  updateCategory: (id, data) => request(`/categories/${encodeURIComponent(id)}`, json('PATCH', data, { auth: 'admin' })),
  deleteCategory: (id) => request(`/categories/${encodeURIComponent(id)}`, { method: 'DELETE', auth: 'admin' }),
  getCategorySections: () => request('/category-sections'),

  // Orders
  getOrders: (params = {}) => request(withQuery('/orders', params)),
  getOrderById: (id) => request(`/orders/${encodeURIComponent(id)}`),
  createOrder: (data) => request('/orders', json('POST', data, { auth: 'user', quiet: true })),
  updateOrder: (id, data) => request(`/orders/${encodeURIComponent(id)}`, json('PATCH', data, { auth: 'admin' })),
  deleteOrder: (id) => request(`/orders/${encodeURIComponent(id)}`, { method: 'DELETE', auth: 'admin' }),

  // Services
  getServices: (params = {}) => request(withQuery('/services', params)),
  getServiceById: (id) => request(`/services/${encodeURIComponent(id)}`),

  // Mistris / Technicians
  getMistris: (params = {}) => request(withQuery('/mistris', params)),
  getMistriById: (id) => request(`/mistris/${encodeURIComponent(id)}`),

  // Bookings
  createBooking: (data) => request('/bookings', json('POST', data, { auth: 'user' })),
  getMyBookings: () => request('/bookings/my', { auth: 'user' }),
  updateBookingStatus: (id, status) => request(`/bookings/${encodeURIComponent(id)}`, json('PATCH', { status })),

  // Coupons
  getCoupons: () => request('/coupons'),
  validateCoupon: (data) => request('/coupons/validate', json('POST', data, { auth: 'user', quiet: true })),
  createCoupon: (data) => request('/coupons', json('POST', data, { auth: 'admin' })),
  updateCoupon: (code, data) => request(`/coupons/${encodeURIComponent(code)}`, json('PATCH', data, { auth: 'admin' })),
  deleteCoupon: (code) => request(`/coupons/${encodeURIComponent(code)}`, { method: 'DELETE', auth: 'admin' }),

  // Quotations
  getQuotations: () => request('/quotations'),
  updateQuotation: (id, data) => request(`/quotations/${encodeURIComponent(id)}`, json('PATCH', data, { auth: 'admin' })),

  // Platform settings
  getSettings: () => request('/settings'),
  updateSettings: (data) => request('/settings', json('PUT', data, { auth: 'admin' })),

  // Admin
  getAdminStats: () => request('/admin/stats'),
  getCouponAnalytics: () => request('/admin/coupons/analytics', { auth: 'admin', quiet: true }),
  getAdminUsers: () => request('/admin/users', { auth: 'admin' }),
  createAdminUser: (data) => request('/admin/users', json('POST', data, { auth: 'admin' })),
  updateAdminUser: (id, data) => request(`/admin/users/${encodeURIComponent(id)}`, json('PUT', data, { auth: 'admin' })),
  deleteAdminUser: (id) => request(`/admin/users/${encodeURIComponent(id)}`, { method: 'DELETE', auth: 'admin' }),
  sendUserNotification: (data) => request('/admin/send-notification', json('POST', data, { auth: 'admin' })),
  getSentNotifications: () => request('/admin/send-notification', { auth: 'admin' }),

  // The signed-in person's own notification feed (broadcasts + anything sent to them by name)
  getMyNotifications: () => request('/notifications', { auth: 'user', quiet: true }),

  // Payments
  getPaymentKey: () => request('/payments/key'),
  // Always the shopper's session: the payment must belong to the account placing the order.
  createPaymentOrder: (data) => request('/payments/create-order', json('POST', data, { auth: 'user', quiet: true })),
  createWalletTopUpOrder: (amount) => request('/payments/wallet-topup', json('POST', { amount }, { auth: 'user', quiet: true })),
  cancelPaymentOrder: (razorpayOrderId) => request('/payments/cancel', json('POST', { razorpayOrderId }, { auth: 'user', quiet: true })),
  verifyPayment: (data) => request('/payments/verify', json('POST', data, { auth: 'user' })),

  // Media & Cloudinary Uploads
  uploadImage: async (file, folder = 'mistri/general') => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', folder);
    const token = getAuthToken();
    const response = await fetch(`${API_BASE}/upload/image`, {
      method: 'POST',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: formData,
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || 'Upload failed');
    }
    return data;
  },
  uploadBase64Image: (base64String, folder = 'mistri/general') =>
    request('/upload/base64', json('POST', { image: base64String, folder })),
  getUploadStatus: () => request('/upload/status'),
};

export default api;

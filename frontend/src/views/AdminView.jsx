import React, { useState, useMemo, useEffect } from 'react';
import {
  LayoutDashboard,
  Package,
  Layers,
  Truck,
  Wrench,
  Calendar,
  Users,
  Tag,
  MessageSquareQuote,
  Image as ImageIcon,
  HelpCircle,
  Settings,
  Plus,
  Search,
  Edit2,
  Trash2,
  CheckCircle,
  XCircle,
  Clock,
  ExternalLink,
  RotateCcw,
  ShieldCheck,
  AlertTriangle,
  TrendingUp,
  DollarSign,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Filter,
  Eye,
  Check,
  X,
  Phone,
  Mail,
  MapPin,
  Award,
  Sparkles,
  Zap,
  ArrowUpRight,
  RefreshCw,
  Send,
  Sliders,
  Star,
  FileText,
  Radio,
  MoreVertical,
  Maximize2,
  Bell,
  CheckSquare,
  Square,
  FolderTree,
  Grid,
  UploadCloud,
  LogOut,
  Store,
  Menu,
  Activity,
  Bookmark,
  Gift,
  Compass,
  Headphones,
  Lock,
  EyeOff,
  Key,
  AlertCircle,
  ArrowLeft,
  CreditCard,
  Loader2,
  Building,
  Copy,
  Percent,
  Ticket,
  Download,
  Printer,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import Logo from '../components/Logo';
import { uploadCloudFile } from '../services/storageService';
import { uploadBannerToCloud } from '../services/cloudinaryService';
import { printTaxInvoice } from '../utils/printInvoice';
import { cashbackOffer, cashbackDiscount } from '../utils/pricing';
import api from '../services/api';

const DEFAULT_CATEGORY_IMAGE = 'https://images.unsplash.com/photo-1590069261209-f8e9b8642343?auto=format&fit=crop&q=80&w=300';
// A category's image upload shows a local base64 preview immediately, then replaces it
// with the real Cloudinary URL once the upload finishes - but nothing stopped someone
// from hitting Save in that gap, saving the raw (sometimes multi-MB) preview as the
// permanent value. That alone made every category list load take 50-70s. This is the
// last line of defense: a save can never persist raw image data past a small size.
const MAX_INLINE_IMAGE_CHARS = 50000;
const adminInput = { padding: '9px 10px', border: '1px solid #CBD5E1', borderRadius: 8, color: '#0F172A', background: '#fff' };
const adminFieldLabel = { display: 'grid', gap: 5, fontSize: 12, color: '#475569', fontWeight: 700 };
const adminTable = { width: '100%', borderCollapse: 'collapse', minWidth: 740 };
const adminTh = { textAlign: 'left', fontSize: 12, color: '#64748B', padding: '11px 8px', borderBottom: '1px solid #E2E8F0', whiteSpace: 'nowrap' };
const adminTd = { padding: '11px 8px', borderBottom: '1px solid #F1F5F9', fontSize: 13, whiteSpace: 'nowrap' };
const smallButton = { border: '1px solid #CBD5E1', borderRadius: 7, padding: '8px 11px', cursor: 'pointer', background: '#fff', color: '#0F172A', fontWeight: 700, fontSize: 12 };
const dangerButton = { ...smallButton, color: '#B91C1C', borderColor: '#FECACA' };
const safeCategoryImage = (value) =>
  typeof value === 'string' && value.startsWith('data:') && value.length > MAX_INLINE_IMAGE_CHARS
    ? null
    : (value || DEFAULT_CATEGORY_IMAGE);

export default function AdminView() {
  const {
    adminActiveTab,
    setAdminActiveTab,
    navigateTo,
    // Admin Authentication
    adminUser,
    adminLogin,
    adminLogout,
    // Dynamic Collections & CRUD
    products,
    addProduct,
    updateProduct,
    deleteProduct,
    toggleProductStock,
    toggleProductFeatured,
    categories,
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
    updateSupportMessageStatus,
    siteSettings,
    updateSiteSettings,
    cities,
    addCity,
    removeCity,
    resetToDefaultData,
    resetSiteSettings,
    addToast,
    user,
    // Realtime Admin Notifications
    adminNotifications = [],
    setAdminNotifications,
    markAdminNotificationRead,
    markAllAdminNotificationsRead,
    clearAdminNotifications,
    playOrderNotificationSound,
    incomingOrderAlerts = [],
    requestNotificationPermission,
    getNotificationPermission,
    isNotificationSupported,
    registerPushToken,
    sentNotifications,
    sendUserNotification,
    loadSentNotifications,
  } = useStore();

  const [referralAdmin, setReferralAdmin] = useState(null);
  const [referralLoading, setReferralLoading] = useState(false);
  const [referralSaving, setReferralSaving] = useState(false);
  const [referralSearch, setReferralSearch] = useState('');
  const [referralStatusFilter, setReferralStatusFilter] = useState('All');
  const [referralCategoryFilter, setReferralCategoryFilter] = useState('All');
  const [referralDateFrom, setReferralDateFrom] = useState('');
  const [referralDateTo, setReferralDateTo] = useState('');
  const loadReferralAdmin = async () => {
    setReferralLoading(true);
    try { const response = await api.getAdminReferrals(); setReferralAdmin(response.data); }
    catch (error) { addToast(error.message || 'Could not load referral management', 'error'); }
    finally { setReferralLoading(false); }
  };
  useEffect(() => { if (adminActiveTab === 'referrals') loadReferralAdmin(); }, [adminActiveTab]);

  const [milestoneConfig, setMilestoneConfig] = useState(null);
  const [milestoneLoading, setMilestoneLoading] = useState(false);
  const [milestoneSaving, setMilestoneSaving] = useState(false);
  const loadMilestoneConfig = async () => {
    setMilestoneLoading(true);
    try { const response = await api.getAdminMilestoneConfig(); setMilestoneConfig(response.data); }
    catch (error) { addToast(error.message || 'Could not load purchase milestones', 'error'); }
    finally { setMilestoneLoading(false); }
  };
  useEffect(() => { if (adminActiveTab === 'milestones') loadMilestoneConfig(); }, [adminActiveTab]);

  const [partnerCodes, setPartnerCodes] = useState([]);
  const [partnerCodesLoading, setPartnerCodesLoading] = useState(false);
  const [isPartnerCodeFormOpen, setIsPartnerCodeFormOpen] = useState(false);
  const [partnerCodeForm, setPartnerCodeForm] = useState({ ownerUserId: '', commissionPercent: '', minOrderValue: '', note: '' });
  const [partnerCodeOwnerSearch, setPartnerCodeOwnerSearch] = useState('');
  const [partnerCodeSaving, setPartnerCodeSaving] = useState(false);
  const [partnerCodeUsers, setPartnerCodeUsers] = useState([]);
  const [partnerCodeUsersLoading, setPartnerCodeUsersLoading] = useState(false);
  const loadPartnerCodes = async () => {
    setPartnerCodesLoading(true);
    try { const response = await api.getAdminPartnerCodes(); setPartnerCodes(response.data || []); }
    catch (error) { addToast(error.message || 'Could not load partner codes', 'error'); }
    finally { setPartnerCodesLoading(false); }
  };
  const loadPartnerCodeUsers = async () => {
    setPartnerCodeUsersLoading(true);
    try { const response = await api.getAdminUsers(); setPartnerCodeUsers(response.data || []); }
    catch (error) { addToast(error.message || 'Could not load accounts', 'error'); }
    finally { setPartnerCodeUsersLoading(false); }
  };
  useEffect(() => { if (adminActiveTab === 'partner-codes') { loadPartnerCodes(); loadPartnerCodeUsers(); } }, [adminActiveTab]);

  // Sidebar & View state
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSectionFilter, setSelectedSectionFilter] = useState('All');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('All');
  const [sortBy, setSortBy] = useState('name-asc');
  const [isTreeView, setIsTreeView] = useState(false);
  const [categoryViewMode, setCategoryViewMode] = useState('table'); // 'table' | 'grid'

  // Send Notification composer state
  const [notifyAudience, setNotifyAudience] = useState('all'); // 'all' | 'user'
  const [notifyUserId, setNotifyUserId] = useState('');
  const [notifyUserSearch, setNotifyUserSearch] = useState('');
  const [notifyTitle, setNotifyTitle] = useState('');
  const [notifyMessage, setNotifyMessage] = useState('');
  const [isSendingNotification, setIsSendingNotification] = useState(false);

  useEffect(() => {
    if (adminActiveTab === 'send-notification') loadSentNotifications();
  }, [adminActiveTab]); // eslint-disable-line react-hooks/exhaustive-deps

  // Order Management State & Filters
  const [orderFilterTab, setOrderFilterTab] = useState('all'); // 'all' | 'online' | 'cash' | 'confirmed' | 'in_transit' | 'delivered'
  const [orderSearchQuery, setOrderSearchQuery] = useState('');
  const [selectedOrderDetailsModal, setSelectedOrderDetailsModal] = useState(null);
  const [incomingAlertNow, setIncomingAlertNow] = useState(Date.now());
  useEffect(() => {
    if (!incomingOrderAlerts.length) return undefined;
    const timer = setInterval(() => setIncomingAlertNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [incomingOrderAlerts.length]);
  const activeIncomingAlert = incomingOrderAlerts[0] || null;
  const activeIncomingOrder = activeIncomingAlert
    ? orders.find((order) => String(order.id) === String(activeIncomingAlert.orderId))
    : null;

  // Settings Delivery & Price Simulator State
  const [simCartSubtotal, setSimCartSubtotal] = useState(555);
  const [simDistanceKm, setSimDistanceKm] = useState(8);
  const [newServiceCityInput, setNewServiceCityInput] = useState('');
  const [newServicePincodeInput, setNewServicePincodeInput] = useState('');
  const [pincodeSearchQuery, setPincodeSearchQuery] = useState('');

  // Category Sidebar Accordion expansion state
  const isCategoryTab = ['categories', 'parent-categories', 'sub-categories', 'category-products'].includes(adminActiveTab);
  const [isCategoryMenuOpen, setIsCategoryMenuOpen] = useState(true);

  // Parent Category View Filters
  const [parentCategorySearch, setParentCategorySearch] = useState('');
  const [parentCategoryStatusFilter, setParentCategoryStatusFilter] = useState('All');

  // Subcategory View Filters
  const [subCategorySearch, setSubCategorySearch] = useState('');
  const [subCategoryParentFilter, setSubCategoryParentFilter] = useState('All');
  const [subCategoryMainFilter, setSubCategoryMainFilter] = useState('All');

  // Category Hierarchy 2-Column View State (Reference Image Match)
  const [selectedHierarchyParent, setSelectedHierarchyParent] = useState(null);
  const [hierarchyParentSearch, setHierarchyParentSearch] = useState('');

  // Product Catalog Dataset Filters & State
  const [productSearch, setProductSearch] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState('All');
  const [productSectionFilter, setProductSectionFilter] = useState('All');
  const [productStockFilter, setProductStockFilter] = useState('All'); // 'All' | 'inStock' | 'lowStock' | 'outOfStock'
  const [productCatalogTab, setProductCatalogTab] = useState('master'); // 'master' | 'seller' | 'alerts'
  const [productModalTab, setProductModalTab] = useState('general'); // 'general' | 'categories' | 'variants' | 'photos'
  const [productActionMenuId, setProductActionMenuId] = useState(null);
  const [isRefreshingProducts, setIsRefreshingProducts] = useState(false);

  // Product Create/Edit Form State
  const [productFormData, setProductFormData] = useState({
    id: '',
    name: '',
    slug: '',
    description: '',
    brand: '',
    section: 'Civil & Interiors',
    category: '',
    categorySlug: '',
    subcategory: '',
    unit: '',
    mrp: '',
    price: '',
    stockCount: '',
    minOrderQty: 1,
    gstRate: 18,
    image: '',
    gallery: [],
    variants: [],
    variantGroups: [],
    status: 'PUBLISHED',
    isFeatured: false,
  });

  // Table selection state
  const [selectedIds, setSelectedIds] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Modal Dialogs state
  const [activeModal, setActiveModal] = useState(null); // 'add-category' | 'add-parent-category' | 'add-sub-category' | 'edit-sub-category' | 'edit-parent-category' | 'create-product' | 'edit-product'
  const [modalFormData, setModalFormData] = useState({});

  // Banner Management State
  const [bannerPosFilter, setBannerPosFilter] = useState('all'); // 'all' | 'hero' | 'bottom'
  const [bannerSearchQuery, setBannerSearchQuery] = useState('');
  const [isBannerModalOpen, setIsBannerModalOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState(null);
  const [isBannerUploading, setIsBannerUploading] = useState(false);
  const [bannerFormData, setBannerFormData] = useState({
    title: '',
    subtitle: '',
    position: 'hero',
    badge: '',
    ctaText: 'ORDER NOW',
    target: '',
    image: '',
    gradient: 'linear-gradient(135deg, #0B2947 0%, #163E68 60%, #0F172A 100%)',
  });

  // User Management State & Handlers
  const [userSearchTerm, setUserSearchTerm] = useState('');
  const [userStatusFilter, setUserStatusFilter] = useState('all'); // 'all' | 'Active' | 'Deactivated'
  const [userRoleFilter, setUserRoleFilter] = useState('all'); // 'all' | 'Customer' | 'Contractor' | 'Mistri' | 'Admin'
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [userFormData, setUserFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    company: '',
    gstin: '',
    city: '',
    role: 'Customer',
    tier: 'Standard Builder Tier',
    status: 'Active',
  });

  function handleOpenAddUserModal() {
    setEditingUser(null);
    setUserFormData({
      name: '',
      email: '',
      phone: '',
      password: '',
      company: '',
      gstin: '',
      city: '',
      role: 'Customer',
      tier: 'Standard Builder Tier',
      status: 'Active',
    });
    setIsUserModalOpen(true);
  }

  function handleOpenEditUserModal(userItem) {
    setEditingUser(userItem);
    setUserFormData({
      name: userItem.name || '',
      email: userItem.email || '',
      phone: userItem.phone || '',
      password: '',
      company: userItem.company || '',
      gstin: userItem.gstin || '',
      city: userItem.city || '',
      role: userItem.role || 'Customer',
      tier: userItem.tier || 'Standard Builder Tier',
      status: userItem.status || 'Active',
    });
    setIsUserModalOpen(true);
  }

  function handleSaveUser(e) {
    e.preventDefault();
    if (!userFormData.name.trim() || !userFormData.phone.trim()) {
      addToast('Please enter both name and mobile number', 'error');
      return;
    }

    if (editingUser) {
      updateUser(editingUser.id, {
        name: userFormData.name.trim(),
        email: userFormData.email.trim() || '',
        phone: userFormData.phone.trim(),
        company: userFormData.company.trim(),
        gstin: userFormData.gstin.trim().toUpperCase(),
        city: userFormData.city.trim(),
        role: userFormData.role,
        tier: userFormData.tier,
        status: userFormData.status,
        ...(userFormData.password ? { password: userFormData.password } : {}),
      });
      addToast(`User ${userFormData.name} updated successfully`, 'success');
    } else {
      addUser({
        name: userFormData.name.trim(),
        email: userFormData.email.trim() || '',
        phone: userFormData.phone.trim(),
        password: userFormData.password || 'Mistri@123',
        company: userFormData.company.trim(),
        gstin: userFormData.gstin.trim().toUpperCase(),
        city: userFormData.city.trim(),
        role: userFormData.role,
        tier: userFormData.tier,
        status: userFormData.status,
      });
      addToast(`User ${userFormData.name} registered successfully`, 'success');
    }
    setIsUserModalOpen(false);
  }

  function handleDeleteUserConfirm(userId, userName) {
    if (window.confirm(`Are you sure you want to permanently delete the user account for "${userName}"?`)) {
      deleteUser(userId);
    }
  }

  // Service Management State & Handlers
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [isServiceImageUploading, setIsServiceImageUploading] = useState(false);
  const emptyServiceForm = { title: '', category: '', description: '', basePrice: '', durationDays: '', image: '' };
  const [serviceFormData, setServiceFormData] = useState(emptyServiceForm);

  function handleOpenAddServiceModal() {
    setEditingService(null);
    setServiceFormData(emptyServiceForm);
    setIsServiceModalOpen(true);
  }

  function handleOpenEditServiceModal(s) {
    setEditingService(s);
    setServiceFormData({
      title: s.title || '',
      category: s.category || '',
      description: s.description || '',
      basePrice: s.basePrice ?? '',
      durationDays: s.durationDays ?? '',
      image: s.image || '',
    });
    setIsServiceModalOpen(true);
  }

  async function handleServiceImageUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    setIsServiceImageUploading(true);
    try {
      addToast('Uploading image...', 'info');
      const res = await uploadBannerToCloud(file);
      const imageUrl = typeof res === 'string' ? res : (res?.url || res?.data?.url || '');
      if (imageUrl) {
        setServiceFormData((prev) => ({ ...prev, image: imageUrl }));
        addToast('Image uploaded successfully!', 'success');
      } else {
        throw new Error('Could not get image URL');
      }
    } catch (err) {
      console.warn('Cloud upload fallback to local FileReader:', err);
      const reader = new FileReader();
      reader.onloadend = () => {
        if (reader.result) {
          setServiceFormData((prev) => ({ ...prev, image: reader.result }));
          addToast('Image attached', 'success');
        }
      };
      reader.readAsDataURL(file);
    } finally {
      setIsServiceImageUploading(false);
    }
  }

  function handleSaveService(e) {
    e.preventDefault();
    if (!serviceFormData.title.trim()) {
      addToast('Please enter a service title', 'warning');
      return;
    }
    const payload = {
      ...serviceFormData,
      basePrice: Number(serviceFormData.basePrice) || 0,
      durationDays: Number(serviceFormData.durationDays) || 0,
    };
    if (editingService) updateService(editingService.id, payload);
    else addService(payload);
    setIsServiceModalOpen(false);
  }

  function handleDeleteServiceConfirm(service) {
    if (window.confirm(`Delete the service "${service.title}"? This cannot be undone.`)) {
      deleteService(service.id);
    }
  }

  // Bookings Management: free-text technician name per row, assigned on demand
  const [bookingAssignDrafts, setBookingAssignDrafts] = useState({});

  // Coupon Management State & Handlers
  const [couponSearchQuery, setCouponSearchQuery] = useState('');
  const [couponStatusFilter, setCouponStatusFilter] = useState('all'); // 'all' | 'active' | 'disabled' | 'expired'
  const [couponOwnerSearch, setCouponOwnerSearch] = useState('');
  const [couponAnalytics, setCouponAnalytics] = useState(null);
  const [couponHistorySearch, setCouponHistorySearch] = useState('');
  const [couponHistoryFrom, setCouponHistoryFrom] = useState('');
  const [couponHistoryTo, setCouponHistoryTo] = useState('');
  const [isCouponModalOpen, setIsCouponModalOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState(null);
  const [couponFormData, setCouponFormData] = useState({
    code: '',
    description: '',
    discountType: 'percentage', // 'percentage' | 'flat'
    discountPercentage: 10,
    flatAmount: 100,
    minOrderValue: 999,
    maxDiscount: 500,
    badge: 'SPECIAL',
    ownerUserId: '',
    startDate: '',
    expiryDate: '',
    totalUsageLimit: 0,
    perUserUsageLimit: 0,
    categoryIds: [],
    productIds: [],
    scope: 'All Customers',
    isActive: true,
  });

  useEffect(() => {
    if (adminActiveTab !== 'coupons') return;
    api.getCouponAnalytics().then((result) => setCouponAnalytics(result.data)).catch(() => setCouponAnalytics(null));
  }, [adminActiveTab, coupons.length]);

  function handleOpenAddCouponModal() {
    setEditingCoupon(null);
    setCouponFormData({
      code: '',
      description: '',
      discountType: 'percentage',
      discountPercentage: 10,
      flatAmount: 100,
      minOrderValue: 999,
      maxDiscount: 500,
      badge: 'SPECIAL',
      ownerUserId: '',
      startDate: '',
      expiryDate: '',
      totalUsageLimit: 0,
      perUserUsageLimit: 0,
      categoryIds: [],
      productIds: [],
      scope: 'All Customers',
      isActive: true,
    });
    setCouponOwnerSearch('');
    setIsCouponModalOpen(true);
  }

  function handleOpenEditCouponModal(c) {
    setEditingCoupon(c);
    setCouponFormData({
      code: c.code || '',
      description: c.description || '',
      discountType: c.discountType || (c.flatAmount ? 'flat' : 'percentage'),
      discountPercentage: c.discountPercentage || 0,
      flatAmount: c.flatAmount || c.discountAmount || 0,
      minOrderValue: c.minOrderValue || 0,
      maxDiscount: c.maxDiscount || 0,
      badge: c.badge || '',
      ownerUserId: c.ownerUserId || '',
      startDate: c.startDate ? c.startDate.split('T')[0] : '',
      expiryDate: c.expiryDate ? c.expiryDate.split('T')[0] : '',
      totalUsageLimit: Number(c.totalUsageLimit) || 0,
      perUserUsageLimit: Number(c.perUserUsageLimit) || 0,
      categoryIds: Array.isArray(c.categoryIds) ? c.categoryIds : [],
      productIds: Array.isArray(c.productIds) ? c.productIds : [],
      scope: c.scope || 'All Customers',
      isActive: c.isActive !== false,
    });
    const owner = usersList.find((u) => String(u._id || u.id) === String(c.ownerUserId));
    setCouponOwnerSearch(owner ? `${owner.name || 'Customer'} · ${owner.phone || owner.id}` : '');
    setIsCouponModalOpen(true);
  }

  async function handleSaveCoupon(e) {
    e.preventDefault();
    const cleanCode = (couponFormData.code || '').toUpperCase().trim();
    if (!cleanCode) {
      addToast('Please enter a valid promo/coupon code', 'warning');
      return;
    }

    const payload = {
      code: cleanCode,
      description: couponFormData.description || '',
      discountType: couponFormData.discountType,
      discountPercentage: couponFormData.discountType === 'percentage' ? Number(couponFormData.discountPercentage) || 0 : 0,
      flatAmount: couponFormData.discountType === 'flat' ? Number(couponFormData.flatAmount) || 0 : 0,
      minOrderValue: Number(couponFormData.minOrderValue) || 0,
      maxDiscount: couponFormData.discountType === 'percentage' ? Number(couponFormData.maxDiscount) || 0 : Number(couponFormData.flatAmount) || 0,
      badge: couponFormData.badge || '',
      ownerUserId: couponFormData.ownerUserId || null,
      ownerName: usersList.find((u) => String(u._id || u.id) === String(couponFormData.ownerUserId))?.name || '',
      startDate: couponFormData.startDate || null,
      expiryDate: couponFormData.expiryDate || null,
      totalUsageLimit: Math.max(0, Number(couponFormData.totalUsageLimit) || 0),
      perUserUsageLimit: Math.max(0, Number(couponFormData.perUserUsageLimit) || 0),
      categoryIds: couponFormData.categoryIds,
      productIds: couponFormData.productIds,
      scope: couponFormData.scope || 'All Customers',
      isActive: couponFormData.isActive !== false,
    };

    const saved = editingCoupon
      ? await updateCoupon(editingCoupon.code, payload)
      : await addCoupon(payload);
    if (saved) setIsCouponModalOpen(false);
  }

  function handleDeleteCouponConfirm(code) {
    if (window.confirm(`Are you sure you want to delete promo coupon "${code}"?`)) {
      deleteCoupon(code);
    }
  }

  function handleOpenAddBannerModal() {
    setEditingBanner(null);
    setBannerFormData({
      title: '',
      subtitle: '',
      position: bannerPosFilter !== 'all' ? bannerPosFilter : 'hero',
      badge: '',
      ctaText: 'ORDER NOW',
      target: 'products',
      image: '',
      showTextOverlay: true,
      imageFit: 'cover',
      gradient: 'linear-gradient(135deg, #0B2947 0%, #163E68 60%, #0F172A 100%)',
      accent: '#F59E0B',
      isActive: true,
    });
    setIsBannerModalOpen(true);
  }

  function handleOpenEditBannerModal(banner) {
    setEditingBanner(banner);
    setBannerFormData({
      title: banner.title || '',
      subtitle: banner.subtitle || banner.desc || '',
      position: banner.position || 'hero',
      badge: banner.badge || '',
      ctaText: banner.ctaText || banner.cta || 'ORDER NOW',
      target: banner.target || banner.link || 'products',
      image: banner.image || '',
      showTextOverlay: banner.showTextOverlay !== false,
      imageFit: banner.imageFit || 'cover',
      gradient: banner.gradient || 'linear-gradient(135deg, #0B2947 0%, #163E68 60%, #0F172A 100%)',
      accent: banner.accent || '#F59E0B',
      isActive: banner.isActive !== false,
    });
    setIsBannerModalOpen(true);
  }

  function handleSaveBanner(e) {
    e.preventDefault();
    if (!bannerFormData.title.trim()) {
      addToast('Please enter a banner title', 'error');
      return;
    }
    if (editingBanner) {
      updateBanner(editingBanner.id, bannerFormData);
    } else {
      addBanner(bannerFormData);
    }
    setIsBannerModalOpen(false);
  }

  async function handleBannerFileUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    setIsBannerUploading(true);
    try {
      addToast('Uploading image...', 'info');
      const res = await uploadBannerToCloud(file);
      const imageUrl = typeof res === 'string' ? res : (res?.url || res?.data?.url || '');
      if (imageUrl) {
        setBannerFormData((prev) => ({ ...prev, image: imageUrl }));
        addToast('Image uploaded successfully!', 'success');
      } else {
        throw new Error('Could not get image URL');
      }
    } catch (err) {
      console.warn('Cloud upload fallback to local FileReader:', err);
      const reader = new FileReader();
      reader.onloadend = () => {
        if (reader.result) {
          setBannerFormData((prev) => ({ ...prev, image: reader.result }));
          addToast('Image attached', 'success');
        }
      };
      reader.readAsDataURL(file);
    } finally {
      setIsBannerUploading(false);
    }
  }

  // Profile Menu Dropdown
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);

  // Material Library Preset HD Images for 1-Click Upload
  const PRESET_MATERIAL_IMAGES = [
    { label: 'OPC & PPC Cement Bags', url: 'https://images.unsplash.com/photo-1590069261209-f8e9b8642343?auto=format&fit=crop&q=80&w=400', category: 'Civil' },
    { label: 'TMT Steel Rebars & Beams', url: 'https://images.unsplash.com/photo-1535813547-99c456a41d4a?auto=format&fit=crop&q=80&w=400', category: 'Structural' },
    { label: 'Vitrified Ceramic Floor Tiles', url: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&q=80&w=400', category: 'Tiling' },
    { label: 'Exterior Emulsion & Putty', url: 'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?auto=format&fit=crop&q=80&w=400', category: 'Painting' },
    { label: 'Integral Waterproofing & SBR', url: 'https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&q=80&w=400', category: 'Chemicals' },
    { label: 'BWP Marine Plywood & MDF', url: 'https://images.unsplash.com/photo-1538688525198-9b88f6f53126?auto=format&fit=crop&q=80&w=400', category: 'Plywood' },
    { label: 'Heavy Duty CPVC Pipes & Fittings', url: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&q=80&w=400', category: 'Plumbing' },
    { label: 'FR-LSH Copper Wires & MCB DB', url: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&q=80&w=400', category: 'Electrical' },
    { label: 'Modular Switch Plates & Glass', url: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&q=80&w=400', category: 'Electrical' },
    { label: 'LED Ceiling Panels & COB Lights', url: 'https://images.unsplash.com/photo-1550985616-10810253b84d?auto=format&fit=crop&q=80&w=400', category: 'Lighting' },
    { label: 'Impact Drills & Power Cutters', url: 'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&q=80&w=400', category: 'Tools' },
    { label: 'Soft Close Hinges & Telescopic Channels', url: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&q=80&w=400', category: 'Hardware' },
    { label: 'Smart Biometric Door Locks', url: 'https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&q=80&w=400', category: 'Security' },
    { label: 'Red Clay Bricks & AAC Blocks', url: 'https://images.unsplash.com/photo-1584467735815-f778f274e296?auto=format&fit=crop&q=80&w=400', category: 'Civil' },
  ];

  // Dynamic list of all subcategories across categories
  const allSubCategories = useMemo(() => {
    const list = [];
    categories.forEach((cat) => {
      const subs = Array.isArray(cat.subcategories) ? cat.subcategories : [];
      subs.forEach((subName) => {
        const prodCount = products.filter(
          (p) =>
            p.categorySlug === cat.slug ||
            p.category?.toLowerCase() === cat.name?.toLowerCase() ||
            p.name?.toLowerCase().includes(subName.toLowerCase())
        ).length;

        const img =
          (cat.subcategoryImages && cat.subcategoryImages[subName]) ||
          cat.image ||
          'https://images.unsplash.com/photo-1590069261209-f8e9b8642343?auto=format&fit=crop&q=80&w=300';

        list.push({
          id: `${cat.id || cat.slug}_${subName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
          name: subName,
          categoryName: cat.name,
          categorySlug: cat.slug,
          categoryId: cat.id,
          sectionName: cat.section || cat.sectionName || 'Civil & Interiors',
          image: img,
          prodCount,
          isActive: cat.isActive !== false,
        });
      });
    });
    return list;
  }, [categories, products]);

  // Sidebar Menu Items definition (With expandable 3 tabs under Categories & Products replaced attributes)
  const sidebarNavGroups = [
    {
      group: null, // Top-level
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      ],
    },
    {
      group: 'CATALOG',
      items: [
        { id: 'products', label: 'Products', icon: Package, badge: products.length },
        {
          id: 'categories',
          label: 'Categories & Sections',
          icon: Layers,
          isExpandable: true,
          badge: categories.length,
          children: [
            { id: 'categories', label: 'All Categories', icon: Grid, badge: categories.length },
            { id: 'parent-categories', label: 'Parent Categories', icon: FolderTree, badge: categories.length },
            { id: 'sub-categories', label: 'Sub Categories', icon: Tag, badge: allSubCategories.length },
          ],
        },
      ],
    },
    {
      group: 'ORDERS',
      items: [
        { id: 'orders', label: 'Orders & Logistics', icon: Truck, badge: orders.filter(o => o.statusCode !== 'delivered').length },
        { id: 'live-tracking', label: 'Live Tracking', icon: Compass },
      ],
    },
    {
      group: 'USERS',
      items: [
        { id: 'customers', label: 'Customers', icon: Users, badge: usersList.length },
        { id: 'referrals', label: 'Refer & Earn', icon: Gift },
        { id: 'milestones', label: 'Purchase Milestones', icon: Award },
        { id: 'partner-codes', label: 'Partner Codes', icon: Percent },
      ],
    },
    {
      group: 'MARKETING',
      items: [
        { id: 'coupons', label: 'Coupons & Offers', icon: Tag, badge: coupons.filter(c => c.isActive).length },
        { id: 'banners', label: 'Banners & Content', icon: ImageIcon, badge: banners.length },
      ],
    },
    {
      group: 'SERVICES',
      items: [
        { id: 'bookings', label: 'Bookings', icon: Calendar, badge: bookings.length },
        { id: 'services', label: 'Mistris & Services', icon: Wrench },
      ],
    },
    {
      group: 'COMMUNICATION',
      items: [
        { id: 'quotations', label: 'Project Quotes & BOQs', icon: MessageSquareQuote, badge: quotations.filter(q => q.status !== 'Closed').length, badgeStyle: 'blue-pill' },
        { id: 'faqs', label: 'Support & FAQs', icon: HelpCircle },
        { id: 'send-notification', label: 'Send Notification', icon: Send },
      ],
    },
    {
      group: 'SETTINGS',
      items: [
        { id: 'settings', label: 'General Settings', icon: Settings },
        { id: 'admin-users', label: 'Admin Users', icon: ShieldCheck },
        { id: 'system-logs', label: 'System Logs', icon: Activity },
      ],
    },
  ];

  const handleTabChange = (tabId) => {
    setAdminActiveTab(tabId);
    navigateTo('admin', { tab: tabId }, true);
    setSearchTerm('');
    setSelectedIds([]);
    setIsMobileDrawerOpen(false);
  };

  // Reusable Image Upload Field Component with Cloudinary & Firebase Storage support
  // Reusable Image Upload Field Component (Direct File Upload with Drag & Drop & Live Preview)
  function ImageUploadField({ label = 'Product / Category Image', value, onChange }) {
    const [dragOver, setDragOver] = useState(false);
    const [showPresets, setShowPresets] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [localPreview, setPreviewOnly] = useState(null);
    const fileInputRef = React.useRef(null);
    const displayValue = localPreview || value;

    const handleUploadProcess = async (file) => {
      if (!file) return;
      if (file.size > 10 * 1024 * 1024) {
        alert('File size exceeds 10MB limit.');
        return;
      }

      setIsUploading(true);
      setUploadProgress(10);

      // Instant local preview only - never the value that gets saved. A raw photo can be
      // several MB; saving it directly instead of a Cloudinary URL bloats every page that
      // lists these records (one real incident: a 12.6MB response that took 148s to load).
      const previewReader = new FileReader();
      previewReader.onload = (uploadEvent) => {
        if (!value) setPreviewOnly(uploadEvent.target.result);
      };
      previewReader.readAsDataURL(file);

      try {
        const result = await uploadCloudFile(file, `mistri/admin/${file.name}`, (p) => {
          setUploadProgress(p);
        });
        if (result && result.downloadURL) {
          onChange(result.downloadURL);
          setPreviewOnly(null);
        } else {
          throw new Error('Upload did not return a URL');
        }
      } catch (uploadErr) {
        console.warn('Cloud upload failed:', uploadErr);
        setPreviewOnly(null);
        addToast?.('Image upload failed - please check your connection and try again.', 'error');
      } finally {
        setIsUploading(false);
        setUploadProgress(0);
      }
    };

    const handleFileChange = (e) => {
      const file = e.target.files?.[0];
      if (file) handleUploadProcess(file);
      if (e.target) e.target.value = '';
    };

    const handleDrop = (e) => {
      e.preventDefault();
      setDragOver(false);
      const file = e.dataTransfer.files?.[0];
      if (file) handleUploadProcess(file);
    };

    const isCloudHosted = value && (value.includes('cloudinary.com') || value.includes('firebasestorage.app') || value.includes('googleusercontent.com'));

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        {/* Header with Label and Sample Photos toggle */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <label style={{ fontSize: '0.8rem', fontWeight: 700, color: theme.textDark }}>{label}</label>
            {isCloudHosted && (
              <span style={{ fontSize: '0.62rem', backgroundColor: '#ECFDF5', color: '#059669', padding: '1px 6px', borderRadius: '4px', fontWeight: 700, border: '1px solid #A7F3D0' }}>
                ☁️ Cloud Stored
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowPresets(!showPresets)}
            style={{
              background: 'none',
              border: 'none',
              color: theme.primaryBlue,
              fontSize: '0.72rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <Sparkles size={12} /> {showPresets ? 'Close Sample Photos' : '✨ Choose Sample Photo'}
          </button>
        </div>

        {/* Preset Sample Photo Picker Dropdown */}
        {showPresets && (
          <div style={{
            backgroundColor: '#F8FAFC',
            border: '1px solid #CBD5E1',
            borderRadius: '10px',
            padding: '0.75rem',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(85px, 1fr))',
            gap: '8px',
            maxHeight: '160px',
            overflowY: 'auto',
            marginBottom: '4px',
          }}>
            {PRESET_MATERIAL_IMAGES.map((preset, pIdx) => (
              <div
                key={pIdx}
                onClick={() => {
                  onChange(preset.url);
                  setShowPresets(false);
                }}
                style={{
                  cursor: 'pointer',
                  borderRadius: '6px',
                  overflow: 'hidden',
                  border: value === preset.url ? `2px solid ${theme.primaryBlue}` : '1px solid #E2E8F0',
                  backgroundColor: '#FFFFFF',
                  textAlign: 'center',
                  transition: 'transform 0.15s ease',
                }}
                title={preset.label}
              >
                <img src={preset.url} alt={preset.label} style={{ width: '100%', height: '48px', objectFit: 'cover' }} />
                <div style={{ fontSize: '0.62rem', fontWeight: 600, color: theme.textDark, padding: '2px 3px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {preset.label}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Hidden File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          disabled={isUploading}
          style={{ display: 'none' }}
        />

        {/* Main Upload / Preview Area */}
        {displayValue ? (
          /* STATE 1: IMAGE SELECTED - PREVIEW & ACTIONS */
          <div
            style={{
              backgroundColor: '#FFFFFF',
              border: '1.5px solid #CBD5E1',
              borderRadius: '12px',
              padding: '12px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
            }}
          >
            <div style={{ position: 'relative', width: '100%', height: '180px', borderRadius: '8px', overflow: 'hidden', backgroundColor: '#0F172A', border: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <img
                src={displayValue}
                alt="Category Preview"
                style={{ maxWidth: '100%', maxHeight: '180px', width: '100%', height: '100%', objectFit: 'contain' }}
              />

              {isUploading && (
                <div style={{
                  position: 'absolute',
                  inset: 0,
                  backgroundColor: 'rgba(15, 23, 42, 0.65)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  color: '#FFFFFF',
                }}>
                  <Loader2 size={24} className="animate-spin" style={{ animation: 'spin 1s linear infinite' }} />
                  <span style={{ fontSize: '0.78rem', fontWeight: 700 }}>Uploading {uploadProgress}%...</span>
                </div>
              )}

              {!isUploading && (
                <div style={{
                  position: 'absolute',
                  top: '8px',
                  left: '8px',
                  backgroundColor: 'rgba(16, 185, 129, 0.9)',
                  color: '#FFFFFF',
                  padding: '3px 8px',
                  borderRadius: '9999px',
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  backdropFilter: 'blur(2px)',
                }}>
                  <CheckCircle size={12} /> Image Uploaded
                </div>
              )}
            </div>

            {/* Action Buttons: Replace & Remove */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                style={{
                  flex: 1,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  padding: '0.5rem 0.85rem',
                  backgroundColor: '#EFF6FF',
                  border: '1px solid #BFDBFE',
                  borderRadius: '8px',
                  color: '#2563EB',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: isUploading ? 'not-allowed' : 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                <UploadCloud size={14} /> Change / Replace Photo
              </button>

              <button
                type="button"
                onClick={() => onChange('')}
                disabled={isUploading}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '5px',
                  padding: '0.5rem 0.85rem',
                  backgroundColor: '#FEF2F2',
                  border: '1px solid #FECACA',
                  borderRadius: '8px',
                  color: '#DC2626',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: isUploading ? 'not-allowed' : 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                <Trash2 size={13} /> Remove Photo
              </button>
            </div>
          </div>
        ) : (
          /* STATE 2: NO IMAGE - DIRECT CLICK & DRAG/DROP UPLOAD CARD */
          <div
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            style={{
              border: `2px dashed ${dragOver ? theme.primaryBlue : isUploading ? '#F59E0B' : '#CBD5E1'}`,
              borderRadius: '12px',
              padding: '1.5rem 1rem',
              backgroundColor: dragOver ? '#EFF6FF' : isUploading ? '#FFFBEB' : '#F8FAFC',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '10px',
              cursor: isUploading ? 'not-allowed' : 'pointer',
              transition: 'all 0.15s ease',
              textAlign: 'center',
            }}
          >
            {isUploading ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                <Loader2 size={28} color="#D97706" className="animate-spin" style={{ animation: 'spin 1s linear infinite' }} />
                <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#D97706' }}>
                  Uploading to Cloud Storage ({uploadProgress}%)...
                </span>
              </div>
            ) : (
              <>
                <div style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '50%',
                  backgroundColor: '#EFF6FF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#2563EB',
                }}>
                  <UploadCloud size={24} />
                </div>

                <div>
                  <div style={{ fontSize: '0.86rem', fontWeight: 800, color: theme.textDark, marginBottom: '2px' }}>
                    Click to Upload Image or Drag & Drop
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
                    Supports PNG, JPG, JPEG, WEBP (Max 10MB)
                  </div>
                </div>

                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '0.45rem 1rem',
                    backgroundColor: '#FFFFFF',
                    border: '1.5px solid #CBD5E1',
                    borderRadius: '8px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    color: theme.textDark,
                    boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                    marginTop: '2px',
                  }}
                >
                  <UploadCloud size={14} color="#2563EB" /> Choose Photo from Device
                </div>
              </>
            )}
          </div>
        )}
      </div>
    );
  }

  // -------------------------------------------------------------
  // Categories Dataset Filtering & Pagination
  // -------------------------------------------------------------
  const filteredCategories = useMemo(() => {
    let list = categories.map((cat, idx) => {
      // Enrich with counts if not present
      const subCount = Array.isArray(cat.subcategories) ? cat.subcategories.length : 0;
      const prodCount = cat.productCount || products.filter(
        (p) => p.categorySlug === cat.slug || p.category?.toLowerCase() === cat.name?.toLowerCase()
      ).length;
      const sectionName = cat.section || 'General';
      const isActive = cat.isActive !== false;
      const createdOn = cat.createdOn || '12 Jan 2024, 10:30 AM';
      const lastUpdated = cat.lastUpdated || '16 Sep 2024, 02:45 PM';

      return {
        ...cat,
        subCount,
        prodCount,
        sectionName,
        isActive,
        createdOn,
        lastUpdated,
      };
    });

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      list = list.filter(
        (c) =>
          c.name?.toLowerCase().includes(q) ||
          c.slug?.toLowerCase().includes(q) ||
          c.sectionName?.toLowerCase().includes(q) ||
          c.description?.toLowerCase().includes(q)
      );
    }

    if (selectedSectionFilter !== 'All') {
      list = list.filter((c) => c.sectionName === selectedSectionFilter);
    }

    if (selectedStatusFilter !== 'All') {
      const wantActive = selectedStatusFilter === 'Active';
      list = list.filter((c) => c.isActive === wantActive);
    }

    // Sorting
    list.sort((a, b) => {
      if (sortBy === 'name-asc') return a.name.localeCompare(b.name);
      if (sortBy === 'name-desc') return b.name.localeCompare(a.name);
      if (sortBy === 'products-desc') return b.prodCount - a.prodCount;
      if (sortBy === 'products-asc') return a.prodCount - b.prodCount;
      return 0;
    });

    return list;
  }, [categories, searchTerm, selectedSectionFilter, selectedStatusFilter, sortBy]);

  // Pagination Slice
  const totalPages = Math.ceil(filteredCategories.length / rowsPerPage) || 1;
  const paginatedCategories = useMemo(() => {
    const start = (currentPage - 1) * rowsPerPage;
    return filteredCategories.slice(start, start + rowsPerPage);
  }, [filteredCategories, currentPage, rowsPerPage]);

  // Handle selection toggles
  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedIds(paginatedCategories.map((c) => c.id || c.slug));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectOne = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Handle Drawer Save Changes
  const handleSaveDrawer = () => {
    if (!editFormData) return;
    updateCategory(editFormData.id || editFormData.slug, editFormData);
    setInspectedCategory({ ...editFormData });
    addToast('Category changes saved successfully!', 'success');
  };

  // Handle Delete Category
  const handleDeleteCategory = (cat) => {
    if (window.confirm(`Are you sure you want to delete category "${cat.name}"?`)) {
      deleteCategory(cat.id || cat.slug);
      if (inspectedCategory?.id === cat.id) {
        setInspectedCategory(categories.find((c) => c.id !== cat.id) || null);
      }
      addToast(`Category ${cat.name} removed`, 'info');
    }
  };

  // Batch actions
  const handleBatchActivate = () => {
    selectedIds.forEach((id) => {
      updateCategory(id, { isActive: true });
    });
    addToast(`Activated ${selectedIds.length} categories`, 'success');
    setSelectedIds([]);
  };

  const handleBatchDeactivate = () => {
    selectedIds.forEach((id) => {
      updateCategory(id, { isActive: false });
    });
    addToast(`Deactivated ${selectedIds.length} categories`, 'warning');
    setSelectedIds([]);
  };

  const handleBatchDelete = () => {
    if (window.confirm(`Delete ${selectedIds.length} selected categories?`)) {
      selectedIds.forEach((id) => deleteCategory(id));
      setSelectedIds([]);
      addToast('Selected categories deleted', 'info');
    }
  };

  // -------------------------------------------------------------
  // Product Catalog Dataset Filtering & Calculations
  // -------------------------------------------------------------
  const filteredProducts = useMemo(() => {
    let list = products.map((p, idx) => {
      const mrp = Number(p.mrp) || Math.round((Number(p.price) || 350) * 1.25);
      const price = Number(p.price) || 300;
      const marginAmount = Math.max(0, mrp - price);
      const marginPercent = Math.round((marginAmount / (mrp || 1)) * 100);
      const stock = typeof p.stockCount === 'number' ? p.stockCount : (p.inStock !== false ? 350 : 0);
      const inStock = p.inStock !== false && stock > 0;
      const isLowStock = stock > 0 && stock <= 80;
      const isOutOfStock = !inStock || stock === 0;

      // Multi-hub stock indicators (HA: Hub Available, HR: Hub Reserved, SA: Site Available, SC: Site Consigned)
      const haStock = stock;
      const hrStock = Math.round(stock * 0.12);
      const saStock = Math.round(stock * 0.35);
      const scStock = isOutOfStock ? 0 : Math.round(stock * 0.04);

      return {
        ...p,
        mrp,
        price,
        marginAmount,
        marginPercent,
        stock,
        inStock,
        isLowStock,
        isOutOfStock,
        haStock,
        hrStock,
        saStock,
        scStock,
        seller: p.seller || 'Hub Catalog',
        unit: p.unit || 'Unit',
        category: p.category || 'General Material',
        subcategory: p.subcategory || 'Standard Specification',
        brand: p.brand || 'Mistri Verified',
        status: p.status || (inStock ? 'PUBLISHED' : 'OUT_OF_STOCK'),
        specText: p.specText || (p.specifications && Object.values(p.specifications)[0]) || '51 Microns | Heavy Gauge',
      };
    });

    if (productSearch.trim()) {
      const q = productSearch.toLowerCase();
      list = list.filter(
        (p) =>
          p.name?.toLowerCase().includes(q) ||
          p.brand?.toLowerCase().includes(q) ||
          p.category?.toLowerCase().includes(q) ||
          p.subcategory?.toLowerCase().includes(q) ||
          p.id?.toLowerCase().includes(q)
      );
    }

    if (productCategoryFilter !== 'All') {
      list = list.filter(
        (p) =>
          p.category === productCategoryFilter ||
          p.categorySlug === productCategoryFilter ||
          p.name?.toLowerCase().includes(productCategoryFilter.toLowerCase())
      );
    }

    if (productSectionFilter !== 'All') {
      list = list.filter((p) => p.section === productSectionFilter || p.sectionName === productSectionFilter);
    }

    if (productStockFilter === 'inStock') {
      list = list.filter((p) => p.inStock && !p.isOutOfStock);
    } else if (productStockFilter === 'lowStock') {
      list = list.filter((p) => p.isLowStock);
    } else if (productStockFilter === 'outOfStock') {
      list = list.filter((p) => p.isOutOfStock);
    }

    if (productCatalogTab === 'alerts') {
      list = list.filter((p) => p.isLowStock || p.isOutOfStock);
    }

    return list;
  }, [products, productSearch, productCategoryFilter, productSectionFilter, productStockFilter, productCatalogTab]);

  const productStats = useMemo(() => {
    const all = products.length;
    let active = 0;
    let low = 0;
    let out = 0;
    products.forEach((p) => {
      const s = typeof p.stockCount === 'number' ? p.stockCount : (p.inStock !== false ? 200 : 0);
      if (p.inStock !== false && s > 0) active++;
      if (s > 0 && s <= 80) low++;
      if (p.inStock === false || s === 0) out++;
    });
    return { all, active, low, out };
  }, [products]);

  // Product Actions Handlers
  const handleOpenAddProduct = () => {
    const defaultCat = categories && categories.length > 0 ? categories[0] : null;
    setProductFormData({
      id: '',
      name: '',
      slug: '',
      description: '',
      brand: 'UltraTech',
      section: defaultCat?.section || defaultCat?.sectionName || 'Civil & Interiors',
      category: defaultCat ? defaultCat.name : 'Cement',
      categorySlug: defaultCat ? defaultCat.slug : 'cement',
      subcategory: defaultCat && Array.isArray(defaultCat.subcategories) && defaultCat.subcategories.length > 0 ? defaultCat.subcategories[0] : '',
      unit: '50kg Bag',
      mrp: '',
      price: '',
      stockCount: 500,
      minOrderQty: 1,
      gstRate: 18,
      image: '',
      gallery: [],
      variants: [],
      variantGroups: [],
      trustBadge1Title: '100%',
      trustBadge1Sub: 'Genuine',
      returnPolicyTitle: 'Non',
      returnPolicySub: 'Returnable',
      replacementPolicyTitle: '7 Day',
      replacementPolicySub: 'Replacement',
      quickAnswer: '',
      highlights: '',
      status: 'PUBLISHED',
      isFeatured: true,
    });
    setProductModalTab('general');
    setActiveModal('create-product');
  };

  const handleOpenEditProduct = (prod) => {
    setProductFormData({
      id: prod.id,
      name: prod.name || '',
      slug: prod.slug || '',
      description: prod.description || '',
      brand: prod.brand || 'UltraTech',
      section: prod.section || 'Civil & Interiors',
      category: prod.category || (categories[0]?.name || 'Cement'),
      categorySlug: prod.categorySlug || (categories[0]?.slug || 'cement'),
      subcategory: prod.subcategory || '',
      unit: prod.unit || '50kg Bag',
      mrp: prod.mrp || Math.round((prod.price || 300) * 1.25),
      price: prod.price || 300,
      stockCount: typeof prod.stockCount === 'number' ? prod.stockCount : 500,
      minOrderQty: prod.minOrderQty || 1,
      gstRate: prod.gstRate || 18,
      image: prod.image || 'https://images.unsplash.com/photo-1590069261209-f8e9b8642343?auto=format&fit=crop&q=80&w=400',
      gallery: Array.isArray(prod.gallery) ? prod.gallery : [],
      variants: Array.isArray(prod.variants) ? prod.variants : [],
      variantGroups: Array.isArray(prod.variantGroups) ? prod.variantGroups : [],
      trustBadge1Title: prod.trustBadge1Title || '100%',
      trustBadge1Sub: prod.trustBadge1Sub || 'Genuine',
      returnPolicyTitle: prod.returnPolicyTitle || (prod.isReturnable ? '7 Days' : 'Non'),
      returnPolicySub: prod.returnPolicySub || (prod.isReturnable ? 'Returnable' : 'Returnable'),
      replacementPolicyTitle: prod.replacementPolicyTitle || '7 Day',
      replacementPolicySub: prod.replacementPolicySub || 'Replacement',
      quickAnswer: prod.quickAnswer || '',
      highlights: prod.highlights || '',
      status: prod.status || (prod.inStock ? 'PUBLISHED' : 'OUT_OF_STOCK'),
      isFeatured: prod.isFeatured !== undefined ? prod.isFeatured : true,
      order: prod.order !== undefined && prod.order !== null ? prod.order : '',
    });
    setProductModalTab('general');
    setActiveModal('edit-product');
  };

  const handleSaveProduct = (e) => {
    if (e) e.preventDefault();
    if (!productFormData.name || !productFormData.name.trim()) {
      addToast('Please enter a product title', 'warning');
      return;
    }

    const name = productFormData.name.trim();
    const slug = productFormData.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    // If admin defined variants, the first variant is what customers see by default, so
    // it also sets the product's listed price, MRP, stock and unit.
    const firstVariant = Array.isArray(productFormData.variants) && productFormData.variants.length > 0 ? productFormData.variants[0] : null;
    const priceSource = firstVariant && firstVariant.price !== '' && firstVariant.price !== undefined ? firstVariant.price : productFormData.price;
    const mrpSource = firstVariant && Number(firstVariant.mrp) > 0 ? firstVariant.mrp : productFormData.mrp;
    if (priceSource === '' || priceSource === undefined || priceSource === null || !(Number(priceSource) >= 0)) {
      addToast(firstVariant ? 'Please enter a price for the first variant' : 'Please enter a price for the product', 'warning');
      return;
    }
    const price = Number(priceSource);
    const mrp = Number(mrpSource) > 0 ? Number(mrpSource) : Math.round(price * 1.25);
    const stockCount = firstVariant
      ? (Number(firstVariant.stockCount) >= 0 ? Number(firstVariant.stockCount) : 500)
      : (productFormData.stockCount !== '' && productFormData.stockCount !== undefined && !isNaN(productFormData.stockCount) ? Number(productFormData.stockCount) : 500);
    const inStock = productFormData.status !== 'OUT_OF_STOCK' && stockCount > 0;
    const category = productFormData.category || (categories && categories[0]?.name) || 'Cement';
    const foundCat = categories.find((c) => c.name?.toLowerCase() === category.toLowerCase() || c.slug === productFormData.categorySlug);
    const categorySlug = productFormData.categorySlug || foundCat?.slug || category.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const image = productFormData.image || 'https://images.unsplash.com/photo-1590069261209-f8e9b8642343?auto=format&fit=crop&q=80&w=400';

    const productPayload = {
      ...productFormData,
      name,
      slug,
      price,
      mrp,
      stockCount,
      inStock,
      category,
      categorySlug,
      order: productFormData.order === '' || productFormData.order === undefined ? null : Number(productFormData.order),
      section: foundCat?.section || foundCat?.sectionName || productFormData.section || 'Civil & Interiors',
      brand: productFormData.brand || 'UltraTech',
      unit: firstVariant ? (firstVariant.unit || productFormData.unit || 'Standard Unit') : (productFormData.unit || 'Standard Unit'),
      image,
      gallery: Array.isArray(productFormData.gallery) ? productFormData.gallery : [],
      variants: Array.isArray(productFormData.variants) ? productFormData.variants : [],
      isFeatured: productFormData.isFeatured !== undefined ? productFormData.isFeatured : true,
      isPopular: true,
    };

    if (activeModal === 'edit-product' && productFormData.id) {
      updateProduct(productFormData.id, productPayload);
      addToast(`Product "${name}" updated successfully!`, 'success');
    } else {
      const newId = `prod_${Date.now()}`;
      addProduct({
        ...productPayload,
        id: newId,
      });
      addToast(`Product "${name}" published to catalog!`, 'success');
    }

    setActiveModal(null);
  };

  // -------------------------------------------------------------
  // Inline Styles & CSS Variables for the Light Blue SaaS Design
  // -------------------------------------------------------------
  const theme = {
    bg: '#EDF4FB',
    sidebarBg: '#E8F2FA',
    sidebarBorder: '#D6E4F0',
    headerBg: '#E8F2FA',
    headerBorder: '#D6E4F0',
    cardBg: '#FFFFFF',
    cardBorder: '#D9E6F2',
    primaryBlue: '#0066FF',
    primaryBlueHover: '#0052CC',
    primaryBlueLight: '#DCEBF8',
    textDark: '#08274C',
    textMuted: '#58738D',
    textSubtle: '#7E9BB5',
    tableBorder: '#E6EFF7',
    tableHeaderBg: '#F3F8FC',
    badgeGreen: '#10B981',
    badgeGreenLight: '#ECFDF5',
    badgeOrange: '#FF6B00',
    badgeOrangeLight: '#FFF7ED',
    badgePurple: '#7C3AED',
    badgePurpleLight: '#F5F3FF',
    badgeBlue: '#0066FF',
    badgeBlueLight: '#EFF6FF',
    badgeRed: '#EF4444',
    badgeRedLight: '#FEF2F2',
  };

  // Local state for Admin Login Form
  const [adminEmailInput, setAdminEmailInput] = useState('admin@gmail.com');
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [adminAuthError, setAdminAuthError] = useState('');
  const [isAdminSubmitting, setIsAdminSubmitting] = useState(false);

  const handleAdminLoginSubmit = async (e) => {
    if (e) e.preventDefault();
    setAdminAuthError('');
    setIsAdminSubmitting(true);

    try {
      const res = await adminLogin(adminEmailInput, adminPasswordInput);
      if (!res.success) {
        setAdminAuthError(res.message || 'Invalid administrator email or password');
      }
    } catch (err) {
      setAdminAuthError(err.message || 'Authentication error');
    } finally {
      setIsAdminSubmitting(false);
    }
  };

  // -------------------------------------------------------------
  // Exclusive Admin Authentication Gate
  // -------------------------------------------------------------
  if (!adminUser) {
    return (
      <div style={{
        minHeight: '100vh',
        backgroundColor: '#07101E',
        backgroundImage: 'radial-gradient(circle at 50% 20%, rgba(0, 102, 255, 0.18) 0%, transparent 60%), radial-gradient(circle at 80% 80%, rgba(241, 90, 36, 0.15) 0%, transparent 50%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.5rem',
        position: 'relative',
        overflow: 'hidden',
        fontFamily: "'Plus Jakarta Sans', 'Inter', -apple-system, sans-serif",
      }}>
        {/* Ambient Grid Pattern Overlay */}
        <div style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: 'linear-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255, 255, 255, 0.03) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
          pointerEvents: 'none',
        }} />

        {/* Central Auth Card Container */}
        <div style={{
          width: '100%',
          maxWidth: '460px',
          backgroundColor: '#0F1D33',
          border: '1px solid rgba(255, 255, 255, 0.12)',
          borderRadius: '24px',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7), 0 0 40px rgba(0, 102, 255, 0.15)',
          padding: '2.5rem 2.25rem',
          position: 'relative',
          zIndex: 10,
          backdropFilter: 'blur(16px)',
        }}>
          {/* Header & Security Badge */}
          <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '64px',
              height: '64px',
              borderRadius: '18px',
              background: 'linear-gradient(135deg, #0066FF 0%, #0044B3 100%)',
              color: '#FFFFFF',
              boxShadow: '0 8px 24px rgba(0, 102, 255, 0.35)',
              marginBottom: '1rem',
            }}>
              <ShieldCheck size={34} />
            </div>

            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 12px',
              borderRadius: '9999px',
              backgroundColor: 'rgba(241, 90, 36, 0.15)',
              border: '1px solid rgba(241, 90, 36, 0.35)',
              color: '#FF7A45',
              fontSize: '0.7rem',
              fontWeight: 800,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              marginBottom: '0.75rem',
            }}>
              <Lock size={12} /> RESTRICTED ACCESS • ADMIN ONLY
            </div>

            <h1 style={{
              fontSize: '1.65rem',
              fontWeight: 900,
              color: '#FFFFFF',
              margin: '0 0 0.4rem 0',
              letterSpacing: '-0.02em',
            }}>
              MISTRI Admin Login
            </h1>
            <p style={{
              fontSize: '0.84rem',
              color: '#94A3B8',
              margin: 0,
              lineHeight: 1.45,
            }}>
              Authorized system administrator access only. Enter root credentials to manage the platform.
            </p>
          </div>


          {/* Error Alert Banner */}
          {adminAuthError && (
            <div style={{
              backgroundColor: 'rgba(239, 68, 68, 0.15)',
              border: '1px solid rgba(239, 68, 68, 0.4)',
              borderRadius: '10px',
              padding: '0.75rem 1rem',
              color: '#FCA5A5',
              fontSize: '0.8rem',
              fontWeight: 600,
              marginBottom: '1.25rem',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}>
              <AlertCircle size={16} color="#EF4444" style={{ flexShrink: 0 }} />
              <span>{adminAuthError}</span>
            </div>
          )}

          {/* Admin Login Form */}
          <form onSubmit={handleAdminLoginSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
            {/* Email Field */}
            <div>
              <label style={{
                display: 'block',
                fontSize: '0.74rem',
                fontWeight: 800,
                color: '#CBD5E1',
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                marginBottom: '6px',
              }}>
                Administrator Email
              </label>
              <div style={{
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
              }}>
                <Mail
                  size={17}
                  color="#64748B"
                  style={{ position: 'absolute', left: '14px', pointerEvents: 'none' }}
                />
                <input
                  type="email"
                  required
                  value={adminEmailInput}
                  onChange={(e) => setAdminEmailInput(e.target.value)}
                  placeholder="admin@gmail.com"
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem 0.75rem 2.65rem',
                    borderRadius: '10px',
                    border: '1px solid #2A3F60',
                    backgroundColor: '#091528',
                    color: '#FFFFFF',
                    fontSize: '0.9rem',
                    fontWeight: 600,
                    outline: 'none',
                    transition: 'border-color 0.15s ease',
                  }}
                  onFocus={(e) => e.target.style.borderColor = '#0066FF'}
                  onBlur={(e) => e.target.style.borderColor = '#2A3F60'}
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <label style={{
                  fontSize: '0.74rem',
                  fontWeight: 800,
                  color: '#CBD5E1',
                  letterSpacing: '0.04em',
                  textTransform: 'uppercase',
                }}>
                  Admin Password
                </label>
              </div>
              <div style={{
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
              }}>
                <Lock
                  size={17}
                  color="#64748B"
                  style={{ position: 'absolute', left: '14px', pointerEvents: 'none' }}
                />
                <input
                  type={showAdminPassword ? 'text' : 'password'}
                  required
                  value={adminPasswordInput}
                  onChange={(e) => setAdminPasswordInput(e.target.value)}
                  placeholder="Enter admin password"
                  style={{
                    width: '100%',
                    padding: '0.75rem 2.75rem 0.75rem 2.65rem',
                    borderRadius: '10px',
                    border: '1px solid #2A3F60',
                    backgroundColor: '#091528',
                    color: '#FFFFFF',
                    fontSize: '0.9rem',
                    fontWeight: 600,
                    outline: 'none',
                    transition: 'border-color 0.15s ease',
                  }}
                  onFocus={(e) => e.target.style.borderColor = '#0066FF'}
                  onBlur={(e) => e.target.style.borderColor = '#2A3F60'}
                />
                <button
                  type="button"
                  onClick={() => setShowAdminPassword(!showAdminPassword)}
                  style={{
                    position: 'absolute',
                    right: '12px',
                    background: 'none',
                    border: 'none',
                    color: '#64748B',
                    cursor: 'pointer',
                    padding: '4px',
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  {showAdminPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isAdminSubmitting}
              style={{
                marginTop: '0.5rem',
                width: '100%',
                padding: '0.85rem 1.5rem',
                borderRadius: '12px',
                border: 'none',
                background: 'linear-gradient(135deg, #0066FF 0%, #0052CC 100%)',
                color: '#FFFFFF',
                fontWeight: 800,
                fontSize: '0.9rem',
                letterSpacing: '0.03em',
                cursor: isAdminSubmitting ? 'not-allowed' : 'pointer',
                boxShadow: '0 4px 16px rgba(0, 102, 255, 0.4)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                if (!isAdminSubmitting) e.currentTarget.style.transform = 'translateY(-1px)';
              }}
              onMouseLeave={(e) => {
                if (!isAdminSubmitting) e.currentTarget.style.transform = 'none';
              }}
            >
              {isAdminSubmitting ? (
                <>
                  <RefreshCw size={18} style={{ animation: 'spin 0.6s linear infinite' }} />
                  <span>AUTHENTICATING...</span>
                </>
              ) : (
                <>
                  <Key size={18} />
                  <span>LOG IN TO ADMIN HUB</span>
                </>
              )}
            </button>
          </form>

          {/* Return to Customer Store */}
          <div style={{ marginTop: '1.75rem', textAlign: 'center', paddingTop: '1.25rem', borderTop: '1px solid rgba(255, 255, 255, 0.08)' }}>
            <button
              type="button"
              onClick={() => navigateTo('home')}
              style={{
                background: 'none',
                border: 'none',
                color: '#94A3B8',
                fontSize: '0.82rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                transition: 'color 0.15s ease',
              }}
              onMouseEnter={(e) => e.currentTarget.style.color = '#FFFFFF'}
              onMouseLeave={(e) => e.currentTarget.style.color = '#94A3B8'}
            >
              <ArrowLeft size={14} /> Return to Customer Storefront
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      display: 'flex',
      minHeight: '100vh',
      backgroundColor: theme.bg,
      color: theme.textDark,
      fontFamily: "'Plus Jakarta Sans', 'Inter', -apple-system, sans-serif",
      fontSize: '14px',
    }}>
      {/* ========================================================= */}
      {/* 1. LEFT SIDEBAR NAVIGATION (LIGHT BLUE)                   */}
      {/* ========================================================= */}
      {/* Mobile Backdrop Overlay */}
      <div
        className={`admin-mobile-backdrop ${isMobileDrawerOpen ? 'active' : ''}`}
        onClick={() => setIsMobileDrawerOpen(false)}
      />

      <aside
        className={`admin-sidebar ${isMobileDrawerOpen ? 'mobile-open' : ''}`}
        style={{
          width: isSidebarCollapsed ? '72px' : '260px',
          backgroundColor: theme.sidebarBg,
          borderRight: `1px solid ${theme.sidebarBorder}`,
          display: 'flex',
          flexDirection: 'column',
          position: 'sticky',
          top: 0,
          height: '100vh',
          zIndex: 50,
          transition: 'width 0.2s ease',
          flexShrink: 0,
        }}
      >
        {/* Brand / Logo */}
        <div
          style={{
            height: '68px',
            padding: isSidebarCollapsed ? '0 0.5rem' : '0 1.25rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: isSidebarCollapsed ? 'center' : 'space-between',
            borderBottom: `1px solid ${theme.sidebarBorder}`,
          }}
        >
          {!isSidebarCollapsed ? (
            <div style={{ cursor: 'pointer' }} onClick={() => handleTabChange('dashboard')}>
              <Logo size="medium" showTagline={true} />
            </div>
          ) : (
            <div
              onClick={() => handleTabChange('dashboard')}
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                backgroundColor: '#08274C',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 900,
                fontSize: '1.1rem',
                cursor: 'pointer',
              }}
            >
              M
            </div>
          )}

          {/* Mobile Close Button */}
          <button
            type="button"
            className="admin-mobile-close-btn"
            onClick={() => setIsMobileDrawerOpen(false)}
            title="Close Menu"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation Menus with Scrollbar */}
        <nav style={{
          flex: 1,
          overflowY: 'auto',
          padding: '0.75rem 0.75rem 1.5rem 0.75rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.25rem',
        }}>
          {sidebarNavGroups.map((grp, gIdx) => (
            <div key={gIdx} style={{ marginBottom: grp.group ? '0.6rem' : '0.2rem' }}>
              {grp.group && !isSidebarCollapsed && (
                <div style={{
                  fontSize: '0.68rem',
                  fontWeight: 800,
                  letterSpacing: '0.06em',
                  color: '#607D9B',
                  padding: '0.6rem 0.6rem 0.3rem 0.6rem',
                  textTransform: 'uppercase',
                }}>
                  {grp.group}
                </div>
              )}
              {grp.items.map((item) => {
                const Icon = item.icon;
                const isItemParent = item.isExpandable && item.children;
                const isParentActive = ['categories', 'parent-categories', 'sub-categories', 'category-products'].includes(adminActiveTab);
                const isActive = item.id === 'categories'
                  ? isParentActive
                  : adminActiveTab === item.id;

                if (isItemParent) {
                  return (
                    <div key={item.id} style={{ marginBottom: '4px' }}>
                      <button
                        onClick={() => {
                          setIsCategoryMenuOpen(!isCategoryMenuOpen);
                        }}
                        title={isSidebarCollapsed ? item.label : undefined}
                        style={{
                          width: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: isSidebarCollapsed ? 'center' : 'space-between',
                          padding: isSidebarCollapsed ? '0.65rem 0' : '0.55rem 0.75rem',
                          borderRadius: '9px',
                          backgroundColor: isParentActive ? '#E6F0FA' : 'transparent',
                          color: isParentActive ? theme.primaryBlue : '#1E3A5F',
                          border: 'none',
                          cursor: 'pointer',
                          fontWeight: isParentActive ? 700 : 500,
                          fontSize: '0.85rem',
                          transition: 'all 0.15s ease',
                          marginBottom: '2px',
                        }}
                        onMouseEnter={(e) => {
                          if (!isParentActive) e.currentTarget.style.backgroundColor = '#DCE8F5';
                        }}
                        onMouseLeave={(e) => {
                          if (!isParentActive) e.currentTarget.style.backgroundColor = 'transparent';
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <Icon size={18} color={isParentActive ? theme.primaryBlue : '#4B6B8A'} />
                          {!isSidebarCollapsed && <span>{item.label}</span>}
                        </div>

                        {!isSidebarCollapsed && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            {item.badge && (
                              <span style={{
                                fontSize: '0.72rem',
                                fontWeight: 700,
                                padding: '1px 7px',
                                borderRadius: '12px',
                                backgroundColor: isParentActive ? theme.primaryBlue : '#D2E5F7',
                                color: isParentActive ? '#FFFFFF' : theme.primaryBlue,
                              }}>
                                {item.badge}
                              </span>
                            )}
                            {isCategoryMenuOpen ? (
                              <ChevronDown size={15} color={isParentActive ? theme.primaryBlue : '#4B6B8A'} />
                            ) : (
                              <ChevronRight size={15} color={isParentActive ? theme.primaryBlue : '#4B6B8A'} />
                            )}
                          </div>
                        )}
                      </button>

                      {/* 3 Sub-tabs in Sidebar: All Categories, Parent Categories, Sub Categories */}
                      {isCategoryMenuOpen && !isSidebarCollapsed && (
                        <div style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '2px',
                          marginTop: '2px',
                          marginLeft: '12px',
                          paddingLeft: '10px',
                          borderLeft: '2px solid #CBD5E1',
                        }}>
                          {item.children.map((child) => {
                            const ChildIcon = child.icon;
                            const isChildActive = adminActiveTab === child.id || (child.id === 'categories' && adminActiveTab === 'category-products');
                            return (
                              <button
                                key={child.id}
                                onClick={() => handleTabChange(child.id)}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  padding: '0.45rem 0.65rem',
                                  borderRadius: '7px',
                                  backgroundColor: isChildActive ? theme.primaryBlue : 'transparent',
                                  color: isChildActive ? '#FFFFFF' : '#334155',
                                  border: 'none',
                                  cursor: 'pointer',
                                  fontWeight: isChildActive ? 700 : 500,
                                  fontSize: '0.8rem',
                                  transition: 'all 0.15s ease',
                                }}
                                onMouseEnter={(e) => {
                                  if (!isChildActive) e.currentTarget.style.backgroundColor = '#E2E8F0';
                                }}
                                onMouseLeave={(e) => {
                                  if (!isChildActive) e.currentTarget.style.backgroundColor = 'transparent';
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <ChildIcon size={14} color={isChildActive ? '#FFFFFF' : '#64748B'} />
                                  <span>{child.label}</span>
                                </div>
                                {child.badge && (
                                  <span style={{
                                    fontSize: '0.68rem',
                                    fontWeight: 700,
                                    padding: '1px 6px',
                                    borderRadius: '10px',
                                    backgroundColor: isChildActive ? 'rgba(255,255,255,0.25)' : '#E2E8F0',
                                    color: isChildActive ? '#FFFFFF' : '#475569',
                                  }}>
                                    {child.badge}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                }

                return (
                  <button
                    key={item.id}
                    onClick={() => handleTabChange(item.id)}
                    title={isSidebarCollapsed ? item.label : undefined}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: isSidebarCollapsed ? 'center' : 'space-between',
                      padding: isSidebarCollapsed ? '0.65rem 0' : '0.55rem 0.75rem',
                      borderRadius: '9px',
                      backgroundColor: isActive ? theme.primaryBlue : 'transparent',
                      color: isActive ? '#FFFFFF' : '#1E3A5F',
                      border: 'none',
                      cursor: 'pointer',
                      fontWeight: isActive ? 700 : 500,
                      fontSize: '0.85rem',
                      transition: 'all 0.15s ease',
                      marginBottom: '2px',
                    }}
                    onMouseEnter={(e) => {
                      if (!isActive) e.currentTarget.style.backgroundColor = '#DCE8F5';
                    }}
                    onMouseLeave={(e) => {
                      if (!isActive) e.currentTarget.style.backgroundColor = 'transparent';
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <Icon size={18} color={isActive ? '#FFFFFF' : '#4B6B8A'} />
                      {!isSidebarCollapsed && <span>{item.label}</span>}
                    </div>

                    {!isSidebarCollapsed && item.badge && (
                      <span style={{
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        padding: '1px 7px',
                        borderRadius: '12px',
                        backgroundColor: isActive
                          ? 'rgba(255,255,255,0.25)'
                          : item.badgeStyle === 'blue-pill'
                          ? theme.primaryBlue
                          : '#D2E5F7',
                        color: isActive ? '#FFFFFF' : item.badgeStyle === 'blue-pill' ? '#FFFFFF' : theme.primaryBlue,
                      }}>
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}

          {/* Admin Session & Logout Footer */}
          <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {!isSidebarCollapsed ? (
              <div style={{
                padding: '0.75rem',
                borderRadius: '10px',
                backgroundColor: '#EBF4FD',
                border: '1px solid #D0E2F2',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                  <div style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    backgroundColor: theme.primaryBlue,
                    color: '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 800,
                    fontSize: '0.75rem',
                    flexShrink: 0,
                  }}>
                    {adminUser?.name ? adminUser.name.charAt(0).toUpperCase() : 'A'}
                  </div>
                  <div style={{ minWidth: 0, overflow: 'hidden' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#08274C', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                      {adminUser?.name || 'Administrator'}
                    </div>
                    <div style={{ fontSize: '0.66rem', color: '#64748B', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                      {adminUser?.email || 'admin@gmail.com'}
                    </div>
                  </div>
                </div>
                <button
                  onClick={adminLogout}
                  title="Logout Admin"
                  style={{
                    background: '#FFFFFF',
                    border: '1px solid #CBD5E1',
                    borderRadius: '6px',
                    padding: '5px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#EF4444',
                    transition: 'all 0.15s ease',
                    flexShrink: 0,
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#FEF2F2'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#FFFFFF'; }}
                >
                  <LogOut size={14} />
                </button>
              </div>
            ) : (
              <button
                onClick={adminLogout}
                title="Logout Admin"
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '8px',
                  backgroundColor: '#FEF2F2',
                  border: '1px solid #FECACA',
                  color: '#EF4444',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  margin: '0 auto',
                }}
              >
                <LogOut size={16} />
              </button>
            )}
          </div>
        </nav>
      </aside>

      {/* ========================================================= */}
      {/* 2. MAIN WORKSPACE AREA (WITH LIGHT BLUE HEADER)           */}
      {/* ========================================================= */}
      <div className="admin-main-container" style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, overflowX: 'hidden' }}>
        {/* TOP HEADER BAR (LIGHT BLUE) */}
        <header
          className="admin-top-header"
          style={{
            height: '68px',
            backgroundColor: theme.headerBg,
            borderBottom: `1px solid ${theme.headerBorder}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 1.75rem',
            position: 'sticky',
            top: 0,
            zIndex: 40,
          }}
        >
          {/* Left: Sidebar Toggle & Global Search Bar */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flex: 1, maxWidth: '620px' }}>
            <button
              onClick={() => {
                if (window.innerWidth <= 1024) {
                  setIsMobileDrawerOpen(!isMobileDrawerOpen);
                } else {
                  setIsSidebarCollapsed(!isSidebarCollapsed);
                }
              }}
              style={{
                background: '#FFFFFF',
                border: '1px solid #D0E2F2',
                cursor: 'pointer',
                color: '#335372',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '7px',
                borderRadius: '8px',
                boxShadow: '0 1px 2px rgba(8, 39, 76, 0.04)',
              }}
              title="Toggle Navigation Menu"
            >
              <Menu size={20} />
            </button>

            {/* Global Search Bar */}
            <div
              className="admin-global-search-container"
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                backgroundColor: '#FFFFFF',
                border: '1px solid #D0E2F2',
                borderRadius: '10px',
                padding: '0.45rem 0.85rem',
                gap: '8px',
                boxShadow: '0 1px 3px rgba(8, 39, 76, 0.04)',
              }}
            >
              <Search size={16} color="#7E9BB5" />
              <input
                type="text"
                placeholder="Search products, orders, users, categories..."
                value={globalSearch}
                onChange={(e) => {
                  setGlobalSearch(e.target.value);
                  setSearchTerm(e.target.value);
                }}
                style={{
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  fontSize: '0.85rem',
                  color: theme.textDark,
                  width: '100%',
                }}
              />
              <span
                style={{
                  fontSize: '0.7rem',
                  fontWeight: 600,
                  color: '#58738D',
                  backgroundColor: '#EDF5FC',
                  border: '1px solid #D0E2F2',
                  padding: '2px 6px',
                  borderRadius: '5px',
                }}
              >
                Ctrl K
              </span>
            </div>
          </div>

          {/* Right Header Controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            {/* View Storefront Link */}
            <button
              className="admin-storefront-btn"
              onClick={() => navigateTo('home')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '0.45rem 0.85rem',
                backgroundColor: '#FFFFFF',
                border: '1px solid #D0E2F2',
                borderRadius: '8px',
                color: '#08274C',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                boxShadow: '0 1px 2px rgba(8, 39, 76, 0.04)',
              }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#F0F6FC'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#FFFFFF'}
            >
              <Store size={15} color="#0066FF" />
              <span>View User Store</span>
            </button>

            {/* Notification Bell */}
            <div style={{ position: 'relative' }}>
              <button
                onClick={() => setIsNotificationOpen(!isNotificationOpen)}
                style={{
                  background: '#FFFFFF',
                  border: '1px solid #D0E2F2',
                  borderRadius: '8px',
                  width: '38px',
                  height: '38px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  color: '#335372',
                  position: 'relative',
                  boxShadow: '0 1px 2px rgba(8, 39, 76, 0.04)',
                }}
              >
                <Bell size={18} />
                {adminNotifications.filter((n) => n.unread).length > 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      top: '-4px',
                      right: '-4px',
                      minWidth: '18px',
                      height: '18px',
                      borderRadius: '9px',
                      backgroundColor: '#EF4444',
                      color: '#FFFFFF',
                      fontSize: '0.65rem',
                      fontWeight: 800,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      border: '2px solid #FFFFFF',
                      padding: '0 4px',
                      animation: 'pulse 2s infinite',
                    }}
                  >
                    {adminNotifications.filter((n) => n.unread).length}
                  </span>
                )}
              </button>

              {/* Notification Dropdown Drawer */}
              {isNotificationOpen && (
                <div
                  style={{
                    position: 'absolute',
                    top: '46px',
                    right: 0,
                    width: '360px',
                    backgroundColor: '#FFFFFF',
                    borderRadius: '12px',
                    boxShadow: '0 20px 35px -5px rgba(0, 0, 0, 0.2), 0 0 0 1px rgba(0,0,0,0.06)',
                    zIndex: 9999,
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                    maxHeight: '480px',
                  }}
                >
                  <div
                    style={{
                      padding: '12px 14px',
                      backgroundColor: '#071E3D',
                      color: '#FFFFFF',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '0.85rem' }}>Incoming Order Alerts</div>
                      <div style={{ fontSize: '0.7rem', color: '#94A3B8' }}>
                        {adminNotifications.filter((n) => n.unread).length} Unread Notifications
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      {isNotificationSupported() && getNotificationPermission() !== 'granted' && (
                        <button
                          type="button"
                          onClick={async () => {
                            const result = await requestNotificationPermission();
                            if (result === 'granted') {
                              await registerPushToken('admin');
                              addToast('Device alerts enabled for new orders', 'success');
                            } else if (result === 'denied') {
                              addToast('Notifications are blocked for this site in your browser settings', 'warning');
                            }
                          }}
                          title="Show a device notification when a new order comes in, even in another tab"
                          style={{
                            background: getNotificationPermission() === 'denied' ? 'rgba(239,68,68,0.25)' : 'rgba(255,255,255,0.15)',
                            border: 'none',
                            borderRadius: '4px',
                            color: '#FFFFFF',
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            padding: '3px 8px',
                            cursor: 'pointer',
                          }}
                        >
                          {getNotificationPermission() === 'denied' ? '🚫 Alerts Blocked' : '🔔 Enable Alerts'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={playOrderNotificationSound}
                        title="Test Audio Chime"
                        style={{
                          background: 'rgba(255,255,255,0.15)',
                          border: 'none',
                          borderRadius: '4px',
                          color: '#FFFFFF',
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          padding: '3px 8px',
                          cursor: 'pointer',
                        }}
                      >
                        🔊 Chime
                      </button>
                      <button
                        type="button"
                        onClick={markAllAdminNotificationsRead}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#FDBA74',
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Read All
                      </button>
                    </div>
                  </div>

                  <div style={{ overflowY: 'auto', maxHeight: '350px', display: 'flex', flexDirection: 'column' }}>
                    {adminNotifications.length > 0 ? (
                      adminNotifications.map((notif) => {
                        const isOnline = notif.paymentMethod?.toLowerCase().includes('upi') || notif.paymentMethod?.toLowerCase().includes('online') || notif.paymentMethod?.toLowerCase().includes('card');

                        return (
                          <div
                            key={notif.id}
                            onClick={() => {
                              markAdminNotificationRead(notif.id);
                              handleTabChange('orders');
                              setIsNotificationOpen(false);
                            }}
                            style={{
                              padding: '10px 14px',
                              borderBottom: '1px solid #F1F5F9',
                              backgroundColor: notif.unread ? '#FFF7ED' : '#FFFFFF',
                              cursor: 'pointer',
                              display: 'flex',
                              gap: '10px',
                              alignItems: 'flex-start',
                              transition: 'background 0.15s',
                            }}
                          >
                            <div
                              style={{
                                width: '32px',
                                height: '32px',
                                borderRadius: '50%',
                                backgroundColor: isOnline ? '#D1FAE5' : '#FED7AA',
                                color: isOnline ? '#059669' : '#C2410C',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                                marginTop: '2px',
                              }}
                            >
                              <Truck size={16} />
                            </div>
                            <div style={{ flex: 1 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                                <span style={{ fontWeight: 800, fontSize: '0.825rem', color: '#071E3D' }}>
                                  {notif.title}
                                </span>
                                <span style={{ fontSize: '0.68rem', color: '#94A3B8' }}>{notif.time}</span>
                              </div>
                              <div style={{ fontSize: '0.75rem', color: '#475467', marginTop: '2px' }}>
                                {notif.message}
                              </div>
                              <div style={{ display: 'flex', gap: '6px', marginTop: '4px' }}>
                                <span style={{ fontSize: '0.68rem', fontWeight: 700, padding: '1px 6px', borderRadius: '4px', backgroundColor: isOnline ? '#DCFCE7' : '#FEF3C7', color: isOnline ? '#15803D' : '#D97706' }}>
                                  {isOnline ? '💳 Online Paid' : '💵 Cash on Site'}
                                </span>
                                {notif.amount && (
                                  <span style={{ fontSize: '0.68rem', fontWeight: 800, color: '#071E3D' }}>
                                    ₹{notif.amount.toLocaleString('en-IN')}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div style={{ padding: '2rem', textAlign: 'center', color: '#94A3B8', fontSize: '0.8rem' }}>
                        No notifications yet.
                      </div>
                    )}
                  </div>

                  {adminNotifications.length > 0 && (
                    <div style={{ padding: '8px 14px', backgroundColor: '#F8FAFC', borderTop: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <button
                        type="button"
                        onClick={clearAdminNotifications}
                        style={{ background: 'none', border: 'none', color: '#EF4444', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer' }}
                      >
                        Clear All
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          handleTabChange('orders');
                          setIsNotificationOpen(false);
                        }}
                        style={{ background: 'none', border: 'none', color: '#0066FF', fontSize: '0.72rem', fontWeight: 800, cursor: 'pointer' }}
                      >
                        View All Orders →
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Fullscreen Expand Icon */}
            <button
              onClick={() => {
                if (!document.fullscreenElement) {
                  document.documentElement.requestFullscreen().catch(() => {});
                } else {
                  document.exitFullscreen().catch(() => {});
                }
              }}
              style={{
                background: '#FFFFFF',
                border: '1px solid #D0E2F2',
                borderRadius: '8px',
                width: '38px',
                height: '38px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                color: '#335372',
                boxShadow: '0 1px 2px rgba(8, 39, 76, 0.04)',
              }}
              title="Toggle Fullscreen"
            >
              <Maximize2 size={16} />
            </button>

            {/* User Profile Chip */}
            <div style={{ position: 'relative' }}>
              <div
                onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '4px 8px 4px 4px',
                  borderRadius: '24px',
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #D0E2F2',
                  cursor: 'pointer',
                  boxShadow: '0 1px 2px rgba(8, 39, 76, 0.04)',
                }}
              >
                <div style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '50%',
                  backgroundColor: '#0066FF',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 800,
                  fontSize: '0.9rem',
                }}>
                  {adminUser?.name ? adminUser.name.charAt(0).toUpperCase() : 'A'}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left', lineHeight: 1.2 }}>
                  <span style={{ fontSize: '0.82rem', fontWeight: 700, color: theme.textDark }}>{adminUser?.name || 'Root Administrator'}</span>
                  <span style={{ fontSize: '0.68rem', color: theme.textMuted }}>{adminUser?.email || 'admin@gmail.com'}</span>
                </div>
                <ChevronDown size={14} color="#7E9BB5" />
              </div>

              {/* Profile Dropdown */}
              {isProfileMenuOpen && (
                <div style={{
                  position: 'absolute',
                  right: 0,
                  top: '110%',
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #D0E2F2',
                  borderRadius: '10px',
                  boxShadow: '0 10px 25px rgba(8, 39, 76, 0.12)',
                  width: '200px',
                  padding: '0.5rem',
                  zIndex: 100,
                }}>
                  <button
                    onClick={() => { navigateTo('home'); setIsProfileMenuOpen(false); }}
                    style={{ width: '100%', padding: '0.5rem 0.75rem', background: 'transparent', border: 'none', textAlign: 'left', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: '#08274C', cursor: 'pointer', borderRadius: '6px' }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#EDF5FC'}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                  >
                    <Store size={15} /> View Storefront
                  </button>
                  <button
                    onClick={() => { handleTabChange('settings'); setIsProfileMenuOpen(false); }}
                    style={{ width: '100%', padding: '0.5rem 0.75rem', background: 'transparent', border: 'none', textAlign: 'left', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: '#08274C', cursor: 'pointer', borderRadius: '6px' }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#EDF5FC'}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                  >
                    <Settings size={15} /> Platform Settings
                  </button>
                  <button
                    onClick={() => { resetToDefaultData(); setIsProfileMenuOpen(false); }}
                    style={{ width: '100%', padding: '0.5rem 0.75rem', background: 'transparent', border: 'none', textAlign: 'left', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: '#F15A24', cursor: 'pointer', borderRadius: '6px' }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#FFF1EB'}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                  >
                    <RotateCcw size={15} /> Reload Data from Server
                  </button>
                  <div style={{ height: '1px', backgroundColor: '#E2E8F0', margin: '4px 0' }} />
                  <button
                    onClick={() => { adminLogout(); setIsProfileMenuOpen(false); }}
                    style={{ width: '100%', padding: '0.5rem 0.75rem', background: 'transparent', border: 'none', textAlign: 'left', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: '#EF4444', cursor: 'pointer', borderRadius: '6px' }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#FEF2F2'}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                  >
                    <LogOut size={15} /> Logout Admin
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* MAIN BODY: Workspace + Side Inspector Layout */}
        <div style={{ display: 'flex', flex: 1, minHeight: 'calc(100vh - 68px)' }}>
          {/* CENTER VIEW CONTENT */}
          <main className="admin-main-content" style={{ flex: 1, padding: '1.5rem 1.75rem', minWidth: 0, overflowY: 'auto' }}>
            {/* Render Tab Sub-View based on adminActiveTab */}
            {adminActiveTab === 'categories' && renderCategoriesView()}
            {adminActiveTab === 'parent-categories' && renderParentCategoriesView()}
            {adminActiveTab === 'sub-categories' && renderSubCategoriesView()}
            {adminActiveTab === 'dashboard' && renderDashboardView()}
            {adminActiveTab === 'products' && renderProductsView()}
            {adminActiveTab === 'brands' && renderBrandsView()}
            {adminActiveTab === 'attributes' && renderProductsView()}
            {adminActiveTab === 'orders' && renderOrdersView()}
            {adminActiveTab === 'live-tracking' && renderLiveTrackingView()}
            {adminActiveTab === 'customers' && renderUsersView('Customers')}
            {adminActiveTab === 'referrals' && renderReferralManagementView()}
            {adminActiveTab === 'milestones' && renderMilestonesView()}
            {adminActiveTab === 'partner-codes' && renderPartnerCodesView()}
            {adminActiveTab === 'coupons' && renderCouponsView()}
            {adminActiveTab === 'banners' && renderBannersView()}
            {adminActiveTab === 'bookings' && renderBookingsView()}
            {adminActiveTab === 'services' && renderServicesView()}
            {adminActiveTab === 'quotations' && renderQuotationsView()}
            {adminActiveTab === 'faqs' && renderFaqsView()}
            {adminActiveTab === 'send-notification' && renderSendNotificationView()}
            {adminActiveTab === 'settings' && renderSettingsView()}
            {adminActiveTab === 'admin-users' && renderAdminUsersView()}
            {adminActiveTab === 'system-logs' && renderSystemLogsView()}
          </main>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 3. MODAL DIALOGS (Category, Parent Category, Sub Category) */}
      {/* ========================================================= */}
      {/* Modal 1: Add Category Modal */}
      {/* Modal 1: Add Category Modal */}
      {activeModal === 'add-category' && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.5)',
          backdropFilter: 'blur(3px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
        }}>
          <div style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            width: '90%',
            maxWidth: '540px',
            boxShadow: '0 20px 40px rgba(0,0,0,0.15)',
            maxHeight: '90vh',
            overflowY: 'auto',
          }}>
            <div style={{
              padding: '1.25rem 1.5rem',
              borderBottom: '1px solid #E2E8F0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: theme.textDark }}>
                + Add New Category
              </h3>
              <button
                onClick={() => setActiveModal(null)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#94A3B8' }}
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const name = modalFormData.name;
                if (!name) return;
                const sectionVal = modalFormData.section?.trim() || 'Civil & Interiors';
                const newCat = {
                  id: `cat_${Date.now()}`,
                  name,
                  slug: modalFormData.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                  section: sectionVal,
                  description: modalFormData.description || '',
                  image: modalFormData.image || 'https://images.unsplash.com/photo-1590069261209-f8e9b8642343?auto=format&fit=crop&q=80&w=300',
                  subcategories: modalFormData.subcategoriesText ? modalFormData.subcategoriesText.split(',').map(s => s.trim()).filter(Boolean) : [],
                  isActive: true,
                  createdOn: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
                  lastUpdated: 'Just now',
                };
                addCategory(newCat);
                setActiveModal(null);
                setModalFormData({});
                addToast(`Category "${name}" created under "${sectionVal}"!`, 'success');
              }}
              style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}
            >
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: theme.textDark, marginBottom: '0.35rem' }}>
                  Category Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ready Mix Concrete, Structural Steel"
                  value={modalFormData.name || ''}
                  onChange={(e) => setModalFormData({
                    ...modalFormData,
                    name: e.target.value,
                    slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                  })}
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.8rem',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    fontSize: '0.85rem',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: theme.textDark, marginBottom: '0.35rem' }}>
                  Slug
                </label>
                <input
                  type="text"
                  value={modalFormData.slug || ''}
                  onChange={(e) => setModalFormData({ ...modalFormData, slug: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.8rem',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    fontSize: '0.85rem',
                  }}
                />
              </div>

              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: theme.textDark }}>
                    Parent Category / Section
                  </label>
                  <div style={{ display: 'flex', gap: '4px', backgroundColor: '#F1F5F9', padding: '2px', borderRadius: '6px' }}>
                    <button
                      type="button"
                      onClick={() => setModalFormData({ ...modalFormData, isCustomSection: false })}
                      style={{
                        padding: '2px 8px',
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        border: 'none',
                        borderRadius: '4px',
                        backgroundColor: !modalFormData.isCustomSection ? '#FFFFFF' : 'transparent',
                        color: !modalFormData.isCustomSection ? theme.primaryBlue : '#64748B',
                        boxShadow: !modalFormData.isCustomSection ? '0 1px 2px rgba(0,0,0,0.1)' : 'none',
                        cursor: 'pointer',
                      }}
                    >
                      Select Existing
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalFormData({ ...modalFormData, isCustomSection: true, section: '' })}
                      style={{
                        padding: '2px 8px',
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        border: 'none',
                        borderRadius: '4px',
                        backgroundColor: modalFormData.isCustomSection ? theme.primaryBlue : 'transparent',
                        color: modalFormData.isCustomSection ? '#FFFFFF' : '#64748B',
                        boxShadow: modalFormData.isCustomSection ? '0 1px 2px rgba(0,0,0,0.1)' : 'none',
                        cursor: 'pointer',
                      }}
                    >
                      + Type New Parent
                    </button>
                  </div>
                </div>

                {!modalFormData.isCustomSection ? (
                  <select
                    value={modalFormData.section || (categorySections[0]?.title || categorySections[0]?.name || 'Civil & Interiors')}
                    onChange={(e) => setModalFormData({ ...modalFormData, section: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '0.6rem 0.8rem',
                      borderRadius: '8px',
                      border: '1px solid #CBD5E1',
                      fontSize: '0.85rem',
                      backgroundColor: '#FFFFFF',
                    }}
                  >
                    {categorySections.map((sec) => (
                      <option key={sec.id} value={sec.title || sec.name}>
                        {sec.title || sec.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    required
                    disabled={Boolean(editingCoupon)}
                    placeholder="Type new parent category name (e.g. Roofing & Insulation, Sanitaryware)"
                    value={modalFormData.section || ''}
                    onChange={(e) => setModalFormData({ ...modalFormData, section: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '0.6rem 0.8rem',
                      borderRadius: '8px',
                      border: '1.5px solid #3B82F6',
                      backgroundColor: '#F0F7FF',
                      fontSize: '0.85rem',
                      color: '#0F172A',
                      fontWeight: 600,
                    }}
                  />
                )}
                <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '4px' }}>
                  {modalFormData.isCustomSection
                    ? '✨ Writing a new parent category will automatically register it as a new parent category section.'
                    : 'Select an existing parent category or switch to "+ Type New Parent" to enter a new one.'}
                </div>
              </div>

              {/* Product / Category Image Upload */}
              <ImageUploadField
                label="Category & Product Photo *"
                value={modalFormData.image || ''}
                onChange={(img) => setModalFormData({ ...modalFormData, image: img })}
              />

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: theme.textDark, marginBottom: '0.35rem' }}>
                  Subcategories (comma separated)
                </label>
                <input
                  type="text"
                  placeholder="e.g. OPC 53, PPC, White Cement, Fast Setting"
                  value={modalFormData.subcategoriesText || ''}
                  onChange={(e) => setModalFormData({ ...modalFormData, subcategoriesText: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.8rem',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    fontSize: '0.85rem',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: theme.textDark, marginBottom: '0.35rem' }}>
                  Description
                </label>
                <textarea
                  rows={2}
                  placeholder="Brief description of materials in this category..."
                  value={modalFormData.description || ''}
                  onChange={(e) => setModalFormData({ ...modalFormData, description: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.8rem',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    fontSize: '0.85rem',
                    resize: 'none',
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  style={{
                    padding: '0.6rem 1rem',
                    backgroundColor: '#F1F5F9',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#475569',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '0.6rem 1.25rem',
                    backgroundColor: theme.primaryBlue,
                    border: 'none',
                    borderRadius: '8px',
                    color: '#FFFFFF',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    boxShadow: '0 2px 8px rgba(0, 102, 255, 0.3)',
                  }}
                >
                  Create Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Add Parent Category Modal */}
      {activeModal === 'add-parent-category' && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.45)',
          backdropFilter: 'blur(3px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '1rem',
        }}>
          <div style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '460px',
            boxShadow: '0 20px 40px rgba(0, 0, 0, 0.15)',
            maxHeight: '90vh',
            overflowY: 'auto',
          }}>
            {/* Header */}
            <div style={{
              padding: '1.25rem 1.5rem',
              borderBottom: '1px solid #F3F4F6',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#111827', margin: 0 }}>
                Add Category
              </h3>
              <button
                type="button"
                onClick={() => {
                  setActiveModal(null);
                  setModalFormData({});
                }}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', padding: '4px', display: 'flex', alignItems: 'center' }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const title = (modalFormData.title || modalFormData.name || '').trim();
                if (!title) return;
                const safeImage = safeCategoryImage(modalFormData.image);
                const newParent = {
                  id: `cat_${Date.now()}`,
                  name: title,
                  slug: modalFormData.slug || title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                  description: modalFormData.description || `Primary category for ${title}`,
                  image: safeImage || DEFAULT_CATEGORY_IMAGE,
                  order: modalFormData.order !== undefined && modalFormData.order !== '' ? Number(modalFormData.order) : 0,
                  isActive: modalFormData.isActive !== undefined ? modalFormData.isActive : true,
                  subcategories: [],
                  createdOn: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
                  lastUpdated: 'Just now',
                };
                addCategory(newParent);
                if (safeImage === null) {
                  addToast('Category created, but the image upload hadn\'t finished yet so a default image was used - edit the category to re-upload it.', 'warning', 8000);
                } else {
                  addToast(`Category "${title}" created successfully`, 'success');
                }
                setActiveModal(null);
                setModalFormData({});
              }}
              style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.15rem' }}
            >
              {/* Circular Upload Area (Centered) */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', margin: '0.25rem 0 0.5rem 0' }}>
                <label
                  style={{
                    width: '88px',
                    height: '88px',
                    borderRadius: '50%',
                    border: '2px dashed #CBD5E1',
                    backgroundColor: '#FAFAFA',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    position: 'relative',
                    overflow: 'hidden',
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.borderColor = '#818CF8')}
                  onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#CBD5E1')}
                >
                  <input
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const previousImage = modalFormData.image;
                      // Local preview only - a failed upload must never leave the raw photo
                      // as the saved value (it can be several MB and bloats every page that
                      // lists categories; a real incident: 12.6MB taking 148s to load).
                      const reader = new FileReader();
                      reader.onload = (uploadEv) => {
                        setModalFormData((prev) => ({ ...prev, image: uploadEv.target.result }));
                      };
                      reader.readAsDataURL(file);

                      try {
                        const res = await uploadCloudFile(file, `mistri/categories/${file.name}`);
                        if (res && res.downloadURL) {
                          setModalFormData((prev) => ({ ...prev, image: res.downloadURL }));
                        } else {
                          throw new Error('Upload did not return a URL');
                        }
                      } catch (err) {
                        console.warn('Cloud upload failed:', err);
                        setModalFormData((prev) => ({ ...prev, image: previousImage }));
                        addToast('Image upload failed - please check your connection and try again.', 'error');
                      }
                    }}
                    style={{ display: 'none' }}
                  />

                  {modalFormData.image ? (
                    <img
                      src={modalFormData.image}
                      alt="Category icon preview"
                      style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }}
                    />
                  ) : (
                    <>
                      <ImageIcon size={26} color="#94A3B8" />
                      <span style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 500, marginTop: '3px' }}>
                        Upload
                      </span>
                    </>
                  )}
                </label>
              </div>

              {/* Name Field */}
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#111827', marginBottom: '6px' }}>
                  Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Laptops"
                  value={modalFormData.title || modalFormData.name || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    const autoSlug = val.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
                    setModalFormData({
                      ...modalFormData,
                      title: val,
                      name: val,
                      slug: autoSlug,
                    });
                  }}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    border: '1px solid #E5E7EB',
                    fontSize: '0.875rem',
                    color: '#111827',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              {/* Slug Field */}
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#111827', marginBottom: '6px' }}>
                  Slug
                </label>
                <input
                  type="text"
                  placeholder="e.g., laptops"
                  value={modalFormData.slug || ''}
                  onChange={(e) => setModalFormData({ ...modalFormData, slug: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    border: '1px solid #E5E7EB',
                    fontSize: '0.875rem',
                    color: '#111827',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              {/* Status and Priority Order (2-Column Grid) */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#111827', marginBottom: '6px' }}>
                    Status
                  </label>
                  <select
                    value={modalFormData.isActive !== false ? 'active' : 'inactive'}
                    onChange={(e) => setModalFormData({ ...modalFormData, isActive: e.target.value === 'active' })}
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: '8px',
                      border: '1px solid #E5E7EB',
                      fontSize: '0.875rem',
                      color: '#111827',
                      backgroundColor: '#FFFFFF',
                      outline: 'none',
                      cursor: 'pointer',
                      boxSizing: 'border-box',
                    }}
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#4F46E5', marginBottom: '6px' }}>
                    Priority Order
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={modalFormData.order !== undefined ? modalFormData.order : 0}
                    onChange={(e) => setModalFormData({ ...modalFormData, order: Number(e.target.value) })}
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: '8px',
                      border: '1.5px solid #C7D2FE',
                      fontSize: '0.875rem',
                      fontWeight: 700,
                      color: '#4F46E5',
                      outline: 'none',
                      backgroundColor: '#FFFFFF',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '16px', marginTop: '1rem' }}>
                <button
                  type="button"
                  onClick={() => {
                    setActiveModal(null);
                    setModalFormData({});
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#4B5563',
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    padding: '8px 12px',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    backgroundColor: '#4F46E5',
                    color: '#FFFFFF',
                    padding: '10px 22px',
                    borderRadius: '8px',
                    border: 'none',
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    boxShadow: '0 2px 6px rgba(79, 70, 229, 0.3)',
                    transition: 'background-color 0.15s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#4338CA')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#4F46E5')}
                >
                  Create Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2b: Edit Parent Category Modal */}
      {activeModal === 'edit-parent-category' && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.45)',
          backdropFilter: 'blur(3px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '1rem',
        }}>
          <div style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '460px',
            boxShadow: '0 20px 40px rgba(0, 0, 0, 0.15)',
            maxHeight: '90vh',
            overflowY: 'auto',
          }}>
            {/* Header */}
            <div style={{
              padding: '1.25rem 1.5rem',
              borderBottom: '1px solid #F3F4F6',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#111827', margin: 0 }}>
                Edit Category
              </h3>
              <button
                type="button"
                onClick={() => {
                  setActiveModal(null);
                  setModalFormData({});
                }}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', padding: '4px', display: 'flex', alignItems: 'center' }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const title = (modalFormData.name || modalFormData.title || '').trim();
                if (!title) return;
                const catId = modalFormData.id || modalFormData.slug;
                const existingCat = categories.find((c) => (c.id || c.slug) === catId);
                const safeImage = safeCategoryImage(modalFormData.image);
                updateCategory(catId, {
                  name: title,
                  slug: modalFormData.slug || title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                  description: modalFormData.description || '',
                  image: safeImage || existingCat?.image || DEFAULT_CATEGORY_IMAGE,
                  order: modalFormData.order !== undefined && modalFormData.order !== '' ? Number(modalFormData.order) : 0,
                  isActive: modalFormData.isActive !== undefined ? modalFormData.isActive : true,
                  lastUpdated: 'Just now',
                });
                if (safeImage === null) {
                  addToast('Category updated, but the new image upload hadn\'t finished yet so the previous image was kept - try uploading it again.', 'warning', 8000);
                } else {
                  addToast(`Category "${title}" updated successfully`, 'success');
                }
                setActiveModal(null);
                setModalFormData({});
              }}
              style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.15rem' }}
            >
              {/* Circular Upload Area (Centered) */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', margin: '0.25rem 0 0.5rem 0' }}>
                <label
                  style={{
                    width: '88px',
                    height: '88px',
                    borderRadius: '50%',
                    border: '2px dashed #CBD5E1',
                    backgroundColor: '#FAFAFA',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    position: 'relative',
                    overflow: 'hidden',
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.borderColor = '#818CF8')}
                  onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#CBD5E1')}
                >
                  <input
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const previousImage = modalFormData.image;
                      // Local preview only - a failed upload must never leave the raw photo
                      // as the saved value (it can be several MB and bloats every page that
                      // lists categories; a real incident: 12.6MB taking 148s to load).
                      const reader = new FileReader();
                      reader.onload = (uploadEv) => {
                        setModalFormData((prev) => ({ ...prev, image: uploadEv.target.result }));
                      };
                      reader.readAsDataURL(file);

                      try {
                        const res = await uploadCloudFile(file, `mistri/categories/${file.name}`);
                        if (res && res.downloadURL) {
                          setModalFormData((prev) => ({ ...prev, image: res.downloadURL }));
                        } else {
                          throw new Error('Upload did not return a URL');
                        }
                      } catch (err) {
                        console.warn('Cloud upload failed:', err);
                        setModalFormData((prev) => ({ ...prev, image: previousImage }));
                        addToast('Image upload failed - please check your connection and try again.', 'error');
                      }
                    }}
                    style={{ display: 'none' }}
                  />

                  {modalFormData.image ? (
                    <img
                      src={modalFormData.image}
                      alt="Category icon preview"
                      style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }}
                    />
                  ) : (
                    <>
                      <ImageIcon size={26} color="#94A3B8" />
                      <span style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 500, marginTop: '3px' }}>
                        Upload
                      </span>
                    </>
                  )}
                </label>
              </div>

              {/* Name Field */}
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#111827', marginBottom: '6px' }}>
                  Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Laptops"
                  value={modalFormData.name || modalFormData.title || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setModalFormData({
                      ...modalFormData,
                      name: val,
                      title: val,
                    });
                  }}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    border: '1px solid #E5E7EB',
                    fontSize: '0.875rem',
                    color: '#111827',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              {/* Slug Field */}
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#111827', marginBottom: '6px' }}>
                  Slug
                </label>
                <input
                  type="text"
                  placeholder="e.g., laptops"
                  value={modalFormData.slug || ''}
                  onChange={(e) => setModalFormData({ ...modalFormData, slug: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    border: '1px solid #E5E7EB',
                    fontSize: '0.875rem',
                    color: '#111827',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              {/* Status and Priority Order (2-Column Grid) */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#111827', marginBottom: '6px' }}>
                    Status
                  </label>
                  <select
                    value={modalFormData.isActive !== false ? 'active' : 'inactive'}
                    onChange={(e) => setModalFormData({ ...modalFormData, isActive: e.target.value === 'active' })}
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: '8px',
                      border: '1px solid #E5E7EB',
                      fontSize: '0.875rem',
                      color: '#111827',
                      backgroundColor: '#FFFFFF',
                      outline: 'none',
                      cursor: 'pointer',
                      boxSizing: 'border-box',
                    }}
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#4F46E5', marginBottom: '6px' }}>
                    Priority Order
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={modalFormData.order !== undefined ? modalFormData.order : 0}
                    onChange={(e) => setModalFormData({ ...modalFormData, order: Number(e.target.value) })}
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: '8px',
                      border: '1.5px solid #C7D2FE',
                      fontSize: '0.875rem',
                      fontWeight: 700,
                      color: '#4F46E5',
                      outline: 'none',
                      backgroundColor: '#FFFFFF',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '16px', marginTop: '1rem' }}>
                <button
                  type="button"
                  onClick={() => {
                    setActiveModal(null);
                    setModalFormData({});
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#4B5563',
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    padding: '8px 12px',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    backgroundColor: '#4F46E5',
                    color: '#FFFFFF',
                    padding: '10px 22px',
                    borderRadius: '8px',
                    border: 'none',
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    boxShadow: '0 2px 6px rgba(79, 70, 229, 0.3)',
                    transition: 'background-color 0.15s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#4338CA')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#4F46E5')}
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: Add Sub Category Modal (Matches Reference Image) */}
      {activeModal === 'add-sub-category' && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.45)',
          backdropFilter: 'blur(3px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '1rem',
        }}>
          <div style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '460px',
            boxShadow: '0 20px 40px rgba(0, 0, 0, 0.15)',
            maxHeight: '90vh',
            overflowY: 'auto',
          }}>
            {/* Header */}
            <div style={{
              padding: '1.25rem 1.5rem',
              borderBottom: '1px solid #F3F4F6',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#111827', margin: 0 }}>
                Add Subcategory
              </h3>
              <button
                type="button"
                onClick={() => {
                  setActiveModal(null);
                  setModalFormData({});
                }}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', padding: '4px', display: 'flex', alignItems: 'center' }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const subName = (modalFormData.subName || modalFormData.name || '').trim();
                const catId = modalFormData.categoryId || (categories[0] && (categories[0].id || categories[0].slug));
                if (!subName || !catId) {
                  addToast('Please select a parent category and enter a subcategory name', 'warning');
                  return;
                }

                addSubCategory(catId, subName, modalFormData.image || '');
                setActiveModal(null);
                setModalFormData({});
              }}
              style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.15rem' }}
            >
              {/* Circular Upload Area (Centered) */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', margin: '0.25rem 0 0.5rem 0' }}>
                <label
                  style={{
                    width: '88px',
                    height: '88px',
                    borderRadius: '50%',
                    border: '2px dashed #CBD5E1',
                    backgroundColor: '#FAFAFA',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    position: 'relative',
                    overflow: 'hidden',
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.borderColor = '#818CF8')}
                  onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#CBD5E1')}
                >
                  <input
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const previousImage = modalFormData.image;
                      // Local preview only - a failed upload must never leave the raw photo
                      // as the saved value (it can be several MB and bloats every page that
                      // lists categories; a real incident: 12.6MB taking 148s to load).
                      const reader = new FileReader();
                      reader.onload = (uploadEv) => {
                        setModalFormData((prev) => ({ ...prev, image: uploadEv.target.result }));
                      };
                      reader.readAsDataURL(file);

                      try {
                        const res = await uploadCloudFile(file, `mistri/subcategories/${file.name}`);
                        if (res && res.downloadURL) {
                          setModalFormData((prev) => ({ ...prev, image: res.downloadURL }));
                        } else {
                          throw new Error('Upload did not return a URL');
                        }
                      } catch (err) {
                        console.warn('Cloud upload failed:', err);
                        setModalFormData((prev) => ({ ...prev, image: previousImage }));
                        addToast('Image upload failed - please check your connection and try again.', 'error');
                      }
                    }}
                    style={{ display: 'none' }}
                  />

                  {modalFormData.image ? (
                    <img
                      src={modalFormData.image}
                      alt="Subcategory icon preview"
                      style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }}
                    />
                  ) : (
                    <>
                      <ImageIcon size={26} color="#94A3B8" />
                      <span style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 500, marginTop: '3px' }}>
                        Upload
                      </span>
                    </>
                  )}
                </label>
              </div>

              {/* Parent Category Field */}
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#111827', marginBottom: '6px' }}>
                  Parent category
                </label>
                <select
                  required
                  value={modalFormData.categoryId || (categories[0] && (categories[0].id || categories[0].slug)) || ''}
                  onChange={(e) => setModalFormData({ ...modalFormData, categoryId: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    border: '1px solid #E5E7EB',
                    fontSize: '0.875rem',
                    color: '#111827',
                    backgroundColor: '#FFFFFF',
                    outline: 'none',
                    cursor: 'pointer',
                    boxSizing: 'border-box',
                  }}
                >
                  <option value="">Select parent category</option>
                  {categories.map((c) => (
                    <option key={c.id || c.slug} value={c.id || c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Name Field */}
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#111827', marginBottom: '6px' }}>
                  Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Gaming Laptops"
                  value={modalFormData.subName || modalFormData.name || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    const autoSlug = val.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
                    setModalFormData({
                      ...modalFormData,
                      subName: val,
                      name: val,
                      slug: autoSlug,
                    });
                  }}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    border: '1px solid #E5E7EB',
                    fontSize: '0.875rem',
                    color: '#111827',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              {/* Slug Field */}
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#111827', marginBottom: '6px' }}>
                  Slug
                </label>
                <input
                  type="text"
                  placeholder="e.g., gaming-laptops"
                  value={modalFormData.slug || ''}
                  onChange={(e) => setModalFormData({ ...modalFormData, slug: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    border: '1px solid #E5E7EB',
                    fontSize: '0.875rem',
                    color: '#111827',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              {/* Status and Priority Order (2-Column Grid) */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#111827', marginBottom: '6px' }}>
                    Status
                  </label>
                  <select
                    value={modalFormData.isActive !== false ? 'active' : 'inactive'}
                    onChange={(e) => setModalFormData({ ...modalFormData, isActive: e.target.value === 'active' })}
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: '8px',
                      border: '1px solid #E5E7EB',
                      fontSize: '0.875rem',
                      color: '#111827',
                      backgroundColor: '#FFFFFF',
                      outline: 'none',
                      cursor: 'pointer',
                      boxSizing: 'border-box',
                    }}
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#4F46E5', marginBottom: '6px' }}>
                    Priority Order
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={modalFormData.order !== undefined ? modalFormData.order : 0}
                    onChange={(e) => setModalFormData({ ...modalFormData, order: Number(e.target.value) })}
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: '8px',
                      border: '1.5px solid #C7D2FE',
                      fontSize: '0.875rem',
                      fontWeight: 700,
                      color: '#4F46E5',
                      outline: 'none',
                      backgroundColor: '#FFFFFF',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '16px', marginTop: '1rem' }}>
                <button
                  type="button"
                  onClick={() => {
                    setActiveModal(null);
                    setModalFormData({});
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#4B5563',
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    padding: '8px 12px',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    backgroundColor: '#4F46E5',
                    color: '#FFFFFF',
                    padding: '10px 22px',
                    borderRadius: '8px',
                    border: 'none',
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    boxShadow: '0 2px 6px rgba(79, 70, 229, 0.3)',
                    transition: 'background-color 0.15s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#4338CA')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#4F46E5')}
                >
                  Create Subcategory
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3b: Edit Sub Category Modal */}
      {activeModal === 'edit-sub-category' && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.45)',
          backdropFilter: 'blur(3px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '1rem',
        }}>
          <div style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '460px',
            boxShadow: '0 20px 40px rgba(0, 0, 0, 0.15)',
            maxHeight: '90vh',
            overflowY: 'auto',
          }}>
            {/* Header */}
            <div style={{
              padding: '1.25rem 1.5rem',
              borderBottom: '1px solid #F3F4F6',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#111827', margin: 0 }}>
                Edit Subcategory
              </h3>
              <button
                type="button"
                onClick={() => {
                  setActiveModal(null);
                  setModalFormData({});
                }}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', padding: '4px', display: 'flex', alignItems: 'center' }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const newName = (modalFormData.subName || modalFormData.name || '').trim();
                const catId = modalFormData.categoryId;
                const oldName = modalFormData.oldName || newName;
                if (!newName || !catId) return;

                updateSubCategory(catId, oldName, newName, modalFormData.image || null);
                addToast(`Subcategory "${newName}" updated successfully`, 'success');
                setActiveModal(null);
                setModalFormData({});
              }}
              style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.15rem' }}
            >
              {/* Circular Upload Area (Centered) */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', margin: '0.25rem 0 0.5rem 0' }}>
                <label
                  style={{
                    width: '88px',
                    height: '88px',
                    borderRadius: '50%',
                    border: '2px dashed #CBD5E1',
                    backgroundColor: '#FAFAFA',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    position: 'relative',
                    overflow: 'hidden',
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.borderColor = '#818CF8')}
                  onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#CBD5E1')}
                >
                  <input
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const previousImage = modalFormData.image;
                      // Local preview only - a failed upload must never leave the raw photo
                      // as the saved value (it can be several MB and bloats every page that
                      // lists categories; a real incident: 12.6MB taking 148s to load).
                      const reader = new FileReader();
                      reader.onload = (uploadEv) => {
                        setModalFormData((prev) => ({ ...prev, image: uploadEv.target.result }));
                      };
                      reader.readAsDataURL(file);

                      try {
                        const res = await uploadCloudFile(file, `mistri/subcategories/${file.name}`);
                        if (res && res.downloadURL) {
                          setModalFormData((prev) => ({ ...prev, image: res.downloadURL }));
                        } else {
                          throw new Error('Upload did not return a URL');
                        }
                      } catch (err) {
                        console.warn('Cloud upload failed:', err);
                        setModalFormData((prev) => ({ ...prev, image: previousImage }));
                        addToast('Image upload failed - please check your connection and try again.', 'error');
                      }
                    }}
                    style={{ display: 'none' }}
                  />

                  {modalFormData.image ? (
                    <img
                      src={modalFormData.image}
                      alt="Subcategory icon preview"
                      style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }}
                    />
                  ) : (
                    <>
                      <ImageIcon size={26} color="#94A3B8" />
                      <span style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 500, marginTop: '3px' }}>
                        Upload
                      </span>
                    </>
                  )}
                </label>
              </div>

              {/* Parent Category Field */}
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#111827', marginBottom: '6px' }}>
                  Parent category
                </label>
                <select
                  required
                  value={modalFormData.categoryId || ''}
                  onChange={(e) => setModalFormData({ ...modalFormData, categoryId: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    border: '1px solid #E5E7EB',
                    fontSize: '0.875rem',
                    color: '#111827',
                    backgroundColor: '#FFFFFF',
                    outline: 'none',
                    cursor: 'pointer',
                    boxSizing: 'border-box',
                  }}
                >
                  <option value="">Select parent category</option>
                  {categories.map((c) => (
                    <option key={c.id || c.slug} value={c.id || c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Name Field */}
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#111827', marginBottom: '6px' }}>
                  Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Gaming Laptops"
                  value={modalFormData.subName || modalFormData.name || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setModalFormData({
                      ...modalFormData,
                      subName: val,
                      name: val,
                    });
                  }}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    border: '1px solid #E5E7EB',
                    fontSize: '0.875rem',
                    color: '#111827',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              {/* Slug Field */}
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#111827', marginBottom: '6px' }}>
                  Slug
                </label>
                <input
                  type="text"
                  placeholder="e.g., gaming-laptops"
                  value={modalFormData.slug || ''}
                  onChange={(e) => setModalFormData({ ...modalFormData, slug: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    border: '1px solid #E5E7EB',
                    fontSize: '0.875rem',
                    color: '#111827',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              {/* Status and Priority Order (2-Column Grid) */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#111827', marginBottom: '6px' }}>
                    Status
                  </label>
                  <select
                    value={modalFormData.isActive !== false ? 'active' : 'inactive'}
                    onChange={(e) => setModalFormData({ ...modalFormData, isActive: e.target.value === 'active' })}
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: '8px',
                      border: '1px solid #E5E7EB',
                      fontSize: '0.875rem',
                      color: '#111827',
                      backgroundColor: '#FFFFFF',
                      outline: 'none',
                      cursor: 'pointer',
                      boxSizing: 'border-box',
                    }}
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#4F46E5', marginBottom: '6px' }}>
                    Priority Order
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={modalFormData.order !== undefined ? modalFormData.order : 0}
                    onChange={(e) => setModalFormData({ ...modalFormData, order: Number(e.target.value) })}
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: '8px',
                      border: '1.5px solid #C7D2FE',
                      fontSize: '0.875rem',
                      fontWeight: 700,
                      color: '#4F46E5',
                      outline: 'none',
                      backgroundColor: '#FFFFFF',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '16px', marginTop: '1rem' }}>
                <button
                  type="button"
                  onClick={() => {
                    setActiveModal(null);
                    setModalFormData({});
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#4B5563',
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    padding: '8px 12px',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    backgroundColor: '#4F46E5',
                    color: '#FFFFFF',
                    padding: '10px 22px',
                    borderRadius: '8px',
                    border: 'none',
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    boxShadow: '0 2px 6px rgba(79, 70, 229, 0.3)',
                    transition: 'background-color 0.15s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#4338CA')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#4F46E5')}
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 4: Create / Edit Master Product Modal (Image 2 Reference) */}
      {(activeModal === 'create-product' || activeModal === 'edit-product') && (
        <div className="admin-product-modal-overlay" style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '1rem',
        }}>
          <div className="admin-product-modal-container" style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '860px',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
            maxHeight: '92vh',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}>
            {/* Modal Header */}
            <div style={{
              padding: '1rem 1.5rem',
              borderBottom: '1px solid #E2E8F0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#FFFFFF',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '10px',
                  backgroundColor: '#0F172A',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 2px 6px rgba(15,23,42,0.2)',
                }}>
                  <Package size={20} />
                </div>
                <div>
                  <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0F172A', margin: 0, lineHeight: 1.2 }}>
                    {activeModal === 'edit-product' ? 'Edit Master Product' : 'Create Product'}
                  </h2>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
                    <span style={{
                      fontSize: '0.65rem',
                      fontWeight: 800,
                      letterSpacing: '0.04em',
                      backgroundColor: '#F1F5F9',
                      color: '#475569',
                      padding: '1px 6px',
                      borderRadius: '4px',
                    }}>
                      SYSTEM
                    </span>
                    <span style={{ fontSize: '0.72rem', color: '#94A3B8' }}>›</span>
                    <span style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 700 }}>
                      MASTER CATALOG - {activeModal === 'edit-product' ? 'EDIT' : 'NEW'}
                    </span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setActiveModal(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#94A3B8',
                  padding: '4px',
                  borderRadius: '6px',
                }}
              >
                <X size={22} />
              </button>
            </div>

            {/* Quick Stats Top Strip */}
            <div className="admin-product-quick-strip" style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr 1fr 2fr',
              gap: '12px',
              padding: '0.65rem 1.5rem',
              backgroundColor: '#FAFCFE',
              borderBottom: '1px solid #E2E8F0',
              fontSize: '0.75rem',
            }}>
              <div>
                <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#64748B', letterSpacing: '0.04em', textTransform: 'uppercase' }}>VARIANTS</div>
                <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0F172A', marginTop: '2px' }}>
                  {(Number(productFormData.price) > 0 || (productFormData.unit && productFormData.unit.trim())) ? '1' : '0'}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#64748B', letterSpacing: '0.04em', textTransform: 'uppercase' }}>SELL PRICES</div>
                <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#10B981', marginTop: '2px' }}>
                  {productFormData.price !== '' && productFormData.price !== undefined && !isNaN(productFormData.price) && Number(productFormData.price) > 0
                    ? `₹${Number(productFormData.price).toLocaleString('en-IN')}`
                    : '—'}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#64748B', letterSpacing: '0.04em', textTransform: 'uppercase' }}>HUB STOCK (H)</div>
                <div style={{ fontSize: '0.95rem', fontWeight: 800, color: theme.primaryBlue, marginTop: '2px' }}>
                  {productFormData.stockCount !== '' && productFormData.stockCount !== undefined && !isNaN(productFormData.stockCount) && Number(productFormData.stockCount) >= 0
                    ? Number(productFormData.stockCount).toLocaleString('en-IN')
                    : '—'}
                </div>
              </div>
              <div style={{ borderLeft: '1px solid #E2E8F0', paddingLeft: '12px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase' }}>TIP</div>
                <div style={{ fontSize: '0.75rem', color: '#475569', fontWeight: 600 }}>Set price & stock on each variant row below.</div>
              </div>
            </div>

            {/* Modal Body with 2-Column Tabs Layout */}
            <div className="admin-product-modal-body" style={{ display: 'flex', flex: 1, minHeight: '380px', maxHeight: '520px', overflow: 'hidden' }}>
              {/* Left Tabs Navigation */}
              <div className="admin-product-modal-tabs" style={{
                width: '210px',
                backgroundColor: '#F8FAFC',
                borderRight: '1px solid #E2E8F0',
                padding: '1.25rem 0.85rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
                flexShrink: 0,
              }}>
                <div className="admin-product-modal-tablist" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {[
                    { id: 'general', label: 'General Info', icon: Tag },
                    { id: 'categories', label: 'Categories', icon: Layers },
                    { id: 'variants', label: 'Variants & pricing', icon: FileText },
                    { id: 'badges', label: 'Offers & Badges', icon: Gift },
                    { id: 'photos', label: 'Photos', icon: ImageIcon },
                  ].map((t) => {
                    const Icon = t.icon;
                    const isTabActive = productModalTab === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setProductModalTab(t.id)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          padding: '0.65rem 0.85rem',
                          borderRadius: '8px',
                          border: 'none',
                          backgroundColor: isTabActive ? '#FFFFFF' : 'transparent',
                          color: isTabActive ? '#EF4444' : '#475569',
                          fontWeight: isTabActive ? 800 : 600,
                          fontSize: '0.82rem',
                          cursor: 'pointer',
                          textAlign: 'left',
                          boxShadow: isTabActive ? '0 1px 3px rgba(0,0,0,0.06)' : 'none',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <Icon size={16} color={isTabActive ? '#EF4444' : '#64748B'} />
                        <span>{t.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="admin-product-modal-sidebar-extras" style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: '0.75rem', paddingTop: '1rem', borderTop: '1px solid #E2E8F0' }}>
                  {/* Status Dropdown */}
                  <div>
                    <label style={{ fontSize: '0.68rem', fontWeight: 800, color: '#64748B', letterSpacing: '0.04em', textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>
                      STATUS
                    </label>
                    <select
                      value={productFormData.status || 'PUBLISHED'}
                      onChange={(e) => setProductFormData({ ...productFormData, status: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.45rem 0.65rem',
                        borderRadius: '8px',
                        backgroundColor: productFormData.status === 'PUBLISHED' ? '#ECFDF5' : '#F1F5F9',
                        border: productFormData.status === 'PUBLISHED' ? '1px solid #A7F3D0' : '1px solid #CBD5E1',
                        color: productFormData.status === 'PUBLISHED' ? '#059669' : '#334155',
                        fontWeight: 800,
                        fontSize: '0.78rem',
                        cursor: 'pointer',
                        outline: 'none',
                      }}
                    >
                      <option value="PUBLISHED">PUBLISHED</option>
                      <option value="DRAFT">DRAFT</option>
                      <option value="OUT_OF_STOCK">OUT OF STOCK</option>
                    </select>
                  </div>

                  {/* Featured Checkbox */}
                  <label style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.5rem 0.75rem',
                    backgroundColor: '#FFFFFF',
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    cursor: 'pointer',
                  }}>
                    <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#475569', letterSpacing: '0.04em' }}>FEATURED</span>
                    <input
                      type="checkbox"
                      checked={!!productFormData.isFeatured}
                      onChange={(e) => setProductFormData({ ...productFormData, isFeatured: e.target.checked })}
                      style={{ cursor: 'pointer', width: '15px', height: '15px', accentColor: theme.primaryBlue }}
                    />
                  </label>
                </div>
              </div>

              {/* Right Content Form Area */}
              <div className="admin-product-modal-content" style={{ flex: 1, padding: '1.5rem', overflowY: 'auto' }}>
                {/* 1. General Info Tab */}
                {productModalTab === 'general' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 800, color: '#64748B', letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: '6px' }}>
                        PRODUCT TITLE *
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. UltraTech Super PPC Cement 50kg, Tata Tiscon TMT Rebars"
                        value={productFormData.name || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setProductFormData({
                            ...productFormData,
                            name: val,
                            slug: val.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
                          });
                        }}
                        style={{
                          width: '100%',
                          padding: '0.65rem 0.85rem',
                          borderRadius: '8px',
                          border: '1px solid #E2E8F0',
                          backgroundColor: '#F8FAFC',
                          fontSize: '0.88rem',
                          fontWeight: 600,
                          color: '#0F172A',
                          outline: 'none',
                        }}
                      />
                      <div style={{ fontSize: '0.72rem', color: '#94A3B8', marginTop: '4px' }}>
                        Slug is auto-generated from the product name on save.
                      </div>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 800, color: '#64748B', letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: '6px' }}>
                        DISPLAY ORDER
                      </label>
                      <input
                        type="number"
                        placeholder="e.g. 1 - leave blank for default order"
                        value={productFormData.order ?? ''}
                        onChange={(e) => setProductFormData({ ...productFormData, order: e.target.value === '' ? '' : Number(e.target.value) })}
                        style={{
                          width: '100%',
                          padding: '0.65rem 0.85rem',
                          borderRadius: '8px',
                          border: '1px solid #E2E8F0',
                          backgroundColor: '#F8FAFC',
                          fontSize: '0.88rem',
                          fontWeight: 600,
                          color: '#0F172A',
                          outline: 'none',
                        }}
                      />
                      <div style={{ fontSize: '0.72rem', color: '#94A3B8', marginTop: '4px' }}>
                        Lower numbers show first in listings. Product "1" appears before product "2".
                      </div>
                    </div>

                    {/* Instruction Alert Callout */}
                    <div style={{
                      backgroundColor: '#FEFCE8',
                      border: '1px solid #FEF08A',
                      borderRadius: '8px',
                      padding: '0.75rem 1rem',
                      color: '#854D0E',
                      fontSize: '0.78rem',
                      lineHeight: 1.45,
                    }}>
                      Complete <strong>Categories</strong>, then add <strong>Variants & pricing</strong> (sell price + hub stock per size/unit on master catalog).
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 800, color: '#64748B', letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: '6px' }}>
                        ABOUT THIS ITEM
                      </label>
                      <textarea
                        rows={4}
                        placeholder="Describe the item here..."
                        value={productFormData.description || ''}
                        onChange={(e) => setProductFormData({ ...productFormData, description: e.target.value })}
                        style={{
                          width: '100%',
                          padding: '0.65rem 0.85rem',
                          borderRadius: '8px',
                          border: '1px solid #E2E8F0',
                          backgroundColor: '#F8FAFC',
                          fontSize: '0.85rem',
                          color: '#0F172A',
                          outline: 'none',
                          resize: 'vertical',
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 800, color: '#64748B', letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: '6px' }}>
                        BRAND NAME
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. UltraTech, Tata Tiscon, Asian Paints, Kajaria, Astral"
                        value={productFormData.brand || ''}
                        onChange={(e) => setProductFormData({ ...productFormData, brand: e.target.value })}
                        style={{
                          width: '100%',
                          padding: '0.65rem 0.85rem',
                          borderRadius: '8px',
                          border: '1px solid #E2E8F0',
                          backgroundColor: '#F8FAFC',
                          fontSize: '0.85rem',
                          fontWeight: 600,
                          color: '#0F172A',
                          outline: 'none',
                        }}
                      />
                    </div>
                  </div>
                )}

                {/* 2. Categories Tab (Only Parent Category and Sub Category) */}
                {productModalTab === 'categories' && (() => {
                  const activeCatObj = categories.find(
                    (c) => c.name === productFormData.category || c.slug === productFormData.categorySlug
                  );
                  const availableSubs = activeCatObj && Array.isArray(activeCatObj.subcategories) ? activeCatObj.subcategories : [];

                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                      {/* 1. Parent Category */}
                      <div>
                        <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 800, color: '#64748B', letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: '6px' }}>
                          PARENT CATEGORY *
                        </label>
                        <select
                          value={productFormData.category || ''}
                          onChange={(e) => {
                            const catName = e.target.value;
                            const found = categories.find((c) => c.name === catName);
                            const subs = found && Array.isArray(found.subcategories) ? found.subcategories : [];
                            setProductFormData({
                              ...productFormData,
                              category: catName,
                              categorySlug: found ? found.slug : catName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                              section: found?.section || found?.sectionName || 'Civil & Interiors',
                              subcategory: subs.length > 0 ? subs[0] : '',
                            });
                          }}
                          style={{
                            width: '100%',
                            padding: '0.65rem 0.85rem',
                            borderRadius: '8px',
                            border: '1px solid #E2E8F0',
                            backgroundColor: '#F8FAFC',
                            fontSize: '0.85rem',
                            fontWeight: 600,
                            color: '#0F172A',
                            cursor: 'pointer',
                            outline: 'none',
                          }}
                        >
                          <option value="">-- Select Parent Category --</option>
                          {categories.map((c) => (
                            <option key={c.id || c.slug} value={c.name}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* 2. Sub Category with Dropdown & Scrollable Selector */}
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                          <label style={{ fontSize: '0.75rem', fontWeight: 800, color: '#64748B', letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                            SUB CATEGORY *
                          </label>
                          {availableSubs.length > 0 && (
                            <span style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>
                              {availableSubs.length} subcategories available
                            </span>
                          )}
                        </div>

                        {/* Select Dropdown */}
                        <select
                          value={productFormData.subcategory || ''}
                          disabled={!productFormData.category}
                          onChange={(e) => setProductFormData({ ...productFormData, subcategory: e.target.value })}
                          style={{
                            width: '100%',
                            padding: '0.65rem 0.85rem',
                            borderRadius: '8px',
                            border: '1px solid #E2E8F0',
                            backgroundColor: productFormData.category ? '#F8FAFC' : '#F1F5F9',
                            fontSize: '0.85rem',
                            fontWeight: 600,
                            color: productFormData.category ? '#0F172A' : '#94A3B8',
                            cursor: productFormData.category ? 'pointer' : 'not-allowed',
                            outline: 'none',
                            marginBottom: '8px',
                          }}
                        >
                          <option value="">{productFormData.category ? '-- Select Sub Category --' : '-- Please select a Parent Category first --'}</option>
                          {availableSubs.map((sub, sIdx) => (
                            <option key={sIdx} value={sub}>
                              {sub}
                            </option>
                          ))}
                        </select>

                        {/* Scrollable Subcategory Pill Chips */}
                        {productFormData.category && availableSubs.length > 0 && (
                          <div style={{
                            backgroundColor: '#F8FAFC',
                            border: '1px solid #E2E8F0',
                            borderRadius: '8px',
                            padding: '8px',
                            maxHeight: '130px',
                            overflowY: 'auto',
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: '6px',
                          }}>
                            {availableSubs.map((sub, sIdx) => {
                              const isSelected = productFormData.subcategory === sub;
                              return (
                                <button
                                  key={sIdx}
                                  type="button"
                                  onClick={() => setProductFormData({ ...productFormData, subcategory: sub })}
                                  style={{
                                    padding: '5px 10px',
                                    borderRadius: '6px',
                                    fontSize: '0.75rem',
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                    border: isSelected ? `1.5px solid ${theme.primaryBlue}` : '1px solid #CBD5E1',
                                    backgroundColor: isSelected ? '#EFF6FF' : '#FFFFFF',
                                    color: isSelected ? theme.primaryBlue : '#334155',
                                    transition: 'all 0.15s ease',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                  }}
                                >
                                  {isSelected && <span>✓</span>}
                                  {sub}
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {/* Custom / Exact specification input */}
                        <div style={{ marginTop: '8px' }}>
                          <input
                            type="text"
                            placeholder="Or type custom specification / grade (e.g. OPC 53 Grade, Fe 550D, 600x600mm)"
                            value={productFormData.subcategory || ''}
                            onChange={(e) => setProductFormData({ ...productFormData, subcategory: e.target.value })}
                            style={{
                              width: '100%',
                              padding: '0.55rem 0.75rem',
                              borderRadius: '6px',
                              border: '1px solid #E2E8F0',
                              backgroundColor: '#FFFFFF',
                              fontSize: '0.78rem',
                              color: '#334155',
                              outline: 'none',
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* 3. Variants & Pricing Tab */}
                {productModalTab === 'variants' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

                    {/* MULTI-ATTRIBUTE VARIANT GROUPS (Coil Size, Thickness, Colour, etc.) */}
                    <div style={{ backgroundColor: '#F8FAFC', border: '1.5px solid #E2E8F0', borderRadius: '12px', padding: '1.1rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.85rem' }}>
                        <div>
                          <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0F172A' }}>
                            Multi-Attribute Variant Groups
                          </div>
                          <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '2px' }}>
                            Define multiple attribute dimensions like Coil Size, Wire Thickness, Colour, Finish
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const newGroup = {
                              id: `group_${Date.now()}`,
                              name: '',
                              options: [{ label: '', price: '', mrp: '', isPopular: false }],
                            };
                            setProductFormData({
                              ...productFormData,
                              variantGroups: [...(productFormData.variantGroups || []), newGroup],
                            });
                          }}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '0.45rem 0.85rem',
                            backgroundColor: '#0F172A',
                            color: '#FFFFFF',
                            border: 'none',
                            borderRadius: '7px',
                            fontSize: '0.75rem',
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          <Plus size={13} /> Add Attribute Group
                        </button>
                      </div>

                      {(productFormData.variantGroups || []).length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '1rem', color: '#94A3B8', fontSize: '0.78rem' }}>
                          No multi-attribute groups yet. Click <strong>+ Add Attribute Group</strong> to add Coil Size, Thickness, Colour, etc.
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                          {(productFormData.variantGroups || []).map((group, gIdx) => {
                            const updateGroupName = (val) => {
                              const updated = [...productFormData.variantGroups];
                              updated[gIdx] = { ...updated[gIdx], name: val };
                              setProductFormData({ ...productFormData, variantGroups: updated });
                            };
                            const removeGroup = () => {
                              const updated = productFormData.variantGroups.filter((_, i) => i !== gIdx);
                              setProductFormData({ ...productFormData, variantGroups: updated });
                            };
                            const addOptionToGroup = () => {
                              const updated = [...productFormData.variantGroups];
                              const currentOptions = updated[gIdx].options || [];
                              updated[gIdx] = {
                                ...updated[gIdx],
                                options: [...currentOptions, { label: '', price: '', mrp: '', isPopular: false }],
                              };
                              setProductFormData({ ...productFormData, variantGroups: updated });
                            };
                            const updateGroupOption = (oIdx, field, val) => {
                              const updated = [...productFormData.variantGroups];
                              const currentOptions = [...(updated[gIdx].options || [])];
                              currentOptions[oIdx] = { ...currentOptions[oIdx], [field]: val };
                              updated[gIdx] = { ...updated[gIdx], options: currentOptions };
                              setProductFormData({ ...productFormData, variantGroups: updated });
                            };
                            const removeGroupOption = (oIdx) => {
                              const updated = [...productFormData.variantGroups];
                              const currentOptions = (updated[gIdx].options || []).filter((_, i) => i !== oIdx);
                              updated[gIdx] = { ...updated[gIdx], options: currentOptions };
                              setProductFormData({ ...productFormData, variantGroups: updated });
                            };

                            return (
                              <div
                                key={group.id || gIdx}
                                style={{
                                  backgroundColor: '#FFFFFF',
                                  border: '1px solid #CBD5E1',
                                  borderRadius: '10px',
                                  padding: '0.9rem',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: '0.75rem',
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                                  <input
                                    type="text"
                                    placeholder="Group Name (e.g. Coil Size, Wire Thickness, Colour)"
                                    value={group.name || ''}
                                    onChange={(e) => updateGroupName(e.target.value)}
                                    style={{
                                      flex: 1,
                                      padding: '0.5rem 0.75rem',
                                      borderRadius: '6px',
                                      border: '1.5px solid #CBD5E1',
                                      fontSize: '0.82rem',
                                      fontWeight: 800,
                                      color: '#0F172A',
                                    }}
                                  />
                                  <button
                                    type="button"
                                    onClick={removeGroup}
                                    style={{
                                      padding: '4px 8px',
                                      backgroundColor: '#FEF2F2',
                                      color: '#EF4444',
                                      border: '1px solid #FECACA',
                                      borderRadius: '6px',
                                      fontSize: '0.7rem',
                                      fontWeight: 700,
                                      cursor: 'pointer',
                                    }}
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                </div>

                                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                  <label style={{ fontSize: '0.7rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase' }}>
                                    Options in this group:
                                  </label>
                                  {(group.options || []).map((opt, oIdx) => (
                                    <div key={oIdx} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                      <input
                                        type="text"
                                        placeholder="e.g. 90 Meters, 1 Sqmm, Red"
                                        value={opt.label || ''}
                                        onChange={(e) => updateGroupOption(oIdx, 'label', e.target.value)}
                                        style={{
                                          flex: 2,
                                          padding: '0.45rem 0.65rem',
                                          borderRadius: '6px',
                                          border: '1px solid #E2E8F0',
                                          fontSize: '0.8rem',
                                          fontWeight: 600,
                                        }}
                                      />
                                      <input
                                        type="number"
                                        placeholder="Price (₹)"
                                        value={opt.price || ''}
                                        onChange={(e) => updateGroupOption(oIdx, 'price', e.target.value)}
                                        style={{
                                          width: '90px',
                                          padding: '0.45rem 0.65rem',
                                          borderRadius: '6px',
                                          border: '1px solid #E2E8F0',
                                          fontSize: '0.8rem',
                                          fontWeight: 700,
                                          color: '#10B981',
                                        }}
                                        title="Optional override price when this option is chosen"
                                      />
                                      <input
                                        type="number"
                                        placeholder="MRP (₹)"
                                        value={opt.mrp || ''}
                                        onChange={(e) => updateGroupOption(oIdx, 'mrp', e.target.value)}
                                        style={{
                                          width: '90px',
                                          padding: '0.45rem 0.65rem',
                                          borderRadius: '6px',
                                          border: '1px solid #E2E8F0',
                                          fontSize: '0.8rem',
                                          fontWeight: 600,
                                          color: '#64748B',
                                        }}
                                        title="Optional MRP override"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => removeGroupOption(oIdx)}
                                        style={{
                                          background: 'none',
                                          border: 'none',
                                          color: '#94A3B8',
                                          cursor: 'pointer',
                                          padding: '4px',
                                        }}
                                      >
                                        <X size={14} />
                                      </button>
                                    </div>
                                  ))}

                                  <button
                                    type="button"
                                    onClick={addOptionToGroup}
                                    style={{
                                      alignSelf: 'flex-start',
                                      marginTop: '4px',
                                      padding: '4px 10px',
                                      backgroundColor: '#F1F5F9',
                                      color: '#334155',
                                      border: '1px solid #E2E8F0',
                                      borderRadius: '6px',
                                      fontSize: '0.72rem',
                                      fontWeight: 700,
                                      cursor: 'pointer',
                                    }}
                                  >
                                    <Plus size={11} style={{ marginRight: '4px' }} /> Add Option
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* SINGLE / PACK VARIANTS (Standard Flat Variants) */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0F172A' }}>Single Pack / Unit Variants</div>
                        <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '2px' }}>
                          {(productFormData.variants || []).length === 0
                            ? 'No single variants defined'
                            : `${(productFormData.variants || []).length} flat variant(s) defined`}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const newVariant = { label: '', unit: productFormData.unit || '', price: productFormData.price || '', mrp: productFormData.mrp || '', stockCount: productFormData.stockCount || 500, minOrderQty: 1 };
                          setProductFormData({ ...productFormData, variants: [...(productFormData.variants || []), newVariant] });
                        }}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '0.45rem 0.85rem',
                          backgroundColor: '#0F172A',
                          color: '#FFFFFF',
                          border: 'none',
                          borderRadius: '8px',
                          fontSize: '0.75rem',
                          fontWeight: 800,
                          cursor: 'pointer',
                          letterSpacing: '0.03em',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        <Plus size={13} /> Add Single Variant
                      </button>
                    </div>

                    {/* Variant cards */}
                    {(productFormData.variants || []).map((variant, vIdx) => {
                      const margin = Math.max(0, (Number(variant.mrp) || 0) - (Number(variant.price) || 0));
                      const discPct = variant.mrp && Number(variant.mrp) > 0 ? Math.round((margin / Number(variant.mrp)) * 100) : 0;
                      const updateVariant = (field, val) => {
                        const updated = (productFormData.variants || []).map((v, i) => i === vIdx ? { ...v, [field]: val } : v);
                        setProductFormData({ ...productFormData, variants: updated });
                      };
                      const removeVariant = () => {
                        const updated = (productFormData.variants || []).filter((_, i) => i !== vIdx);
                        setProductFormData({ ...productFormData, variants: updated });
                      };
                      return (
                        <div
                          key={vIdx}
                          style={{
                            border: '1.5px solid #E2E8F0',
                            borderRadius: '12px',
                            padding: '1rem',
                            backgroundColor: '#FFFFFF',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '0.85rem',
                            boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
                            position: 'relative',
                          }}
                        >
                          {/* Card header */}
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#64748B', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Variant {vIdx + 1}</span>
                            <button
                              type="button"
                              onClick={removeVariant}
                              title="Remove variant"
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                padding: '3px 8px',
                                backgroundColor: '#FEF2F2',
                                color: '#EF4444',
                                border: '1px solid #FECACA',
                                borderRadius: '6px',
                                fontSize: '0.68rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                            >
                              <Trash2 size={11} /> Remove
                            </button>
                          </div>

                          {/* Variant label */}
                          <div>
                            <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 800, color: '#64748B', letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: '5px' }}>
                              VARIANT LABEL
                            </label>
                            <input
                              type="text"
                              placeholder="e.g. 50kg Bag, 1 Ton Bundle, Small Pack"
                              value={variant.label || ''}
                              onChange={(e) => updateVariant('label', e.target.value)}
                              style={{ width: '100%', padding: '0.6rem 0.8rem', borderRadius: '8px', border: '1px solid #E2E8F0', backgroundColor: '#F8FAFC', fontSize: '0.85rem', fontWeight: 600, color: '#0F172A', boxSizing: 'border-box' }}
                            />
                          </div>

                          {/* Unit */}
                          <div>
                            <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 800, color: '#64748B', letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: '5px' }}>
                              UNIT / PACKAGING
                            </label>
                            <input
                              type="text"
                              placeholder="e.g. 50kg Bag, Pcs, Sq.Ft, Litre"
                              value={variant.unit || ''}
                              onChange={(e) => updateVariant('unit', e.target.value)}
                              style={{ width: '100%', padding: '0.6rem 0.8rem', borderRadius: '8px', border: '1px solid #E2E8F0', backgroundColor: '#F8FAFC', fontSize: '0.85rem', fontWeight: 600, color: '#0F172A', boxSizing: 'border-box' }}
                            />
                          </div>

                          {/* Price & MRP */}
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                            <div>
                              <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 800, color: '#64748B', letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: '5px' }}>PRICE (₹) *</label>
                              <input
                                type="number"
                                placeholder="e.g. 375"
                                value={variant.price || ''}
                                onChange={(e) => updateVariant('price', e.target.value)}
                                style={{ width: '100%', padding: '0.6rem 0.8rem', borderRadius: '8px', border: '1px solid #E2E8F0', backgroundColor: '#F8FAFC', fontSize: '0.9rem', fontWeight: 800, color: '#10B981', boxSizing: 'border-box' }}
                              />
                            </div>
                            <div>
                              <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 800, color: '#64748B', letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: '5px' }}>MRP (₹)</label>
                              <input
                                type="number"
                                placeholder="e.g. 420"
                                value={variant.mrp || ''}
                                onChange={(e) => updateVariant('mrp', e.target.value)}
                                style={{ width: '100%', padding: '0.6rem 0.8rem', borderRadius: '8px', border: '1px solid #E2E8F0', backgroundColor: '#F8FAFC', fontSize: '0.9rem', fontWeight: 700, color: '#64748B', boxSizing: 'border-box' }}
                              />
                            </div>
                          </div>

                          {/* Stock & MOQ */}
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                            <div>
                              <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 800, color: '#64748B', letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: '5px' }}>STOCK (UNITS)</label>
                              <input
                                type="number"
                                placeholder="e.g. 500"
                                value={variant.stockCount !== undefined ? variant.stockCount : ''}
                                onChange={(e) => updateVariant('stockCount', e.target.value)}
                                style={{ width: '100%', padding: '0.6rem 0.8rem', borderRadius: '8px', border: '1px solid #E2E8F0', backgroundColor: '#F8FAFC', fontSize: '0.9rem', fontWeight: 700, color: '#3B82F6', boxSizing: 'border-box' }}
                              />
                            </div>
                            <div>
                              <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 800, color: '#64748B', letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: '5px' }}>MOQ</label>
                              <input
                                type="number"
                                min="1"
                                placeholder="e.g. 1"
                                value={variant.minOrderQty || 1}
                                onChange={(e) => updateVariant('minOrderQty', Number(e.target.value))}
                                style={{ width: '100%', padding: '0.6rem 0.8rem', borderRadius: '8px', border: '1px solid #E2E8F0', backgroundColor: '#F8FAFC', fontSize: '0.9rem', fontWeight: 700, boxSizing: 'border-box' }}
                              />
                            </div>
                          </div>

                          {/* Margin badge */}
                          {variant.price && Number(variant.price) > 0 && (
                            <div style={{ padding: '0.5rem 0.75rem', borderRadius: '8px', backgroundColor: '#ECFDF5', border: '1px solid #A7F3D0', color: '#059669', fontWeight: 700, fontSize: '0.8rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <span>₹{margin} margin</span>
                              <span style={{ fontSize: '0.75rem', color: '#047857' }}>{discPct}% off MRP</span>
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {/* Add another variant shortcut at bottom */}
                    {(productFormData.variants || []).length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          const newVariant = { label: '', unit: '', price: '', mrp: '', stockCount: 500, minOrderQty: 1 };
                          setProductFormData({ ...productFormData, variants: [...(productFormData.variants || []), newVariant] });
                        }}
                        style={{
                          width: '100%',
                          padding: '0.65rem',
                          border: '1.5px dashed #CBD5E1',
                          borderRadius: '10px',
                          backgroundColor: '#F8FAFC',
                          color: '#475569',
                          fontSize: '0.8rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px',
                          transition: 'background 0.15s',
                        }}
                      >
                        <Plus size={14} /> Add Another Variant
                      </button>
                    )}

                  </div>
                )}

                {/* 4. Offers & Badges Tab */}
                {productModalTab === 'badges' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                    
                    {/* Cashback is one platform-wide offer now, configured in Platform Settings,
                        so the badge always matches what checkout actually gives. */}
                    <div style={{ backgroundColor: '#FFFDF0', border: '1px solid #FEF3C7', borderLeft: '3.5px solid #F59E0B', borderRadius: '10px', padding: '0.9rem 1rem' }}>
                      <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0F172A', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Gift size={16} color="#D97706" /> Assured Cashback Banner
                      </div>
                      <div style={{ fontSize: '0.78rem', color: '#92400E' }}>
                        {cashbackOffer(siteSettings).enabled
                          ? `Showing "${cashbackOffer(siteSettings).title} - ${cashbackOffer(siteSettings).subtitle}" on every product. Change it in Settings > Assured Cashback Offer.`
                          : 'Cashback is switched off, so no badge is shown. Turn it on in Settings > Assured Cashback Offer.'}
                      </div>
                    </div>

                    {/* Trust Badges */}
                    <div style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '1rem' }}>
                      <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0F172A', marginBottom: '8px' }}>
                        Trust & Policy Badges (3-Column Grid)
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 800, color: '#64748B', marginBottom: '4px' }}>Badge 1 (Authenticity)</label>
                          <input
                            type="text"
                            placeholder="Title (100%)"
                            value={productFormData.trustBadge1Title || ''}
                            onChange={(e) => setProductFormData({ ...productFormData, trustBadge1Title: e.target.value })}
                            style={{ width: '100%', padding: '0.45rem 0.65rem', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '0.8rem', fontWeight: 700, marginBottom: '4px' }}
                          />
                          <input
                            type="text"
                            placeholder="Subtitle (Genuine)"
                            value={productFormData.trustBadge1Sub || ''}
                            onChange={(e) => setProductFormData({ ...productFormData, trustBadge1Sub: e.target.value })}
                            style={{ width: '100%', padding: '0.45rem 0.65rem', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '0.8rem' }}
                          />
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 800, color: '#64748B', marginBottom: '4px' }}>Badge 2 (Return Policy)</label>
                          <input
                            type="text"
                            placeholder="Title (Non / 7 Days)"
                            value={productFormData.returnPolicyTitle || ''}
                            onChange={(e) => setProductFormData({ ...productFormData, returnPolicyTitle: e.target.value })}
                            style={{ width: '100%', padding: '0.45rem 0.65rem', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '0.8rem', fontWeight: 700, marginBottom: '4px' }}
                          />
                          <input
                            type="text"
                            placeholder="Subtitle (Returnable)"
                            value={productFormData.returnPolicySub || ''}
                            onChange={(e) => setProductFormData({ ...productFormData, returnPolicySub: e.target.value })}
                            style={{ width: '100%', padding: '0.45rem 0.65rem', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '0.8rem' }}
                          />
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 800, color: '#64748B', marginBottom: '4px' }}>Badge 3 (Replacement)</label>
                          <input
                            type="text"
                            placeholder="Title (7 Day)"
                            value={productFormData.replacementPolicyTitle || ''}
                            onChange={(e) => setProductFormData({ ...productFormData, replacementPolicyTitle: e.target.value })}
                            style={{ width: '100%', padding: '0.45rem 0.65rem', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '0.8rem', fontWeight: 700, marginBottom: '4px' }}
                          />
                          <input
                            type="text"
                            placeholder="Subtitle (Replacement)"
                            value={productFormData.replacementPolicySub || ''}
                            onChange={(e) => setProductFormData({ ...productFormData, replacementPolicySub: e.target.value })}
                            style={{ width: '100%', padding: '0.45rem 0.65rem', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '0.8rem' }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Product Highlights & Quick Answer */}
                    <div style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '1rem' }}>
                      <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0F172A', marginBottom: '6px' }}>
                        Product Info Accordion: Quick Answer & Highlights
                      </div>
                      <div style={{ fontSize: '0.72rem', color: '#64748B', marginBottom: '8px' }}>
                        Shown inside the expandable "Product Info" section on product details page.
                      </div>
                      <textarea
                        rows={3}
                        placeholder="Quick Answer summary (e.g. Finolex Silver FR Wire is a flame retardant electrical wire, designed for residential and commercial wiring with fire safety features...)"
                        value={productFormData.quickAnswer || ''}
                        onChange={(e) => setProductFormData({ ...productFormData, quickAnswer: e.target.value })}
                        style={{ width: '100%', padding: '0.6rem 0.8rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.82rem', lineHeight: 1.5, boxSizing: 'border-box' }}
                      />
                    </div>

                  </div>
                )}

                {/* 4. Photos Tab */}
                {productModalTab === 'photos' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

                    {/* Primary Image */}
                    <ImageUploadField
                      label="Primary Product Photo *"
                      value={productFormData.image || ''}
                      onChange={(img) => setProductFormData({ ...productFormData, image: img })}
                    />

                    {/* Gallery Images */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div>
                          <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', display: 'block' }}>Additional Gallery Photos</label>
                          <span style={{ fontSize: '0.7rem', color: '#64748B' }}>Add multiple product images shown in a gallery ({(productFormData.gallery || []).length} added)</span>
                        </div>
                        <label
                          htmlFor="gallery-upload-input"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '0.45rem 0.9rem',
                            backgroundColor: '#0F172A',
                            color: '#FFFFFF',
                            border: 'none',
                            borderRadius: '8px',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            letterSpacing: '0.03em',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          <UploadCloud size={14} /> Add Photos
                        </label>
                        <input
                          id="gallery-upload-input"
                          type="file"
                          accept="image/*"
                          multiple
                          style={{ display: 'none' }}
                          onChange={async (e) => {
                            const files = Array.from(e.target.files || []);
                            if (!files.length) return;
                            const newGallery = [...(productFormData.gallery || [])];
                            for (const file of files) {
                              if (file.size > 10 * 1024 * 1024) {
                                addToast(`"${file.name}" exceeds 10MB limit, skipped.`, 'warning');
                                continue;
                              }
                              // A failed upload must never leave the raw photo in the gallery
                              // - it can be several MB and bloats every page that lists
                              // products (a real incident: a 12.6MB category payload took
                              // 148s to load because of exactly this fallback).
                              try {
                                const result = await uploadCloudFile(file, `mistri/products/${Date.now()}_${file.name}`);
                                if (result && result.downloadURL) {
                                  newGallery.push(result.downloadURL);
                                } else {
                                  throw new Error('Upload did not return a URL');
                                }
                              } catch (err) {
                                console.warn('Cloud upload failed:', err);
                                addToast(`"${file.name}" failed to upload - skipped. Check your connection and try again.`, 'error');
                              }
                            }
                            setProductFormData({ ...productFormData, gallery: newGallery });
                            if (newGallery.length > (productFormData.gallery || []).length) {
                              addToast(`${newGallery.length - (productFormData.gallery || []).length} photo(s) added to gallery`, 'success');
                            }
                            e.target.value = '';
                          }}
                        />
                      </div>

                      {/* Gallery Grid */}
                      {(productFormData.gallery || []).length === 0 ? (
                        <div style={{
                          border: '1.5px dashed #CBD5E1',
                          borderRadius: '12px',
                          padding: '2rem',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '8px',
                          color: '#94A3B8',
                          backgroundColor: '#F8FAFC',
                        }}>
                          <ImageIcon size={28} style={{ opacity: 0.4 }} />
                          <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>No additional photos yet</span>
                          <span style={{ fontSize: '0.72rem' }}>Click "Add Photos" to upload multiple images</span>
                        </div>
                      ) : (
                        <div style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))',
                          gap: '10px',
                        }}>
                          {(productFormData.gallery || []).map((imgUrl, gIdx) => (
                            <div
                              key={gIdx}
                              style={{
                                position: 'relative',
                                borderRadius: '10px',
                                overflow: 'hidden',
                                border: '1.5px solid #E2E8F0',
                                backgroundColor: '#0F172A',
                                aspectRatio: '1 / 1',
                              }}
                            >
                              <img
                                src={imgUrl}
                                alt={`Gallery ${gIdx + 1}`}
                                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                              />
                              {/* Set as Primary button */}
                              <button
                                type="button"
                                title="Set as primary photo"
                                onClick={() => {
                                  const oldPrimary = productFormData.image;
                                  const newGallery = (productFormData.gallery || []).filter((_, i) => i !== gIdx);
                                  if (oldPrimary) newGallery.unshift(oldPrimary);
                                  setProductFormData({ ...productFormData, image: imgUrl, gallery: newGallery });
                                  addToast('Set as primary photo', 'success');
                                }}
                                style={{
                                  position: 'absolute',
                                  bottom: '4px',
                                  left: '4px',
                                  backgroundColor: 'rgba(15,23,42,0.75)',
                                  color: '#FFFFFF',
                                  border: 'none',
                                  borderRadius: '5px',
                                  fontSize: '0.6rem',
                                  fontWeight: 700,
                                  padding: '2px 5px',
                                  cursor: 'pointer',
                                  backdropFilter: 'blur(2px)',
                                  letterSpacing: '0.02em',
                                }}
                              >
                                ★ Main
                              </button>
                              {/* Remove button */}
                              <button
                                type="button"
                                title="Remove photo"
                                onClick={() => {
                                  const newGallery = (productFormData.gallery || []).filter((_, i) => i !== gIdx);
                                  setProductFormData({ ...productFormData, gallery: newGallery });
                                }}
                                style={{
                                  position: 'absolute',
                                  top: '4px',
                                  right: '4px',
                                  backgroundColor: 'rgba(239,68,68,0.85)',
                                  color: '#FFFFFF',
                                  border: 'none',
                                  borderRadius: '50%',
                                  width: '22px',
                                  height: '22px',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  cursor: 'pointer',
                                  fontSize: '0.8rem',
                                  fontWeight: 900,
                                  lineHeight: 1,
                                  backdropFilter: 'blur(2px)',
                                }}
                              >
                                ×
                              </button>
                              {/* Index badge */}
                              <div style={{
                                position: 'absolute',
                                top: '4px',
                                left: '4px',
                                backgroundColor: 'rgba(15,23,42,0.6)',
                                color: '#CBD5E1',
                                fontSize: '0.6rem',
                                fontWeight: 700,
                                padding: '1px 5px',
                                borderRadius: '4px',
                              }}>
                                {gIdx + 1}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer Actions */}
            <div className="admin-product-modal-footer" style={{
              padding: '0.85rem 1.5rem',
              borderTop: '1px solid #E2E8F0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: '12px',
              backgroundColor: '#FFFFFF',
              flexShrink: 0,
            }}>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                style={{
                  padding: '0.6rem 1.25rem',
                  backgroundColor: 'transparent',
                  border: 'none',
                  color: '#64748B',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  letterSpacing: '0.04em',
                  textTransform: 'uppercase',
                }}
              >
                CLOSE
              </button>

              {productModalTab !== 'photos' ? (
                <button
                  type="button"
                  onClick={() => {
                    const order = ['general', 'categories', 'variants', 'badges', 'photos'];
                    const curIdx = order.indexOf(productModalTab);
                    if (curIdx < order.length - 1) setProductModalTab(order[curIdx + 1]);
                  }}
                  style={{
                    padding: '0.6rem 1.5rem',
                    backgroundColor: '#0F172A',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '0.82rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                    letterSpacing: '0.04em',
                    textTransform: 'uppercase',
                    boxShadow: '0 2px 6px rgba(15,23,42,0.25)',
                  }}
                >
                  NEXT
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSaveProduct}
                  style={{
                    padding: '0.6rem 1.5rem',
                    backgroundColor: '#0F172A',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '0.82rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                    letterSpacing: '0.04em',
                    textTransform: 'uppercase',
                    boxShadow: '0 2px 6px rgba(15,23,42,0.25)',
                  }}
                >
                  {activeModal === 'edit-product' ? 'SAVE CHANGES' : 'PUBLISH TO CATALOG'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Quick Navigation Bar (Mobile only) */}
      <nav className="admin-mobile-bottom-nav">
        <button
          type="button"
          className={`admin-mob-nav-item ${adminActiveTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => handleTabChange('dashboard')}
        >
          <LayoutDashboard size={19} />
          <span>Dashboard</span>
        </button>
        <button
          type="button"
          className={`admin-mob-nav-item ${adminActiveTab === 'orders' ? 'active' : ''}`}
          onClick={() => handleTabChange('orders')}
        >
          <div style={{ position: 'relative', display: 'inline-flex' }}>
            <Truck size={19} />
            {orders.length > 0 && (
              <span className="admin-mob-badge">
                {orders.length}
              </span>
            )}
          </div>
          <span>Orders</span>
        </button>
        <button
          type="button"
          className={`admin-mob-nav-item ${adminActiveTab === 'products' ? 'active' : ''}`}
          onClick={() => handleTabChange('products')}
        >
          <Package size={19} />
          <span>Products</span>
        </button>
        <button
          type="button"
          className={`admin-mob-nav-item ${isCategoryTab ? 'active' : ''}`}
          onClick={() => handleTabChange('categories')}
        >
          <Layers size={19} />
          <span>Categories</span>
        </button>
        <button
          type="button"
          className="admin-mob-nav-item"
          onClick={() => setIsMobileDrawerOpen(true)}
        >
          <Menu size={19} />
          <span>Menu</span>
        </button>
      </nav>

      {/* Comprehensive Responsive Stylesheet (Keeps Web Desktop 100% Unaltered) */}
      <style>{`
        /* ========================================================= */
        /* BASE DESKTOP DEFAULTS (Web View Unchanged)                */
        /* ========================================================= */
        .admin-mobile-backdrop {
          display: none;
        }
        .admin-mobile-close-btn {
          display: none;
        }
        .admin-mobile-bottom-nav {
          display: none;
        }

        /* Dashboard Grid Layout (Desktop) */
        .admin-dashboard-grid {
          display: grid;
          grid-template-columns: 2fr 1fr;
          gap: 1.25rem;
        }

        /* Categories Split (Desktop) */
        .admin-categories-split {
          display: grid;
          grid-template-columns: 360px 1fr;
          gap: 1.25rem;
          align-items: flex-start;
        }

        /* KPI and Stat Grids (Desktop) */
        .admin-kpi-grid,
        .admin-products-stats-grid,
        .admin-orders-stats-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
          gap: 1rem;
        }

        /* Modal 2-column Grid */
        .admin-modal-grid-2 {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1rem;
        }

        /* Quick Action Button Interactive */
        .admin-action-btn:hover {
          background-color: #F1F5F9 !important;
          border-color: #CBD5E1 !important;
          transform: translateY(-1px);
        }
        .admin-action-btn:active {
          transform: translateY(0);
        }

        /* ========================================================= */
        /* TABLET & LAPTOP RESPONSIVENESS (<= 1024px)               */
        /* ========================================================= */
        @media (max-width: 1024px) {
          .admin-sidebar {
            position: fixed !important;
            top: 0 !important;
            left: 0 !important;
            bottom: 0 !important;
            height: 100vh !important;
            width: 280px !important;
            max-width: 85vw !important;
            z-index: 99999 !important;
            transform: translateX(-100%);
            transition: transform 0.28s cubic-bezier(0.16, 1, 0.3, 1) !important;
            box-shadow: 0 10px 40px rgba(0, 0, 0, 0.35) !important;
          }
          .admin-sidebar.mobile-open {
            transform: translateX(0) !important;
          }
          .admin-mobile-backdrop.active {
            display: block !important;
            position: fixed !important;
            inset: 0 !important;
            background: rgba(8, 39, 76, 0.6) !important;
            backdrop-filter: blur(4px) !important;
            -webkit-backdrop-filter: blur(4px) !important;
            z-index: 99998 !important;
          }
          .admin-mobile-close-btn {
            display: flex !important;
            align-items: center;
            justify-content: center;
            width: 32px;
            height: 32px;
            border-radius: 8px;
            background: #E2E8F0;
            border: none;
            color: #475467;
            cursor: pointer;
          }
          /* Categories Split stacks vertically on tablet/mobile */
          .admin-categories-split,
          div[style*="grid-template-columns: 360px 1fr"] {
            grid-template-columns: 1fr !important;
          }
          /* Dashboard stacks gracefully on medium screens */
          .admin-dashboard-grid,
          div[style*="grid-template-columns: 2fr 1fr"] {
            grid-template-columns: 1fr !important;
            gap: 1rem !important;
          }
        }

        /* ========================================================= */
        /* MOBILE PHONES RESPONSIVENESS (<= 768px)                   */
        /* ========================================================= */
        @media (max-width: 768px) {
          .admin-product-modal-overlay {
            align-items: center !important;
            padding: max(8px, env(safe-area-inset-top, 8px)) 8px max(8px, env(safe-area-inset-bottom, 8px)) !important;
          }
          .admin-product-modal-container {
            width: 100% !important;
            max-width: 640px !important;
            height: min(94vh, 860px) !important;
            height: min(94dvh, 860px) !important;
            max-height: 94vh !important;
            max-height: 94dvh !important;
            min-height: 0 !important;
            border-radius: 14px !important;
          }
          .admin-product-modal-container > div:first-child {
            flex: 0 0 auto !important;
            padding: 0.8rem 0.9rem !important;
          }
          .admin-product-modal-container > div:first-child > div {
            min-width: 0;
          }
          .admin-product-modal-container > div:first-child h2 {
            font-size: 1rem !important;
          }
          .admin-product-modal-container > div:first-child button {
            flex: 0 0 36px;
            min-width: 36px;
            min-height: 36px;
          }
          .admin-top-header {
            height: 58px !important;
            padding: 0 10px !important;
          }
          .admin-global-search-container {
            max-width: 140px !important;
            padding: 0.35rem 0.55rem !important;
          }
          .admin-global-search-container input {
            font-size: 0.78rem !important;
          }
          .admin-global-search-container span {
            display: none !important;
          }
          .admin-storefront-btn span {
            display: none !important;
          }
          .admin-storefront-btn {
            padding: 0.45rem !important;
          }
          .admin-main-content {
            padding: 12px 10px 84px 10px !important;
          }
          .admin-mobile-bottom-nav {
            display: flex !important;
            position: fixed !important;
            bottom: 0 !important;
            left: 0 !important;
            right: 0 !important;
            height: 60px !important;
            background-color: #FFFFFF !important;
            border-top: 1px solid #D6E4F0 !important;
            /* Below every modal (they all use zIndex: 1000) so an open modal's dimmed
               backdrop actually covers this bar instead of it floating on top. */
            z-index: 500 !important;
            align-items: center !important;
            justify-content: space-around !important;
            padding: 4px 6px max(4px, env(safe-area-inset-bottom, 4px)) 6px !important;
            box-shadow: 0 -3px 14px rgba(8, 39, 76, 0.08) !important;
          }
          .admin-mob-nav-item {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 3px;
            background: none;
            border: none;
            color: #64748B;
            font-size: 0.68rem;
            font-weight: 700;
            padding: 5px 8px;
            border-radius: 8px;
            cursor: pointer;
            transition: all 0.15s ease;
            flex: 1;
          }
          .admin-mob-nav-item.active {
            color: #0066FF !important;
            background-color: #EFF6FF !important;
          }
          .admin-mob-badge {
            position: absolute;
            top: -4px;
            right: -6px;
            background-color: #EF4444;
            color: #FFFFFF;
            font-size: 0.6rem;
            font-weight: 800;
            padding: 1px 4px;
            border-radius: 8px;
            line-height: 1;
          }
          /* Dashboard Queue & Quick Actions Stack into 1 Clean Full-Width Column */
          .admin-dashboard-grid,
          div[style*="grid-template-columns: 2fr 1fr"] {
            grid-template-columns: 1fr !important;
            gap: 1rem !important;
          }
          /* Stat Cards grid to 2 columns on mobile */
          .admin-kpi-grid,
          .admin-products-stats-grid,
          .admin-orders-stats-grid,
          div[style*="repeat(auto-fit, minmax(220px, 1fr))"] {
            grid-template-columns: repeat(2, 1fr) !important;
            gap: 0.6rem !important;
          }
          div[style*="repeat(auto-fit, minmax(240px, 1fr))"],
          div[style*="repeat(auto-fit, minmax(260px, 1fr))"],
          div[style*="repeat(auto-fit, minmax(320px, 1fr))"] {
            grid-template-columns: 1fr !important;
          }
          /* Modal 2-column forms stack vertically */
          .admin-modal-grid-2 {
            grid-template-columns: 1fr !important;
            gap: 0.75rem !important;
          }
          /* Product Modal Responsive Styles */
          .admin-product-modal-container {
            width: 100% !important;
            max-width: 640px !important;
          }
          .admin-product-modal-body {
            flex-direction: column !important;
            min-height: 0 !important;
            max-height: none !important;
            flex: 1 1 auto !important;
            overflow: hidden !important;
          }
          .admin-product-modal-tabs {
            width: 100% !important;
            flex-direction: column !important;
            border-right: none !important;
            border-bottom: 1px solid #E2E8F0 !important;
            padding: 0.5rem 0.75rem !important;
            gap: 0 !important;
            flex: 0 0 auto !important;
          }
          /* The tab buttons scroll horizontally, separate from the Status/Featured
             controls below - they used to share one row and got squeezed off-screen. */
          .admin-product-modal-tablist {
            flex-direction: row !important;
            overflow-x: auto !important;
            white-space: nowrap !important;
            gap: 6px !important;
            padding-bottom: 2px !important;
          }
          .admin-product-modal-tablist button {
            flex-shrink: 0 !important;
            padding: 0.45rem 0.75rem !important;
            font-size: 0.75rem !important;
          }
          .admin-product-modal-sidebar-extras {
            flex-direction: row !important;
            flex-wrap: wrap !important;
            margin-top: 0.65rem !important;
            padding-top: 0.65rem !important;
          }
          .admin-product-modal-sidebar-extras > * {
            flex: 1 1 140px !important;
          }
          .admin-product-modal-content {
            min-height: 0 !important;
            padding: 1rem !important;
            overscroll-behavior: contain;
            -webkit-overflow-scrolling: touch;
          }
          .admin-product-modal-footer {
            flex: 0 0 auto !important;
            padding: 0.65rem 0.85rem max(0.65rem, env(safe-area-inset-bottom, 0px)) !important;
            gap: 0.5rem !important;
          }
          .admin-product-modal-footer button {
            min-height: 42px;
          }
          .admin-product-quick-strip {
            grid-template-columns: repeat(2, 1fr) !important;
            gap: 8px !important;
            padding: 0.6rem 1rem !important;
          }
          .admin-product-quick-strip > div:last-child {
            border-left: 0 !important;
            padding-left: 0 !important;
          }
          .admin-main-content {
            min-width: 0 !important;
            overflow-x: hidden !important;
          }
          .admin-main-content table {
            min-width: 640px;
          }
          .admin-main-content [style*="overflowX: 'auto'"] {
            max-width: 100%;
            -webkit-overflow-scrolling: touch;
          }
          /* All modals responsive width */
          div[style*="maxWidth: '680px'"],
          div[style*="maxWidth: '820px'"],
          div[style*="maxWidth: '860px'"],
          div[style*="maxWidth: '540px'"],
          div[style*="maxWidth: '520px'"] {
            width: 95% !important;
            max-width: 95vw !important;
            max-height: 90vh !important;
          }
          /* Notification dropdown on mobile */
          div[style*="width: '360px'"] {
            width: 92vw !important;
            max-width: 360px !important;
            right: -50px !important;
          }
          /* Products Filter Bar on Mobile */
          .admin-products-filter-bar {
            flex-direction: column !important;
            align-items: stretch !important;
          }
          .admin-products-filter-bar > div {
            min-width: 100% !important;
            max-width: 100% !important;
          }
          .admin-products-filter-bar select {
            width: 100% !important;
          }
          /* Dispatch Item Spacing on Mobile */
          .admin-dispatch-item {
            padding: 0.75rem 0.85rem !important;
          }
        }

        /* Small Phones (<= 480px) */
        @media (max-width: 480px) {
          .admin-global-search-container {
            display: none !important;
          }
          .admin-kpi-grid,
          .admin-products-stats-grid,
          .admin-orders-stats-grid,
          div[style*="repeat(auto-fit, minmax(220px, 1fr))"] {
            grid-template-columns: 1fr !important;
          }
          .admin-product-quick-strip {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 0.55rem 0.75rem !important;
            padding: 0.55rem 0.85rem !important;
          }
          .admin-product-modal-overlay {
            padding-left: 6px !important;
            padding-right: 6px !important;
          }
          .admin-product-modal-container {
            max-height: 96vh !important;
            max-height: 96dvh !important;
            height: 96vh !important;
            height: 96dvh !important;
            border-radius: 12px !important;
          }
          .admin-product-modal-tablist button {
            padding: 0.45rem 0.65rem !important;
          }
          .admin-product-modal-sidebar-extras > * {
            flex: 1 1 125px !important;
          }
          .admin-product-modal-footer {
            justify-content: space-between !important;
          }
        }
      `}</style>
      {activeIncomingAlert && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 10000, background: 'rgba(15,23,42,.58)', display: 'grid', placeItems: 'center', padding: 16 }}>
          <section role="dialog" aria-modal="true" aria-label="New order received" style={{ width: 'min(560px, 100%)', maxHeight: '90vh', overflowY: 'auto', background: '#fff', borderRadius: 18, boxShadow: '0 24px 80px rgba(0,0,0,.28)', padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start' }}>
              <div><div style={{ color: '#15803D', fontSize: 12, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '.08em' }}>New order</div><h2 style={{ margin: '5px 0 0', fontSize: 22 }}>{activeIncomingOrder?.orderNumber || activeIncomingAlert.orderId}</h2></div>
              <div style={{ borderRadius: 999, background: '#FEF2F2', color: '#B91C1C', padding: '7px 10px', fontSize: 12, fontWeight: 800 }}>Ringing {Math.max(0, Math.ceil((activeIncomingAlert.expiresAt - incomingAlertNow) / 1000))}s</div>
            </div>
            {activeIncomingOrder ? <>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 20 }}>
                <div style={{ background: '#F8FAFC', borderRadius: 10, padding: 12 }}><small style={{ color: '#64748B' }}>Customer</small><div style={{ fontWeight: 750, marginTop: 4 }}>{activeIncomingOrder.customerName || 'Customer'}</div><div style={{ color: '#475569', fontSize: 12 }}>{activeIncomingOrder.customerPhone || activeIncomingOrder.siteAddress?.phone || ''}</div></div>
                <div style={{ background: '#F8FAFC', borderRadius: 10, padding: 12 }}><small style={{ color: '#64748B' }}>Payment</small><div style={{ fontWeight: 750, marginTop: 4 }}>{activeIncomingOrder.payment?.method || activeIncomingOrder.paymentMethod || 'Payment method'}</div><div style={{ color: '#475569', fontSize: 12 }}>{activeIncomingOrder.payment?.status || activeIncomingOrder.paymentStatus || ''}</div></div>
              </div>
              <div style={{ marginTop: 12, background: '#F8FAFC', borderRadius: 10, padding: 12 }}><small style={{ color: '#64748B' }}>Delivery address</small><div style={{ marginTop: 4 }}>{activeIncomingOrder.siteAddress?.addressLine || activeIncomingOrder.deliveryAddress || activeIncomingOrder.siteAddress?.address || 'Address unavailable'}{activeIncomingOrder.siteAddress?.city ? `, ${activeIncomingOrder.siteAddress.city}` : ''}</div></div>
              <div style={{ marginTop: 14, borderTop: '1px solid #E2E8F0', paddingTop: 10 }}>
                {(activeIncomingOrder.items || []).map((item, index) => <div key={`${item.id || item.product?.id || item.name || 'item'}-${index}`} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '6px 0', fontSize: 13 }}><span>{item.name || item.title || item.product?.name || 'Item'} × {item.quantity || item.qty || 1}</span><strong>₹{Number(item.total || item.lineTotal || (Number(item.price || item.unitPrice || 0) * Number(item.quantity || item.qty || 1))).toLocaleString('en-IN')}</strong></div>)}
                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #E2E8F0', marginTop: 8, paddingTop: 12, fontWeight: 850, fontSize: 17 }}><span>Total</span><span>₹{Number(activeIncomingOrder.grandTotal || activeIncomingOrder.total || activeIncomingOrder.amount || activeIncomingAlert.notification?.amount || 0).toLocaleString('en-IN')}</span></div>
              </div>
            </> : <p style={{ color: '#64748B', margin: '18px 0' }}>Loading order details…</p>}
            <div style={{ display: 'flex', gap: 10, marginTop: 22 }}>
              <button disabled={!activeIncomingOrder} onClick={() => decideIncomingOrder(activeIncomingAlert.orderId, 'rejected')} style={{ flex: 1, border: '1px solid #FECACA', borderRadius: 10, background: '#FFF7F7', color: '#B91C1C', padding: 12, fontWeight: 800, cursor: 'pointer', opacity: activeIncomingOrder ? 1 : .5 }}>Reject</button>
              <button disabled={!activeIncomingOrder} onClick={() => decideIncomingOrder(activeIncomingAlert.orderId, 'accepted')} style={{ flex: 1, border: 'none', borderRadius: 10, background: '#15803D', color: '#fff', padding: 12, fontWeight: 800, cursor: 'pointer', opacity: activeIncomingOrder ? 1 : .5 }}>Accept order</button>
            </div>
          </section>
        </div>
      )}
    </div>
  );

  // =============================================================
  // SUB-VIEW RENDERERS
  // =============================================================

  // -------------------------------------------------------------
  // 1. ALL CATEGORIES VIEW (Category Hierarchy 2-Column View matching Reference Image)
  // -------------------------------------------------------------
  function renderCategoriesView() {
    // Parent categories list
    const filteredParents = categories.filter((cat) => {
      const q = hierarchyParentSearch.toLowerCase().trim();
      if (!q) return true;
      return (
        cat.name?.toLowerCase().includes(q) ||
        cat.slug?.toLowerCase().includes(q) ||
        cat.section?.toLowerCase().includes(q)
      );
    });

    const activeParent = selectedHierarchyParent || categories[0] || null;
    const subList = activeParent && Array.isArray(activeParent.subcategories)
      ? activeParent.subcategories.map((subName) => {
          const subImg =
            (activeParent.subcategoryImages && activeParent.subcategoryImages[subName]) ||
            activeParent.image ||
            'https://images.unsplash.com/photo-1590069261209-f8e9b8642343?auto=format&fit=crop&q=80&w=300';
          const skuCount = products.filter(
            (p) =>
              p.categorySlug === activeParent.slug ||
              p.category?.toLowerCase() === activeParent.name?.toLowerCase() ||
              p.name?.toLowerCase().includes(subName.toLowerCase())
          ).length || 6;
          return {
            name: subName,
            image: subImg,
            skuCount,
          };
        })
      : [];

    const totalHierarchyItems = categories.length + allSubCategories.length;

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {/* 2-Column Split: Parent categories (Left) & Subcategories (Right) */}
        <div className="admin-categories-split">
          {/* LEFT CARD: Parent categories List */}
          <div style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            border: '1px solid #E2E8F0',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}>
            {/* Left Header */}
            <div style={{
              padding: '1rem 1.25rem',
              borderBottom: '1px solid #E2E8F0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, color: '#0F172A', fontSize: '0.95rem' }}>
                <Grid size={16} color="#475569" /> Parent categories
              </div>
              <span style={{
                fontSize: '0.72rem',
                fontWeight: 800,
                padding: '2px 8px',
                borderRadius: '6px',
                backgroundColor: '#F1F5F9',
                color: '#475569',
              }}>
                {filteredParents.length}
              </span>
            </div>

            {/* Filter parents search box */}
            <div style={{ padding: '0.75rem 1rem', borderBottom: '1px solid #F1F5F9' }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                backgroundColor: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: '8px',
                padding: '0.45rem 0.75rem',
                gap: '8px',
              }}>
                <Search size={14} color="#94A3B8" />
                <input
                  type="text"
                  placeholder="Filter parents..."
                  value={hierarchyParentSearch}
                  onChange={(e) => setHierarchyParentSearch(e.target.value)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    outline: 'none',
                    fontSize: '0.82rem',
                    color: '#0F172A',
                    width: '100%',
                  }}
                />
                {hierarchyParentSearch && (
                  <X size={14} color="#94A3B8" style={{ cursor: 'pointer' }} onClick={() => setHierarchyParentSearch('')} />
                )}
              </div>
            </div>

            {/* Scrollable Parent Items */}
            <div style={{ maxHeight: '560px', overflowY: 'auto' }}>
              {filteredParents.map((cat) => {
                const isSelected = activeParent && (activeParent.id === cat.id || activeParent.slug === cat.slug);
                const subCount = Array.isArray(cat.subcategories) ? cat.subcategories.length : 0;
                return (
                  <div
                    key={cat.id || cat.slug}
                    onClick={() => setSelectedHierarchyParent(cat)}
                    style={{
                      padding: '0.75rem 1.15rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      borderBottom: '1px solid #F8FAFC',
                      cursor: 'pointer',
                      backgroundColor: isSelected ? '#F1F7FE' : 'transparent',
                      borderLeft: isSelected ? `3px solid ${theme.primaryBlue}` : '3px solid transparent',
                      transition: 'all 0.15s ease',
                    }}
                    onMouseEnter={(e) => {
                      if (!isSelected) e.currentTarget.style.backgroundColor = '#F8FAFC';
                    }}
                    onMouseLeave={(e) => {
                      if (!isSelected) e.currentTarget.style.backgroundColor = 'transparent';
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                      <div style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '8px',
                        overflow: 'hidden',
                        backgroundColor: '#F1F5F9',
                        border: '1px solid #E2E8F0',
                        flexShrink: 0,
                      }}>
                        <img src={cat.image || 'https://images.unsplash.com/photo-1590069261209-f8e9b8642343?auto=format&fit=crop&q=80&w=200'} alt={cat.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{
                          fontWeight: isSelected ? 800 : 700,
                          color: isSelected ? theme.primaryBlue : '#0F172A',
                          fontSize: '0.84rem',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}>
                          {cat.name}
                        </div>
                        <div style={{
                          fontSize: '0.68rem',
                          color: '#64748B',
                          fontWeight: 700,
                          letterSpacing: '0.04em',
                          textTransform: 'uppercase',
                          marginTop: '2px',
                        }}>
                          {cat.slug ? cat.slug.toUpperCase().replace(/_/g, '-') : 'GENERAL'}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ fontSize: '0.72rem', color: '#94A3B8', fontWeight: 600 }}>
                        {subCount}
                      </span>
                      <ChevronRight size={16} color={isSelected ? theme.primaryBlue : '#CBD5E1'} />
                    </div>
                  </div>
                );
              })}

              {filteredParents.length === 0 && (
                <div style={{ padding: '2rem 1rem', textAlign: 'center', color: '#94A3B8', fontSize: '0.8rem' }}>
                  No parent categories match "{hierarchyParentSearch}"
                </div>
              )}
            </div>
          </div>

          {/* RIGHT CARD: Subcategories of selected parent */}
          <div style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            border: '1px solid #E2E8F0',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
            display: 'flex',
            flexDirection: 'column',
            minHeight: '480px',
            overflow: 'hidden',
          }}>
            {/* Right Header with Green Tag Pill */}
            <div style={{
              padding: '1rem 1.25rem',
              borderBottom: '1px solid #E2E8F0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, color: '#0F172A', fontSize: '0.95rem' }}>
                <span style={{ width: '4px', height: '18px', borderRadius: '4px', backgroundColor: '#10B981', display: 'inline-block' }} />
                <Tag size={16} color="#10B981" /> Subcategories
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  padding: '2px 8px',
                  borderRadius: '6px',
                  backgroundColor: '#F1F5F9',
                  color: '#475569',
                }}>
                  {subList.length}
                </span>

                {activeParent && (
                  <button
                    onClick={() => {
                      setModalFormData({ categoryId: activeParent.id || activeParent.slug });
                      setActiveModal('add-sub-category');
                    }}
                    style={{
                      padding: '0.35rem 0.75rem',
                      backgroundColor: '#F8FAFC',
                      border: '1px solid #CBD5E1',
                      borderRadius: '6px',
                      color: theme.primaryBlue,
                      fontSize: '0.75rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <Plus size={13} /> Add Subcategory
                  </button>
                )}
              </div>
            </div>

            {/* Content Area */}
            {!activeParent ? (
              /* Empty State when no parent is selected */
              <div style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '3rem 1.5rem',
                color: '#94A3B8',
              }}>
                <div style={{
                  width: '60px',
                  height: '60px',
                  borderRadius: '50%',
                  backgroundColor: '#F8FAFC',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '1rem',
                }}>
                  <ChevronRight size={32} color="#CBD5E1" />
                </div>
                <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#475569' }}>
                  Select a parent category
                </div>
                <div style={{ fontSize: '0.78rem', color: '#94A3B8', marginTop: '4px' }}>
                  Click on any parent category on the left to view and manage its subcategories
                </div>
              </div>
            ) : (
              /* Selected Parent Content Area */
              <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                {/* Parent Summary Header Banner */}
                <div style={{
                  padding: '1rem 1.25rem',
                  backgroundColor: '#F8FAFC',
                  borderBottom: '1px solid #E2E8F0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '10px',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '10px',
                      overflow: 'hidden',
                      border: '1px solid #CBD5E1',
                    }}>
                      <img src={activeParent.image || 'https://images.unsplash.com/photo-1590069261209-f8e9b8642343?auto=format&fit=crop&q=80&w=200'} alt={activeParent.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>
                    <div>
                      <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0F172A' }}>
                        {activeParent.name}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                        Department: <strong>{activeParent.section || 'Civil & Interiors'}</strong> • {subList.length} subcategories
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <button
                      onClick={() => {
                        const newImg = window.prompt(`Enter cover image URL for "${activeParent.name}":`, activeParent.image);
                        if (newImg) updateCategory(activeParent.id || activeParent.slug, { image: newImg });
                      }}
                      style={{
                        padding: '0.4rem 0.75rem',
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #CBD5E1',
                        borderRadius: '6px',
                        color: '#334155',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      <UploadCloud size={13} color={theme.primaryBlue} /> Change Cover
                    </button>
                  </div>
                </div>

                {/* Subcategories List / Grid */}
                <div style={{
                  padding: '1.25rem',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
                  gap: '12px',
                  maxHeight: '520px',
                  overflowY: 'auto',
                }}>
                  {subList.map((sub, sIdx) => (
                    <div
                      key={sIdx}
                      style={{
                        backgroundColor: '#FFFFFF',
                        borderRadius: '12px',
                        border: '1px solid #E2E8F0',
                        padding: '0.85rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      {/* Subcategory Image */}
                      <div style={{
                        position: 'relative',
                        width: '48px',
                        height: '48px',
                        borderRadius: '8px',
                        overflow: 'hidden',
                        backgroundColor: '#F1F5F9',
                        border: '1px solid #CBD5E1',
                        flexShrink: 0,
                      }}>
                        <img src={sub.image} alt={sub.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      </div>

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 800, color: '#0F172A', fontSize: '0.84rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {sub.name}
                        </div>
                        <div style={{ fontSize: '0.7rem', color: '#10B981', fontWeight: 700, marginTop: '2px' }}>
                          {sub.skuCount} linked items
                        </div>

                        {/* Quick Action Links */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '6px' }}>
                          <button
                            type="button"
                            onClick={() => {
                              const newImg = window.prompt(`Update product image URL for subcategory "${sub.name}":`, sub.image);
                              if (newImg !== null) {
                                updateSubCategory(activeParent.id || activeParent.slug, sub.name, sub.name, newImg);
                              }
                            }}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: theme.primaryBlue,
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              padding: 0,
                              display: 'flex',
                              alignItems: 'center',
                              gap: '3px',
                            }}
                          >
                            <UploadCloud size={11} /> Photo
                          </button>
                          <span style={{ color: '#CBD5E1', fontSize: '0.7rem' }}>•</span>
                          <button
                            type="button"
                            onClick={() => {
                              const newName = window.prompt(`Rename subcategory:`, sub.name);
                              if (newName && newName.trim()) {
                                updateSubCategory(activeParent.id || activeParent.slug, sub.name, newName.trim(), sub.image);
                              }
                            }}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: '#64748B',
                              fontSize: '0.72rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                              padding: 0,
                            }}
                          >
                            Rename
                          </button>
                          <span style={{ color: '#CBD5E1', fontSize: '0.7rem' }}>•</span>
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Delete subcategory "${sub.name}" from ${activeParent.name}?`)) {
                                deleteSubCategory(activeParent.id || activeParent.slug, sub.name);
                              }
                            }}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: '#EF4444',
                              fontSize: '0.72rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                              padding: 0,
                            }}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}

                  {subList.length === 0 && (
                    <div style={{
                      gridColumn: '1 / -1',
                      padding: '2.5rem 1rem',
                      textAlign: 'center',
                      color: '#94A3B8',
                      backgroundColor: '#F8FAFC',
                      borderRadius: '12px',
                      border: '1px dashed #CBD5E1',
                    }}>
                      <Tag size={28} style={{ marginBottom: '6px', opacity: 0.5 }} />
                      <div style={{ fontWeight: 700, color: '#475569', fontSize: '0.88rem' }}>No subcategories found in {activeParent.name}</div>
                      <button
                        onClick={() => {
                          setModalFormData({ categoryId: activeParent.id || activeParent.slug });
                          setActiveModal('add-sub-category');
                        }}
                        style={{
                          marginTop: '8px',
                          padding: '0.45rem 1rem',
                          backgroundColor: theme.primaryBlue,
                          color: '#FFFFFF',
                          borderRadius: '8px',
                          border: 'none',
                          fontWeight: 700,
                          fontSize: '0.78rem',
                          cursor: 'pointer',
                        }}
                      >
                        + Add First Subcategory
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // 2. PARENT CATEGORIES VIEW (All Primary Parent Categories - Table Layout)
  // -------------------------------------------------------------
  function renderParentCategoriesView() {
    let filteredParents = categories.filter((cat) => {
      const q = parentCategorySearch.toLowerCase().trim();
      const matchQuery =
        !q ||
        (cat.name || '').toLowerCase().includes(q) ||
        (cat.slug || '').toLowerCase().includes(q) ||
        (cat.section || cat.sectionName || '').toLowerCase().includes(q) ||
        (cat.description || '').toLowerCase().includes(q);
      const matchStatus =
        parentCategoryStatusFilter === 'All' ||
        (parentCategoryStatusFilter === 'Active' ? cat.isActive !== false : cat.isActive === false);
      return matchQuery && matchStatus;
    });

    const isAllSelected = filteredParents.length > 0 && filteredParents.every((c) => selectedIds.includes(c.id || c.slug));

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {/* Top Header matching reference image */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#111827', margin: '0 0 0.25rem 0' }}>
              Parent Categories
            </h1>
            <p style={{ color: '#6B7280', fontSize: '0.875rem', margin: 0 }}>
              Top-level categories (roots). Subcategories are managed under Sub-Categories.
            </p>
          </div>

          <button
            onClick={() => {
              setModalFormData({
                order: categories.length,
                isActive: true,
              });
              setActiveModal('add-parent-category');
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '0.55rem 1.15rem',
              backgroundColor: '#4F46E5',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '8px',
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 1px 3px rgba(79, 70, 229, 0.3)',
              transition: 'background-color 0.15s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#4338CA')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#4F46E5')}
          >
            <Plus size={16} /> Add New Category
          </button>
        </div>

        {/* Category Navigation Tabs */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          backgroundColor: '#FFFFFF',
          padding: '0.4rem 0.5rem',
          borderRadius: '10px',
          border: `1px solid ${theme.cardBorder}`,
          width: 'fit-content',
        }}>
          <button
            onClick={() => handleTabChange('categories')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '0.45rem 0.9rem',
              borderRadius: '8px',
              backgroundColor: 'transparent',
              color: theme.textDark,
              border: 'none',
              fontWeight: 700,
              fontSize: '0.82rem',
              cursor: 'pointer',
            }}
          >
            <Grid size={15} color="#64748B" /> All Categories ({categories.length})
          </button>
          <button
            onClick={() => handleTabChange('parent-categories')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '0.45rem 0.9rem',
              borderRadius: '8px',
              backgroundColor: '#4F46E5',
              color: '#FFFFFF',
              border: 'none',
              fontWeight: 700,
              fontSize: '0.82rem',
              cursor: 'pointer',
            }}
          >
            <FolderTree size={15} /> Parent Categories ({categories.length})
          </button>
          <button
            onClick={() => handleTabChange('sub-categories')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '0.45rem 0.9rem',
              borderRadius: '8px',
              backgroundColor: 'transparent',
              color: theme.textDark,
              border: 'none',
              fontWeight: 700,
              fontSize: '0.82rem',
              cursor: 'pointer',
            }}
          >
            <Tag size={15} color="#64748B" /> Sub Categories ({allSubCategories.length})
          </button>
        </div>

        {/* Main Card Container */}
        <div style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '14px',
          border: '1px solid #E5E7EB',
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
          overflow: 'hidden',
          padding: '1.25rem',
        }}>
          {/* Search Bar Input */}
          <div style={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            backgroundColor: '#FFFFFF',
            border: '1px solid #E5E7EB',
            borderRadius: '8px',
            padding: '0.5rem 0.85rem',
            marginBottom: '1.25rem',
            gap: '10px',
          }}>
            <Search size={18} color="#9CA3AF" />
            <input
              type="text"
              placeholder="Search categories..."
              value={parentCategorySearch}
              onChange={(e) => setParentCategorySearch(e.target.value)}
              style={{
                width: '100%',
                border: 'none',
                outline: 'none',
                backgroundColor: 'transparent',
                fontSize: '0.88rem',
                color: '#111827',
              }}
            />
            {parentCategorySearch && (
              <button
                type="button"
                onClick={() => setParentCategorySearch('')}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', display: 'flex', alignItems: 'center' }}
              >
                <X size={16} />
              </button>
            )}
          </div>

          {/* Bulk Selection Bar (Shown when 1 or more items are checked) */}
          {selectedIds.length > 0 && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#EEF2FF',
              border: '1px solid #C7D2FE',
              borderRadius: '8px',
              padding: '0.6rem 1rem',
              marginBottom: '1rem',
            }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#3730A3' }}>
                {selectedIds.length} categor{selectedIds.length > 1 ? 'ies' : 'y'} selected
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  type="button"
                  onClick={handleBatchActivate}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '6px',
                    backgroundColor: '#ECFDF5',
                    border: '1px solid #A7F3D0',
                    color: '#059669',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Mark Active
                </button>
                <button
                  type="button"
                  onClick={handleBatchDeactivate}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '6px',
                    backgroundColor: '#FEF3C7',
                    border: '1px solid #FDE68A',
                    color: '#D97706',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Mark Inactive
                </button>
                <button
                  type="button"
                  onClick={handleBatchDelete}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '6px',
                    backgroundColor: '#FEE2E2',
                    border: '1px solid #FECACA',
                    color: '#DC2626',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Delete Selected
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '6px',
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #CBD5E1',
                    color: '#475569',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Clear Selection
                </button>
              </div>
            </div>
          )}

          {/* Table matching reference screenshot */}
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #F3F4F6' }}>
                  <th style={{ width: '40px', padding: '10px 12px' }}>
                    <input
                      type="checkbox"
                      checked={isAllSelected}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedIds(filteredParents.map((c) => c.id || c.slug));
                        } else {
                          setSelectedIds([]);
                        }
                      }}
                      style={{ cursor: 'pointer', width: '16px', height: '16px', accentColor: '#4F46E5' }}
                    />
                  </th>
                  <th style={{ padding: '10px 14px', fontSize: '0.72rem', fontWeight: 700, color: '#6B7280', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                    IMAGE
                  </th>
                  <th style={{ padding: '10px 14px', fontSize: '0.72rem', fontWeight: 700, color: '#6B7280', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                    NAME
                  </th>
                  <th style={{ padding: '10px 14px', fontSize: '0.72rem', fontWeight: 700, color: '#6B7280', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                    SLUG
                  </th>
                  <th style={{ padding: '10px 14px', fontSize: '0.72rem', fontWeight: 700, color: '#6B7280', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                    ORDER
                  </th>
                  <th style={{ padding: '10px 14px', fontSize: '0.72rem', fontWeight: 700, color: '#6B7280', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                    STATUS
                  </th>
                  <th style={{ padding: '10px 14px', fontSize: '0.72rem', fontWeight: 700, color: '#6B7280', letterSpacing: '0.05em', textTransform: 'uppercase', textAlign: 'right' }}>
                    ACTIONS
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredParents.map((cat, idx) => {
                  const catId = cat.id || cat.slug;
                  const isChecked = selectedIds.includes(catId);
                  const catImg =
                    cat.image ||
                    'https://images.unsplash.com/photo-1590069261209-f8e9b8642343?auto=format&fit=crop&q=80&w=300';
                  const orderNum = cat.order !== undefined ? cat.order : idx;
                  const isActive = cat.isActive !== false;

                  return (
                    <tr
                      key={catId}
                      style={{
                        borderBottom: '1px solid #F9FAFB',
                        transition: 'background-color 0.15s ease',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F9FAFB')}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                    >
                      {/* Checkbox */}
                      <td style={{ padding: '14px 12px' }}>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleSelectOne(catId)}
                          style={{ cursor: 'pointer', width: '16px', height: '16px', accentColor: '#4F46E5' }}
                        />
                      </td>

                      {/* Image Thumbnail */}
                      <td style={{ padding: '14px 14px' }}>
                        <div style={{
                          width: '44px',
                          height: '44px',
                          borderRadius: '8px',
                          overflow: 'hidden',
                          backgroundColor: '#F3F4F6',
                          border: '1px solid #E5E7EB',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}>
                          <img
                            src={catImg}
                            alt={cat.name}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src = 'https://images.unsplash.com/photo-1590069261209-f8e9b8642343?auto=format&fit=crop&q=80&w=300';
                            }}
                          />
                        </div>
                      </td>

                      {/* Name */}
                      <td style={{ padding: '14px 14px' }}>
                        <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#111827' }}>
                          {cat.name}
                        </div>
                      </td>

                      {/* Slug */}
                      <td style={{ padding: '14px 14px' }}>
                        <div style={{ fontSize: '0.84rem', color: '#6B7280', fontWeight: 400 }}>
                          {cat.slug || cat.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}
                        </div>
                      </td>

                      {/* Order */}
                      <td style={{ padding: '14px 14px' }}>
                        <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#374151' }}>
                          #{orderNum}
                        </div>
                      </td>

                      {/* Status */}
                      <td style={{ padding: '14px 14px' }}>
                        <span
                          onClick={() => {
                            updateCategory(catId, { isActive: !isActive });
                            addToast(`Category status changed to ${!isActive ? 'active' : 'inactive'}`, 'info');
                          }}
                          style={{
                            display: 'inline-block',
                            padding: '3px 12px',
                            borderRadius: '9999px',
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            backgroundColor: isActive ? '#ECFDF5' : '#FEF3C7',
                            color: isActive ? '#059669' : '#D97706',
                            border: `1px solid ${isActive ? '#A7F3D0' : '#FDE68A'}`,
                            userSelect: 'none',
                          }}
                          title="Click to toggle Active / Inactive status"
                        >
                          {isActive ? 'active' : 'inactive'}
                        </span>
                      </td>

                      {/* Actions */}
                      <td style={{ padding: '14px 14px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '14px' }}>
                          <button
                            type="button"
                            onClick={() => {
                              setModalFormData({
                                id: cat.id || cat.slug,
                                name: cat.name,
                                title: cat.name,
                                slug: cat.slug || '',
                                image: cat.image || '',
                                order: cat.order !== undefined ? cat.order : idx,
                                isActive: cat.isActive !== false,
                                description: cat.description || '',
                              });
                              setActiveModal('edit-parent-category');
                            }}
                            style={{
                              background: 'none',
                              border: 'none',
                              cursor: 'pointer',
                              color: '#64748B',
                              padding: '2px',
                              display: 'flex',
                              alignItems: 'center',
                              transition: 'color 0.15s ease',
                            }}
                            onMouseEnter={(e) => (e.currentTarget.style.color = '#4F46E5')}
                            onMouseLeave={(e) => (e.currentTarget.style.color = '#64748B')}
                            title="Edit Category"
                          >
                            <Edit2 size={17} />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Are you sure you want to delete category "${cat.name}"?`)) {
                                deleteCategory(catId);
                              }
                            }}
                            style={{
                              background: 'none',
                              border: 'none',
                              cursor: 'pointer',
                              color: '#64748B',
                              padding: '2px',
                              display: 'flex',
                              alignItems: 'center',
                              transition: 'color 0.15s ease',
                            }}
                            onMouseEnter={(e) => (e.currentTarget.style.color = '#DC2626')}
                            onMouseLeave={(e) => (e.currentTarget.style.color = '#64748B')}
                            title="Delete Category"
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Empty State */}
          {filteredParents.length === 0 && (
            <div style={{ padding: '3.5rem 1.5rem', textAlign: 'center', color: '#94A3B8' }}>
              <FolderTree size={36} color="#CBD5E1" style={{ margin: '0 auto 10px auto' }} />
              <div style={{ fontWeight: 700, color: '#475569', fontSize: '0.95rem' }}>No categories found</div>
              <p style={{ fontSize: '0.82rem', color: '#94A3B8', marginTop: '4px' }}>
                {parentCategorySearch ? `No categories match "${parentCategorySearch}"` : 'Create your first top-level category by clicking "+ Add New Category" above.'}
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // 3. SUB CATEGORIES VIEW (Granular specifications & image upload)
  // -------------------------------------------------------------
  function renderSubCategoriesView() {
    let filteredSubs = allSubCategories.filter((sub) => {
      const q = subCategorySearch.toLowerCase();
      const matchQuery = !q || sub.name.toLowerCase().includes(q) || sub.categoryName.toLowerCase().includes(q) || sub.sectionName.toLowerCase().includes(q);
      const matchParent = subCategoryParentFilter === 'All' || sub.sectionName === subCategoryParentFilter;
      const matchMain = subCategoryMainFilter === 'All' || sub.categoryName === subCategoryMainFilter;
      return matchQuery && matchParent && matchMain;
    });

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {/* Breadcrumb & Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', color: theme.textMuted, marginBottom: '0.35rem' }}>
              <span onClick={() => handleTabChange('dashboard')} style={{ cursor: 'pointer' }}>Home</span>
              <span>›</span>
              <span>Catalog</span>
              <span>›</span>
              <span style={{ color: theme.primaryBlue, fontWeight: 600 }}>Sub Categories</span>
            </div>

            <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: theme.textDark, margin: '0 0 0.2rem 0' }}>
              Sub Categories & Product Images
            </h1>
            <p style={{ color: theme.textMuted, fontSize: '0.85rem', margin: 0 }}>
              Specific grades, material dimensions, and uploaded product images for accurate ordering.
            </p>
          </div>

          <button
            onClick={() => {
              setModalFormData({});
              setActiveModal('add-sub-category');
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '0.6rem 1.25rem',
              backgroundColor: theme.primaryBlue,
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '9px',
              fontSize: '0.85rem',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(0, 102, 255, 0.25)',
            }}
          >
            <Plus size={16} /> + Add Sub Category
          </button>
        </div>

        {/* TOP LEVEL CATEGORY TABS (All Categories | Parent Categories | Sub Categories) */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          backgroundColor: '#FFFFFF',
          padding: '0.4rem 0.5rem',
          borderRadius: '10px',
          border: `1px solid ${theme.cardBorder}`,
          width: 'fit-content',
        }}>
          <button
            onClick={() => handleTabChange('categories')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '0.45rem 0.9rem',
              borderRadius: '8px',
              backgroundColor: 'transparent',
              color: theme.textDark,
              border: 'none',
              fontWeight: 700,
              fontSize: '0.82rem',
              cursor: 'pointer',
            }}
          >
            <Grid size={15} color="#64748B" /> All Categories ({categories.length})
          </button>
          <button
            onClick={() => handleTabChange('parent-categories')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '0.45rem 0.9rem',
              borderRadius: '8px',
              backgroundColor: 'transparent',
              color: theme.textDark,
              border: 'none',
              fontWeight: 700,
              fontSize: '0.82rem',
              cursor: 'pointer',
            }}
          >
            <FolderTree size={15} color="#64748B" /> Parent Categories ({categories.length})
          </button>
          <button
            onClick={() => handleTabChange('sub-categories')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '0.45rem 0.9rem',
              borderRadius: '8px',
              backgroundColor: theme.primaryBlue,
              color: '#FFFFFF',
              border: 'none',
              fontWeight: 700,
              fontSize: '0.82rem',
              cursor: 'pointer',
            }}
          >
            <Tag size={15} /> Sub Categories ({allSubCategories.length})
          </button>
        </div>

        {/* Search & Filters */}
        <div style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '12px',
          border: `1px solid ${theme.cardBorder}`,
          padding: '0.75rem 1rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.75rem',
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            backgroundColor: '#F8FAFC',
            border: '1px solid #E2E8F0',
            borderRadius: '8px',
            padding: '0.45rem 0.75rem',
            gap: '8px',
            minWidth: '240px',
            flex: 1,
            maxWidth: '300px',
          }}>
            <Search size={15} color="#94A3B8" />
            <input
              type="text"
              placeholder="Search sub categories..."
              value={subCategorySearch}
              onChange={(e) => setSubCategorySearch(e.target.value)}
              style={{
                background: 'transparent',
                border: 'none',
                outline: 'none',
                fontSize: '0.82rem',
                color: theme.textDark,
                width: '100%',
              }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <select
              value={subCategoryParentFilter}
              onChange={(e) => setSubCategoryParentFilter(e.target.value)}
              style={{
                padding: '0.45rem 0.75rem',
                borderRadius: '8px',
                border: '1px solid #E2E8F0',
                backgroundColor: '#FFFFFF',
                fontSize: '0.8rem',
                color: '#334155',
                cursor: 'pointer',
              }}
            >
              <option value="All">All Parent Sections</option>
              {categorySections.map((s) => (
                <option key={s.id} value={s.title || s.name}>{s.title || s.name}</option>
              ))}
            </select>

            <select
              value={subCategoryMainFilter}
              onChange={(e) => setSubCategoryMainFilter(e.target.value)}
              style={{
                padding: '0.45rem 0.75rem',
                borderRadius: '8px',
                border: '1px solid #E2E8F0',
                backgroundColor: '#FFFFFF',
                fontSize: '0.8rem',
                color: '#334155',
                cursor: 'pointer',
              }}
            >
              <option value="All">All Main Categories</option>
              {categories.map((c) => (
                <option key={c.id || c.slug} value={c.name}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Subcategories Table */}
        <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', border: `1px solid ${theme.cardBorder}`, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.82rem' }}>
            <thead>
              <tr style={{ backgroundColor: theme.tableHeaderBg, borderBottom: `1px solid ${theme.sidebarBorder}`, color: '#64748B' }}>
                <th style={{ padding: '0.75rem 1rem', fontWeight: 700 }}>Subcategory & Product Image</th>
                <th style={{ padding: '0.75rem 1rem', fontWeight: 700 }}>Main Category</th>
                <th style={{ padding: '0.75rem 1rem', fontWeight: 700 }}>Parent Department</th>
                <th style={{ padding: '0.75rem 0.85rem', fontWeight: 700, textAlign: 'center' }}>Matching SKUs</th>
                <th style={{ padding: '0.75rem 1rem', fontWeight: 700 }}>Status</th>
                <th style={{ padding: '0.75rem 1rem', fontWeight: 700, textAlign: 'center' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredSubs.map((sub, idx) => (
                <tr key={sub.id || idx} style={{ borderBottom: `1px solid ${theme.tableBorder}` }}>
                  <td style={{ padding: '0.75rem 1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{ position: 'relative', width: '42px', height: '42px', borderRadius: '8px', overflow: 'hidden', border: '1px solid #E2E8F0', flexShrink: 0 }}>
                        <img src={sub.image} alt={sub.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      </div>
                      <div>
                        <div style={{ fontWeight: 800, color: theme.textDark, fontSize: '0.85rem' }}>{sub.name}</div>
                        <div style={{ fontSize: '0.7rem', color: '#94A3B8' }}>Verified specification</div>
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: '0.75rem 1rem' }}>
                    <span style={{ backgroundColor: '#EFF6FF', color: theme.primaryBlue, fontWeight: 700, padding: '3px 8px', borderRadius: '6px' }}>
                      {sub.categoryName}
                    </span>
                  </td>
                  <td style={{ padding: '0.75rem 1rem', color: '#475569', fontWeight: 600 }}>
                    {sub.sectionName}
                  </td>
                  <td style={{ padding: '0.75rem 0.85rem', textAlign: 'center', fontWeight: 700, color: '#334155' }}>
                    {sub.prodCount} items
                  </td>
                  <td style={{ padding: '0.75rem 1rem' }}>
                    <span style={{ padding: '2px 8px', borderRadius: '10px', backgroundColor: '#ECFDF5', color: '#10B981', fontWeight: 700, fontSize: '0.72rem' }}>
                      Active
                    </span>
                  </td>
                  <td style={{ padding: '0.75rem 1rem', textAlign: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                      <button
                        type="button"
                        onClick={() => {
                          setModalFormData({
                            subName: sub.name,
                            oldName: sub.name,
                            name: sub.name,
                            categoryId: sub.categoryId || sub.categorySlug,
                            slug: sub.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                            image: sub.image || '',
                            order: sub.order !== undefined ? sub.order : idx,
                            isActive: sub.isActive !== false,
                          });
                          setActiveModal('edit-sub-category');
                        }}
                        style={{
                          padding: '4px 10px',
                          backgroundColor: '#EEF2FF',
                          border: '1px solid #C7D2FE',
                          borderRadius: '6px',
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          color: '#4F46E5',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                          transition: 'all 0.15s ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = '#4F46E5';
                          e.currentTarget.style.color = '#FFFFFF';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = '#EEF2FF';
                          e.currentTarget.style.color = '#4F46E5';
                        }}
                        title="Edit subcategory"
                      >
                        <Edit2 size={12} /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Delete subcategory "${sub.name}" from ${sub.categoryName}?`)) {
                            deleteSubCategory(sub.categoryId || sub.categorySlug, sub.name);
                          }
                        }}
                        style={{
                          padding: '4px 6px',
                          backgroundColor: '#FEF2F2',
                          border: '1px solid #FCA5A5',
                          borderRadius: '6px',
                          color: '#EF4444',
                          cursor: 'pointer',
                        }}
                        title="Delete subcategory"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // 2. DASHBOARD VIEW (Analytics & KPI Cards)
  // -------------------------------------------------------------
  function renderDashboardView() {
    // Real collection figures, computed live from the orders synced from MongoDB.
    // A cancelled order was never actually collected, so it is excluded everywhere here.
    const isCancelled = (o) => o.statusCode === 'cancelled' || String(o.status || '').toLowerCase() === 'cancelled';
    const orderDate = (o) => {
      const d = new Date(o.createdAt || o.date || 0);
      return Number.isNaN(d.getTime()) ? null : d;
    };
    const collectedOrders = orders.filter((o) => !isCancelled(o));
    const revenueOf = (list) => list.reduce((acc, o) => acc + (o.grandTotal || o.total || 0), 0);

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const dayOfWeek = now.getDay(); // 0 = Sunday
    const startOfWeek = new Date(startOfToday);
    startOfWeek.setDate(startOfToday.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1)); // Monday start
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastWeek = new Date(startOfWeek);
    startOfLastWeek.setDate(startOfWeek.getDate() - 7);

    const inRange = (from, to = now) => collectedOrders.filter((o) => {
      const d = orderDate(o);
      return d && d >= from && d < to;
    });

    const todayOrders = inRange(startOfToday);
    const weekOrders = inRange(startOfWeek);
    const monthOrders = inRange(startOfMonth);
    const lastWeekOrders = inRange(startOfLastWeek, startOfWeek);

    const todayCollection = revenueOf(todayOrders);
    const weekCollection = revenueOf(weekOrders);
    const monthCollection = revenueOf(monthOrders);
    const totalCollection = revenueOf(collectedOrders);
    const lastWeekCollection = revenueOf(lastWeekOrders);

    // Real week-over-week change, only shown when there is a previous week to compare against.
    const weekChangePercent = lastWeekCollection > 0
      ? Math.round(((weekCollection - lastWeekCollection) / lastWeekCollection) * 1000) / 10
      : null;

    const totalRev = totalCollection;
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div>
          <div style={{ fontSize: '0.78rem', color: theme.textMuted, marginBottom: '0.2rem' }}>
            <span>Home</span> › <span style={{ color: theme.primaryBlue, fontWeight: 600 }}>Dashboard & Analytics</span>
          </div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: theme.textDark, margin: '2px 0' }}>
            Executive Dashboard
          </h1>
          <p style={{ color: theme.textMuted, fontSize: '0.85rem', margin: 0 }}>
            Real-time sales velocity, logistics fleet metrics, and technician fulfillment telemetry.
          </p>
        </div>

        {/* Top KPI Cards */}
        <div className="admin-kpi-grid">
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', border: `1px solid ${theme.cardBorder}`, padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '14px', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
            <div style={{ width: '46px', height: '46px', borderRadius: '12px', backgroundColor: '#ECFDF5', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#10B981', flexShrink: 0 }}>
              <DollarSign size={22} />
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: theme.textMuted }}>Total Material Revenue</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, color: theme.textDark, lineHeight: 1.2 }}>₹{totalRev.toLocaleString('en-IN')}</div>
              <div style={{ fontSize: '0.72rem', color: weekChangePercent === null ? theme.textMuted : weekChangePercent >= 0 ? '#10B981' : '#EF4444', fontWeight: 700, marginTop: '2px' }}>
                {weekChangePercent === null
                  ? `${collectedOrders.length} orders all-time`
                  : `${weekChangePercent >= 0 ? '↑ +' : '↓ '}${weekChangePercent}% vs last week`}
              </div>
            </div>
          </div>

          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', border: `1px solid ${theme.cardBorder}`, padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '14px', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
            <div style={{ width: '46px', height: '46px', borderRadius: '12px', backgroundColor: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: theme.primaryBlue, flexShrink: 0 }}>
              <Truck size={22} />
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: theme.textMuted }}>Total Orders</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, color: theme.textDark, lineHeight: 1.2 }}>{orders.length} Orders</div>
              <div style={{ fontSize: '0.72rem', color: '#0066FF', fontWeight: 700, marginTop: '2px' }}>{monthOrders.length} placed this month</div>
            </div>
          </div>

          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', border: `1px solid ${theme.cardBorder}`, padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '14px', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
            <div style={{ width: '46px', height: '46px', borderRadius: '12px', backgroundColor: '#FFF7ED', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FF6B00', flexShrink: 0 }}>
              <Wrench size={22} />
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: theme.textMuted }}>Active Mistris</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, color: theme.textDark, lineHeight: 1.2 }}>{mistris.filter(m => m.isAvailable).length} Available</div>
              <div style={{ fontSize: '0.72rem', color: '#FF6B00', fontWeight: 700, marginTop: '2px' }}>100% verified & insured</div>
            </div>
          </div>

          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', border: `1px solid ${theme.cardBorder}`, padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '14px', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
            <div style={{ width: '46px', height: '46px', borderRadius: '12px', backgroundColor: '#F5F3FF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#7C3AED', flexShrink: 0 }}>
              <Users size={22} />
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: theme.textMuted }}>Registered Customers</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, color: theme.textDark, lineHeight: 1.2 }}>{usersList.length} Accounts</div>
              <div style={{ fontSize: '0.72rem', color: '#7C3AED', fontWeight: 700, marginTop: '2px' }}>Active accounts</div>
            </div>
          </div>
        </div>

        {/* Collection Overview: Today / This Week / This Month / All-Time, computed live from real orders */}
        <div>
          <h3 style={{ fontSize: '0.95rem', fontWeight: 800, color: theme.textDark, margin: '0 0 0.75rem 0' }}>
            Collection Overview
          </h3>
          <div className="admin-kpi-grid">
            {[
              { label: 'Today’s Collection', revenue: todayCollection, count: todayOrders.length, color: '#10B981', bg: '#ECFDF5' },
              { label: 'This Week', revenue: weekCollection, count: weekOrders.length, color: '#0066FF', bg: '#EFF6FF' },
              { label: 'This Month', revenue: monthCollection, count: monthOrders.length, color: '#FF6B00', bg: '#FFF7ED' },
              { label: 'Total Collection', revenue: totalCollection, count: collectedOrders.length, color: '#7C3AED', bg: '#F5F3FF' },
            ].map((card) => (
              <div
                key={card.label}
                style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', border: `1px solid ${theme.cardBorder}`, padding: '1.1rem 1.25rem', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: card.color }} />
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: theme.textMuted }}>{card.label}</span>
                </div>
                <div style={{ fontSize: '1.3rem', fontWeight: 800, color: theme.textDark, lineHeight: 1.2 }}>
                  ₹{card.revenue.toLocaleString('en-IN')}
                </div>
                <div style={{ fontSize: '0.72rem', color: card.color, fontWeight: 700, marginTop: '2px' }}>
                  {card.count} order{card.count === 1 ? '' : 's'}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Launch & Recent Orders */}
        <div className="admin-dashboard-grid">
          {/* Left Column: Recent Dispatch Queue */}
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', border: `1px solid ${theme.cardBorder}`, padding: '1.25rem', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: theme.textDark, margin: 0 }}>Recent Dispatch Queue</h3>
              <button onClick={() => handleTabChange('orders')} style={{ color: theme.primaryBlue, fontWeight: 700, fontSize: '0.78rem', background: 'none', border: 'none', cursor: 'pointer' }}>View All →</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {orders.length === 0 ? (
                <div style={{ padding: '2rem 1rem', textAlign: 'center', color: theme.textMuted, fontSize: '0.85rem' }}>
                  No orders placed yet. Real-time dispatches will appear here.
                </div>
              ) : (
                orders.slice(0, 5).map((o) => (
                  <div key={o.id} className="admin-dispatch-item" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem 0.9rem', backgroundColor: '#F8FAFC', borderRadius: '10px', border: '1px solid #E2E8F0', gap: '12px', transition: 'all 0.15s ease' }}>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontWeight: 800, color: theme.textDark, fontSize: '0.88rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {o.orderNumber || o.id}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: theme.textMuted, marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {o.shippingAddress?.fullName || o.customerName || 'Customer'} • {o.items?.length || 1} items
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '3px' }}>
                      <div style={{ fontWeight: 800, color: '#10B981', fontSize: '0.88rem' }}>₹{(o.grandTotal || o.total || 0).toLocaleString('en-IN')}</div>
                      <span style={{ fontSize: '0.68rem', fontWeight: 700, color: theme.primaryBlue, backgroundColor: '#EFF6FF', padding: '2px 8px', borderRadius: '10px', border: '1px solid #DBEAFE', whiteSpace: 'nowrap' }}>
                        {o.status || 'Confirmed'}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Right Column: Quick Actions */}
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', border: `1px solid ${theme.cardBorder}`, padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: theme.textDark, margin: 0 }}>Quick Actions</h3>
            <button className="admin-action-btn" onClick={() => handleTabChange('products')} style={{ padding: '0.75rem 0.9rem', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', color: theme.textDark, fontWeight: 700, fontSize: '0.82rem', textAlign: 'left', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px', width: '100%', transition: 'all 0.15s ease' }}>
              <div style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Package size={16} color={theme.primaryBlue} />
              </div>
              <span style={{ flex: 1 }}>+ Manage Products & Stock</span>
            </button>
            <button className="admin-action-btn" onClick={() => handleTabChange('categories')} style={{ padding: '0.75rem 0.9rem', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', color: theme.textDark, fontWeight: 700, fontSize: '0.82rem', textAlign: 'left', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px', width: '100%', transition: 'all 0.15s ease' }}>
              <div style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: '#F5F3FF', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Layers size={16} color="#7C3AED" />
              </div>
              <span style={{ flex: 1 }}>+ Edit Categories & Sections</span>
            </button>
            <button className="admin-action-btn" onClick={() => handleTabChange('coupons')} style={{ padding: '0.75rem 0.9rem', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', color: theme.textDark, fontWeight: 700, fontSize: '0.82rem', textAlign: 'left', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px', width: '100%', transition: 'all 0.15s ease' }}>
              <div style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: '#FFF7ED', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Tag size={16} color="#FF6B00" />
              </div>
              <span style={{ flex: 1 }}>+ Create Promo Code</span>
            </button>
            <button className="admin-action-btn" onClick={() => handleTabChange('quotations')} style={{ padding: '0.75rem 0.9rem', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', color: theme.textDark, fontWeight: 700, fontSize: '0.82rem', textAlign: 'left', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px', width: '100%', transition: 'all 0.15s ease' }}>
              <div style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: '#ECFDF5', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <MessageSquareQuote size={16} color="#10B981" />
              </div>
              <span style={{ flex: 1 }}>+ Review Project BOQ Quotes</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // 3. PRODUCTS VIEW (Master Product Catalog matching Image 1)
  // -------------------------------------------------------------
  function renderProductsView() {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {/* Top Header Row with Title, Live Badge, Subtitle & Action Buttons */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '0.2rem' }}>
              <h1 style={{ fontSize: '1.65rem', fontWeight: 900, color: '#0F172A', margin: 0, letterSpacing: '-0.02em' }}>
                Product List
              </h1>
              <span style={{
                fontSize: '0.65rem',
                fontWeight: 800,
                letterSpacing: '0.05em',
                padding: '2px 8px',
                borderRadius: '12px',
                backgroundColor: '#ECFDF5',
                color: '#10B981',
                border: '1px solid #A7F3D0',
              }}>
                LIVE
              </span>
            </div>
            <p style={{ color: '#64748B', fontSize: '0.85rem', margin: 0 }}>
              Track your items, prices, and how many are left in stock.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {/* Refresh Button */}
            <button
              type="button"
              onClick={() => {
                setIsRefreshingProducts(true);
                setTimeout(() => {
                  setIsRefreshingProducts(false);
                  addToast('Product catalog synchronized with live inventory', 'info');
                }, 400);
              }}
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                backgroundColor: '#FFFFFF',
                border: '1px solid #E2E8F0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#475569',
                cursor: 'pointer',
                boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
                transition: 'all 0.15s ease',
              }}
              title="Refresh Catalog"
            >
              <RefreshCw size={17} style={{ animation: isRefreshingProducts ? 'spin 0.6s linear infinite' : 'none' }} />
            </button>

            {/* + ADD MASTER PRODUCT Button */}
            <button
              type="button"
              onClick={handleOpenAddProduct}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '0.65rem 1.25rem',
                backgroundColor: '#0F172A',
                color: '#FFFFFF',
                borderRadius: '10px',
                border: 'none',
                fontWeight: 800,
                fontSize: '0.82rem',
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(15, 23, 42, 0.25)',
                transition: 'all 0.15s ease',
              }}
            >
              <Plus size={16} /> + ADD MASTER PRODUCT
            </button>
          </div>
        </div>

        {/* Switcher Navigation Tabs */}
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          backgroundColor: '#FFFFFF',
          padding: '4px 6px',
          borderRadius: '12px',
          border: '1px solid #E2E8F0',
          width: 'fit-content',
          maxWidth: '100%',
          overflowX: 'auto',
        }}>
          <button
            onClick={() => setProductCatalogTab('master')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '0.45rem 1rem',
              borderRadius: '9px',
              border: 'none',
              backgroundColor: productCatalogTab === 'master' ? '#EFF6FF' : 'transparent',
              color: productCatalogTab === 'master' ? theme.primaryBlue : '#64748B',
              fontWeight: 800,
              fontSize: '0.8rem',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              whiteSpace: 'nowrap',
              flexShrink: 0,
            }}
          >
            <CheckCircle size={14} color={productCatalogTab === 'master' ? theme.primaryBlue : '#94A3B8'} />
            <span>MASTER CATALOG</span>
            <span style={{
              fontSize: '0.65rem',
              fontWeight: 800,
              padding: '1px 6px',
              borderRadius: '6px',
              backgroundColor: '#DBEAFE',
              color: theme.primaryBlue,
            }}>
              LIVE APP
            </span>
          </button>

          <button
            onClick={() => setProductCatalogTab('seller')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '0.45rem 1rem',
              borderRadius: '9px',
              border: 'none',
              backgroundColor: productCatalogTab === 'seller' ? '#EFF6FF' : 'transparent',
              color: productCatalogTab === 'seller' ? theme.primaryBlue : '#64748B',
              fontWeight: 800,
              fontSize: '0.8rem',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              whiteSpace: 'nowrap',
              flexShrink: 0,
            }}
          >
            <Store size={14} color={productCatalogTab === 'seller' ? theme.primaryBlue : '#94A3B8'} />
            <span>SELLER INVENTORY</span>
          </button>

          <button
            onClick={() => setProductCatalogTab('alerts')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '0.45rem 1rem',
              borderRadius: '9px',
              border: 'none',
              backgroundColor: productCatalogTab === 'alerts' ? '#FFF1F2' : 'transparent',
              color: productCatalogTab === 'alerts' ? '#E11D48' : '#64748B',
              fontWeight: 800,
              fontSize: '0.8rem',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              whiteSpace: 'nowrap',
              flexShrink: 0,
            }}
          >
            <AlertTriangle size={14} color={productCatalogTab === 'alerts' ? '#E11D48' : '#94A3B8'} />
            <span>LOW STOCK ALERTS</span>
            {(productStats.low + productStats.out) > 0 && (
              <span style={{
                fontSize: '0.65rem',
                fontWeight: 800,
                padding: '1px 6px',
                borderRadius: '6px',
                backgroundColor: '#FFE4E6',
                color: '#E11D48',
              }}>
                {productStats.low + productStats.out}
              </span>
            )}
          </button>
        </div>

        {/* 4 Summary / KPI Stat Cards */}
        <div className="admin-products-stats-grid">
          {/* Card 1: All Items */}
          <div
            onClick={() => setProductStockFilter('All')}
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '14px',
              border: productStockFilter === 'All' ? '2px solid #F87171' : '1px solid #E2E8F0',
              padding: '1.25rem',
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
              cursor: 'pointer',
              boxShadow: productStockFilter === 'All' ? '0 4px 12px rgba(248, 113, 113, 0.15)' : '0 1px 3px rgba(0,0,0,0.04)',
              transition: 'all 0.15s ease',
            }}
          >
            <div style={{
              width: '44px',
              height: '44px',
              borderRadius: '10px',
              backgroundColor: '#F5F3FF',
              color: '#7C3AED',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}>
              <Package size={22} />
            </div>
            <div>
              <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#64748B' }}>All Items</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0F172A', lineHeight: 1.15 }}>
                {productStats.all}
              </div>
            </div>
          </div>

          {/* Card 2: Active Items */}
          <div
            onClick={() => setProductStockFilter('inStock')}
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '14px',
              border: productStockFilter === 'inStock' ? '2px solid #10B981' : '1px solid #E2E8F0',
              padding: '1.25rem',
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
              cursor: 'pointer',
              boxShadow: productStockFilter === 'inStock' ? '0 4px 12px rgba(16, 185, 129, 0.15)' : '0 1px 3px rgba(0,0,0,0.04)',
              transition: 'all 0.15s ease',
            }}
          >
            <div style={{
              width: '44px',
              height: '44px',
              borderRadius: '10px',
              backgroundColor: '#ECFDF5',
              color: '#10B981',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}>
              <CheckCircle size={22} />
            </div>
            <div>
              <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#64748B' }}>Active Items</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0F172A', lineHeight: 1.15 }}>
                {productStats.active}
              </div>
            </div>
          </div>

          {/* Card 3: Low Stock */}
          <div
            onClick={() => setProductStockFilter('lowStock')}
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '14px',
              border: productStockFilter === 'lowStock' ? '2px solid #F59E0B' : '1px solid #E2E8F0',
              padding: '1.25rem',
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
              cursor: 'pointer',
              boxShadow: productStockFilter === 'lowStock' ? '0 4px 12px rgba(245, 158, 11, 0.15)' : '0 1px 3px rgba(0,0,0,0.04)',
              transition: 'all 0.15s ease',
            }}
          >
            <div style={{
              width: '44px',
              height: '44px',
              borderRadius: '10px',
              backgroundColor: '#FFFBEB',
              color: '#D97706',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}>
              <AlertTriangle size={22} />
            </div>
            <div>
              <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#64748B' }}>Low Stock</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0F172A', lineHeight: 1.15 }}>
                {productStats.low}
              </div>
            </div>
          </div>

          {/* Card 4: Out of Stock */}
          <div
            onClick={() => setProductStockFilter('outOfStock')}
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '14px',
              border: productStockFilter === 'outOfStock' ? '2px solid #EF4444' : '1px solid #E2E8F0',
              padding: '1.25rem',
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
              cursor: 'pointer',
              boxShadow: productStockFilter === 'outOfStock' ? '0 4px 12px rgba(239, 68, 68, 0.15)' : '0 1px 3px rgba(0,0,0,0.04)',
              transition: 'all 0.15s ease',
            }}
          >
            <div style={{
              width: '44px',
              height: '44px',
              borderRadius: '10px',
              backgroundColor: '#FEF2F2',
              color: '#EF4444',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}>
              <Package size={22} />
            </div>
            <div>
              <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#64748B' }}>Out of Stock</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0F172A', lineHeight: 1.15 }}>
                {productStats.out}
              </div>
            </div>
          </div>
        </div>

        {/* Search, Filter & Quick Options Strip */}
        <div className="admin-products-filter-bar" style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '14px',
          border: '1px solid #E2E8F0',
          padding: '0.85rem 1.25rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.85rem',
          boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
        }}>
          {/* Search Box */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            backgroundColor: '#F8FAFC',
            border: '1px solid #E2E8F0',
            borderRadius: '10px',
            padding: '0.55rem 0.85rem',
            gap: '10px',
            minWidth: '260px',
            flex: 1,
            maxWidth: '380px',
          }}>
            <Search size={16} color="#94A3B8" />
            <input
              type="text"
              placeholder="Search by name or brand..."
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
              style={{
                background: 'transparent',
                border: 'none',
                outline: 'none',
                fontSize: '0.85rem',
                color: '#0F172A',
                width: '100%',
              }}
            />
            {productSearch && (
              <X
                size={15}
                color="#94A3B8"
                style={{ cursor: 'pointer' }}
                onClick={() => setProductSearch('')}
              />
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            {/* Category Dropdown */}
            <select
              value={productCategoryFilter}
              onChange={(e) => setProductCategoryFilter(e.target.value)}
              style={{
                padding: '0.55rem 0.85rem',
                borderRadius: '10px',
                border: '1px solid #E2E8F0',
                backgroundColor: '#FFFFFF',
                fontSize: '0.82rem',
                fontWeight: 600,
                color: '#334155',
                cursor: 'pointer',
                outline: 'none',
              }}
            >
              <option value="All">All Categories</option>
              {categories.map((c) => (
                <option key={c.id || c.slug} value={c.name}>{c.name}</option>
              ))}
            </select>

            {/* Parent Section Filter */}
            <select
              value={productSectionFilter}
              onChange={(e) => setProductSectionFilter(e.target.value)}
              style={{
                padding: '0.55rem 0.85rem',
                borderRadius: '10px',
                border: '1px solid #E2E8F0',
                backgroundColor: '#FFFFFF',
                fontSize: '0.82rem',
                fontWeight: 600,
                color: '#334155',
                cursor: 'pointer',
                outline: 'none',
              }}
            >
              <option value="All">All Parent Departments</option>
              {categorySections.map((s) => (
                <option key={s.id} value={s.title || s.name}>{s.title || s.name}</option>
              ))}
            </select>

            {/* Show All / Reset Filters */}
            <button
              type="button"
              onClick={() => {
                setProductSearch('');
                setProductCategoryFilter('All');
                setProductSectionFilter('All');
                setProductStockFilter('All');
                setProductCatalogTab('master');
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '0.55rem 0.95rem',
                borderRadius: '10px',
                border: '1px solid #E2E8F0',
                backgroundColor: (productSearch || productCategoryFilter !== 'All' || productSectionFilter !== 'All' || productStockFilter !== 'All') ? '#EFF6FF' : '#FFFFFF',
                color: (productSearch || productCategoryFilter !== 'All' || productSectionFilter !== 'All' || productStockFilter !== 'All') ? theme.primaryBlue : '#475569',
                fontSize: '0.8rem',
                fontWeight: 700,
                cursor: 'pointer',
                letterSpacing: '0.04em',
              }}
            >
              <Filter size={14} /> SHOW ALL
            </button>
          </div>
        </div>

        {/* Master Catalog Products Table */}
        <div style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '14px',
          border: '1px solid #E2E8F0',
          overflow: 'hidden',
          boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
        }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.82rem' }}>
              <thead>
                <tr style={{ backgroundColor: '#F8FAFC', borderBottom: '1px solid #E2E8F0', color: '#64748B' }}>
                  <th style={{ padding: '0.85rem 1rem', fontWeight: 800, fontSize: '0.72rem', letterSpacing: '0.04em', textTransform: 'uppercase' }}>PRODUCT</th>
                  <th style={{ padding: '0.85rem 1rem', fontWeight: 800, fontSize: '0.72rem', letterSpacing: '0.04em', textTransform: 'uppercase' }}>SELLER</th>
                  <th style={{ padding: '0.85rem 1rem', fontWeight: 800, fontSize: '0.72rem', letterSpacing: '0.04em', textTransform: 'uppercase' }}>VARIANT</th>
                  <th style={{ padding: '0.85rem 1rem', fontWeight: 800, fontSize: '0.72rem', letterSpacing: '0.04em', textTransform: 'uppercase' }}>CATEGORY</th>
                  <th style={{ padding: '0.85rem 1rem', fontWeight: 800, fontSize: '0.72rem', letterSpacing: '0.04em', textTransform: 'uppercase' }}>CUSTOMER PRICE</th>
                  <th style={{ padding: '0.85rem 1rem', fontWeight: 800, fontSize: '0.72rem', letterSpacing: '0.04em', textTransform: 'uppercase', color: '#059669' }}>HUB MARGIN</th>
                  <th style={{ padding: '0.85rem 1rem', fontWeight: 800, fontSize: '0.72rem', letterSpacing: '0.04em', textTransform: 'uppercase' }}>STOCK</th>
                  <th style={{ padding: '0.85rem 1rem', fontWeight: 800, fontSize: '0.72rem', letterSpacing: '0.04em', textTransform: 'uppercase', textAlign: 'center' }}>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((p) => {
                  return (
                    <tr
                      key={p.id}
                      style={{
                        borderBottom: '1px solid #F1F5F9',
                        transition: 'background-color 0.15s ease',
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#FAFCFE'}
                      onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                    >
                      {/* 1. PRODUCT (Thumbnail + Title + Spec) */}
                      <td style={{ padding: '0.85rem 1rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <div style={{
                            position: 'relative',
                            width: '46px',
                            height: '46px',
                            borderRadius: '10px',
                            overflow: 'hidden',
                            backgroundColor: '#F1F5F9',
                            border: '1px solid #E2E8F0',
                            flexShrink: 0,
                          }}>
                            <img
                              src={p.image || 'https://images.unsplash.com/photo-1590069261209-f8e9b8642343?auto=format&fit=crop&q=80&w=200'}
                              alt={p.name}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                          </div>
                          <div>
                            <div style={{ fontWeight: 800, color: '#0F172A', fontSize: '0.85rem', lineHeight: 1.3, maxWidth: '240px' }}>
                              {p.name}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '2px' }}>
                              {p.brand} • {p.unit || 'Standard Unit'}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* 2. SELLER (• Hub Catalog) */}
                      <td style={{ padding: '0.85rem 1rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: theme.primaryBlue, display: 'inline-block' }} />
                          <span style={{ fontWeight: 700, color: '#334155', fontSize: '0.8rem' }}>
                            {p.seller || 'Hub Catalog'}
                          </span>
                        </div>
                      </td>

                      {/* 3. VARIANT */}
                      <td style={{ padding: '0.85rem 1rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <div style={{ color: '#7C3AED' }}>
                            <FileText size={15} />
                          </div>
                          <div>
                            <div style={{ fontWeight: 800, color: '#7C3AED', fontSize: '0.78rem' }}>
                              {p.optionsCount ? `${p.optionsCount} Options` : '1 Variant'}
                            </div>
                            <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>
                              ₹{p.price?.toLocaleString('en-IN')}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* 4. CATEGORY */}
                      <td style={{ padding: '0.85rem 1rem' }}>
                        <div>
                          <span style={{
                            display: 'inline-block',
                            backgroundColor: '#F1F5F9',
                            color: '#334155',
                            fontWeight: 700,
                            padding: '3px 9px',
                            borderRadius: '6px',
                            fontSize: '0.75rem',
                          }}>
                            {p.category}
                          </span>
                          <div style={{ fontSize: '0.7rem', color: '#94A3B8', marginTop: '3px' }}>
                            {p.subcategory || p.section || 'General'}
                          </div>
                        </div>
                      </td>

                      {/* 5. CUSTOMER PRICE */}
                      <td style={{ padding: '0.85rem 1rem' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ fontSize: '0.72rem', color: '#94A3B8', textDecoration: 'line-through' }}>
                              ₹{p.mrp?.toLocaleString('en-IN')}
                            </span>
                            <span style={{ fontSize: '0.9rem', fontWeight: 800, color: '#10B981' }}>
                              ₹{p.price?.toLocaleString('en-IN')}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* 6. HUB MARGIN */}
                      <td style={{ padding: '0.85rem 1rem' }}>
                        <div style={{
                          display: 'inline-flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          padding: '4px 10px',
                          borderRadius: '8px',
                          backgroundColor: '#ECFDF5',
                          border: '1px solid #D1FAE5',
                        }}>
                          <span style={{ fontWeight: 800, color: '#059669', fontSize: '0.78rem' }}>
                            ₹{p.marginAmount?.toLocaleString('en-IN') || '45'}
                          </span>
                          <span style={{ fontSize: '0.65rem', color: '#059669', fontWeight: 700 }}>
                            {p.marginPercent || 10}% margin
                          </span>
                        </div>
                      </td>

                      {/* 7. STOCK (Clean Stock Number) */}
                      <td style={{ padding: '0.85rem 1rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span
                            style={{
                              padding: '4px 10px',
                              borderRadius: '6px',
                              backgroundColor: p.isOutOfStock ? '#FEF2F2' : (p.isLowStock ? '#FFFBEB' : '#ECFDF5'),
                              color: p.isOutOfStock ? '#DC2626' : (p.isLowStock ? '#D97706' : '#059669'),
                              fontSize: '0.82rem',
                              fontWeight: 800,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '5px',
                            }}
                          >
                            <span
                              style={{
                                width: '6px',
                                height: '6px',
                                borderRadius: '50%',
                                backgroundColor: p.isOutOfStock ? '#EF4444' : (p.isLowStock ? '#F59E0B' : '#10B981'),
                              }}
                            />
                            <span>{typeof p.stock === 'number' ? p.stock.toLocaleString('en-IN') : (p.stockCount || 0)}</span>
                            <span style={{ fontSize: '0.72rem', opacity: 0.85 }}>{p.unit || 'Units'}</span>
                          </span>
                        </div>
                      </td>

                      {/* 8. ACTIONS */}
                      <td style={{ padding: '0.85rem 1rem', textAlign: 'center', position: 'relative' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                          <button
                            type="button"
                            onClick={() => handleOpenEditProduct(p)}
                            style={{
                              padding: '5px 10px',
                              backgroundColor: '#F8FAFC',
                              border: '1px solid #E2E8F0',
                              borderRadius: '6px',
                              color: '#334155',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                            }}
                          >
                            <Edit2 size={12} color={theme.primaryBlue} /> Edit
                          </button>

                          <button
                            type="button"
                            onClick={() => toggleProductStock(p.id)}
                            style={{
                              padding: '5px 8px',
                              backgroundColor: p.inStock ? '#ECFDF5' : '#FEF2F2',
                              border: p.inStock ? '1px solid #A7F3D0' : '1px solid #FECACA',
                              borderRadius: '6px',
                              color: p.inStock ? '#059669' : '#DC2626',
                              fontSize: '0.72rem',
                              fontWeight: 800,
                              cursor: 'pointer',
                            }}
                            title="Toggle Stock Availability"
                          >
                            {p.inStock ? 'In Stock' : 'Out'}
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Delete product "${p.name}"?`)) {
                                deleteProduct(p.id);
                                addToast(`Product "${p.name}" deleted`, 'info');
                              }
                            }}
                            style={{
                              padding: '5px 7px',
                              backgroundColor: '#FEF2F2',
                              border: '1px solid #FCA5A5',
                              borderRadius: '6px',
                              color: '#EF4444',
                              cursor: 'pointer',
                            }}
                            title="Delete SKU"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {filteredProducts.length === 0 && (
                  <tr>
                    <td colSpan={8} style={{ padding: '2.5rem', textAlign: 'center', color: '#94A3B8' }}>
                      <Package size={36} style={{ marginBottom: '8px', opacity: 0.5 }} />
                      <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#475569' }}>No products match the selected filters</div>
                      <div style={{ fontSize: '0.78rem', color: '#94A3B8', marginTop: '4px' }}>Try resetting your search query or department filters</div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // 4. BRANDS & ATTRIBUTES
  // -------------------------------------------------------------
  function renderBrandsView() {
    const brandsList = [
      { name: 'UltraTech Cement', logo: 'https://images.unsplash.com/photo-1590069261209-f8e9b8642343?auto=format&fit=crop&q=80&w=200', count: 12, category: 'Cement' },
      { name: 'Tata Tiscon', logo: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&q=80&w=200', count: 8, category: 'Steel' },
      { name: 'Kajaria Ceramics', logo: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&q=80&w=200', count: 18, category: 'Tiling' },
      { name: 'Asian Paints', logo: 'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?auto=format&fit=crop&q=80&w=200', count: 24, category: 'Paints' },
      { name: 'Dr. Fixit', logo: 'https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&q=80&w=200', count: 9, category: 'Waterproofing' },
      { name: 'Pidilite Fevicol', logo: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&q=80&w=200', count: 15, category: 'Adhesives' },
    ];
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: theme.textDark }}>Partner Brands</h1>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
          {brandsList.map((b, i) => (
            <div key={i} style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', border: `1px solid ${theme.cardBorder}`, padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '12px' }}>
              <img src={b.logo} alt={b.name} style={{ width: '48px', height: '48px', borderRadius: '10px', objectFit: 'cover' }} />
              <div>
                <div style={{ fontWeight: 800, color: theme.textDark, fontSize: '0.9rem' }}>{b.name}</div>
                <div style={{ fontSize: '0.75rem', color: theme.textMuted }}>{b.category} • {b.count} Products</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  function renderAttributesView() {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: theme.textDark }}>Material Attributes & Units</h1>
        <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', border: `1px solid ${theme.cardBorder}`, padding: '1.5rem' }}>
          <p style={{ color: theme.textMuted }}>Configure standardized units: Bag (50kg), Metric Tonne (MT), Sq.Ft, Litre, Box, Bundle, Roll.</p>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // 5. ORDERS & LIVE LOGISTICS
  // -------------------------------------------------------------
  // -------------------------------------------------------------
  // 5. ORDERS & LIVE LOGISTICS MANAGEMENT
  // -------------------------------------------------------------
  function renderOrdersView() {
    // Filtered orders list based on tabs and search query
    const filteredOrders = orders.filter((o) => {
      const isOnline =
        o.payment?.method?.toLowerCase().includes('online') ||
        o.payment?.method?.toLowerCase().includes('upi') ||
        o.payment?.method?.toLowerCase().includes('card') ||
        o.payment?.method?.toLowerCase().includes('net banking') ||
        o.paymentMethod?.toLowerCase().includes('online') ||
        o.paymentMethod?.toLowerCase().includes('upi') ||
        o.payment?.status === 'Paid';

      const isCOD =
        o.payment?.method?.toLowerCase().includes('cash') ||
        o.payment?.method?.toLowerCase().includes('site') ||
        o.payment?.method?.toLowerCase().includes('cod') ||
        o.paymentMethod?.toLowerCase().includes('cash');

      if (orderFilterTab === 'online' && !isOnline) return false;
      if (orderFilterTab === 'cash' && !isCOD) return false;
      if (orderFilterTab === 'confirmed' && o.status !== 'Confirmed') return false;
      if (orderFilterTab === 'in_transit' && o.status !== 'Out for Delivery') return false;
      if (orderFilterTab === 'delivered' && o.status !== 'Delivered' && o.status !== 'Delivered & Unloaded') return false;

      if (orderSearchQuery.trim()) {
        const query = orderSearchQuery.toLowerCase();
        const idMatch = (o.id || '').toLowerCase().includes(query) || (o.orderNumber || '').toLowerCase().includes(query);
        const nameMatch = (o.customerName || o.shippingAddress?.fullName || o.shippingAddress?.recipientName || o.siteAddress?.recipientName || '').toLowerCase().includes(query);
        const phoneMatch = (o.customerPhone || o.shippingAddress?.phone || o.siteAddress?.phone || '').includes(query);
        const cityMatch = (o.shippingAddress?.city || o.siteAddress?.city || '').toLowerCase().includes(query);
        return idMatch || nameMatch || phoneMatch || cityMatch;
      }

      return true;
    });

    const onlineOrdersCount = orders.filter(
      (o) =>
        o.payment?.method?.toLowerCase().includes('online') ||
        o.payment?.method?.toLowerCase().includes('upi') ||
        o.payment?.method?.toLowerCase().includes('card') ||
        o.payment?.status === 'Paid'
    ).length;

    const codOrdersCount = orders.filter(
      (o) =>
        o.payment?.method?.toLowerCase().includes('cash') ||
        o.payment?.method?.toLowerCase().includes('site') ||
        o.payment?.method?.toLowerCase().includes('cod') ||
        o.paymentMethod?.toLowerCase().includes('cash')
    ).length;

    const totalRevenue = orders.reduce((acc, o) => acc + (o.grandTotal || o.total || o.summary?.totalAmount || 0), 0);

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {/* Breadcrumb & Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <div style={{ fontSize: '0.78rem', color: theme.textMuted }}>
              Home › Orders › <span style={{ color: theme.primaryBlue, fontWeight: 600 }}>Orders & Requests</span>
            </div>
            <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: theme.textDark, margin: '2px 0' }}>
              Customer Orders & Requests
            </h1>
            <p style={{ color: theme.textMuted, fontSize: '0.85rem' }}>
              Real-time feed of material requests, payment verification (Cash vs Online), and fleet dispatch.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, fontWeight: 700, color: theme.textMuted }}>
              Ring for
              <input aria-label="New order alert ring duration in seconds" type="number" min="5" max="180" step="1" value={siteSettings.newOrderAlertDurationSeconds ?? 30} onChange={(e) => updateSiteSettings({ newOrderAlertDurationSeconds: Math.max(5, Math.min(180, Number(e.target.value) || 5)) })} style={{ width: 72, padding: '8px 7px', borderRadius: 8, border: '1px solid #D0E2F2', color: '#0F172A' }} />
              sec
            </label>
            <button
              onClick={() => playOrderNotificationSound(3)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 14px',
                borderRadius: '8px',
                backgroundColor: '#FFFFFF',
                border: '1px solid #D0E2F2',
                color: theme.primaryBlue,
                fontWeight: 700,
                fontSize: '0.8rem',
                cursor: 'pointer',
              }}
            >
              <span>🔊 Test Order Alert</span>
            </button>
            <button
              onClick={() => {
                const sampleOrderId = `MST-${Math.floor(100000 + Math.random() * 900000)}`;
                const dummyOrder = {
                  id: sampleOrderId,
                  orderNumber: sampleOrderId,
                  customerName: 'Shree Balaji Constructions',
                  customerPhone: '+91 98260 55443',
                  items: [
                    { product: { name: 'UltraTech Super Cement (PPC)', brand: 'UltraTech', unit: 'Bags' }, quantity: 150, price: 380 },
                    { product: { name: 'Jindal Panther 550D TMT Steel 12mm', brand: 'Jindal', unit: 'MT' }, quantity: 2, price: 54000 },
                  ],
                  grandTotal: 165000,
                  total: 165000,
                  payment: { method: 'Online UPI (GPay)', status: 'Paid', transactionId: `TXN-MST-${Date.now()}` },
                  paymentMethod: 'Online UPI (GPay)',
                  paymentStatus: 'Paid',
                  status: 'Confirmed',
                  siteAddress: { title: 'Site Plot 88', recipientName: 'Er. Sandeep Joshi', phone: '+91 98260 55443', addressLine: 'Super Corridor Commercial Hub', city: 'Indore', pincode: '452005' },
                  date: new Date().toISOString().split('T')[0],
                  time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                };
                orders.unshift(dummyOrder);
                addToast(`Simulated new incoming order #${sampleOrderId}!`, 'success');
                playOrderNotificationSound();
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 14px',
                borderRadius: '8px',
                backgroundColor: '#D84A16',
                border: 'none',
                color: '#FFFFFF',
                fontWeight: 800,
                fontSize: '0.8rem',
                cursor: 'pointer',
              }}
            >
              <Plus size={15} />
              <span>Simulate New User Order</span>
            </button>
          </div>
        </div>

        {/* 4 Stats Cards */}
        <div className="admin-orders-stats-grid">
          <div style={{ backgroundColor: '#FFFFFF', padding: '1.25rem', borderRadius: '12px', border: `1px solid ${theme.cardBorder}`, boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: theme.textMuted, textTransform: 'uppercase' }}>Total Material Orders</div>
            <div style={{ fontSize: '1.7rem', fontWeight: 900, color: theme.textDark, marginTop: '4px' }}>{orders.length}</div>
            <div style={{ fontSize: '0.75rem', color: '#10B981', fontWeight: 700, marginTop: '4px' }}>₹{totalRevenue.toLocaleString('en-IN')} Total Value</div>
          </div>

          <div style={{ backgroundColor: '#FFFFFF', padding: '1.25rem', borderRadius: '12px', border: `1px solid ${theme.cardBorder}`, boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#059669', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '5px' }}>
              <CreditCard size={14} />
              <span>Online Paid Orders</span>
            </div>
            <div style={{ fontSize: '1.7rem', fontWeight: 900, color: '#059669', marginTop: '4px' }}>{onlineOrdersCount}</div>
            <div style={{ fontSize: '0.75rem', color: theme.textMuted, marginTop: '4px' }}>Instant Razorpay / UPI Settlement</div>
          </div>

          <div style={{ backgroundColor: '#FFFFFF', padding: '1.25rem', borderRadius: '12px', border: `1px solid ${theme.cardBorder}`, boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#D97706', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '5px' }}>
              <DollarSign size={14} />
              <span>Cash on Site (COD)</span>
            </div>
            <div style={{ fontSize: '1.7rem', fontWeight: 900, color: '#D97706', marginTop: '4px' }}>{codOrdersCount}</div>
            <div style={{ fontSize: '0.75rem', color: theme.textMuted, marginTop: '4px' }}>Pay upon site unloading verification</div>
          </div>

          <div style={{ backgroundColor: '#FFFFFF', padding: '1.25rem', borderRadius: '12px', border: `1px solid ${theme.cardBorder}`, boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#2563EB', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '5px' }}>
              <Truck size={14} />
              <span>Active Dispatches</span>
            </div>
            <div style={{ fontSize: '1.7rem', fontWeight: 900, color: '#2563EB', marginTop: '4px' }}>
              {orders.filter((o) => ['Confirmed', 'Out for Delivery'].includes(o.status)).length}
            </div>
            <div style={{ fontSize: '0.75rem', color: theme.textMuted, marginTop: '4px' }}>GPS tracked fleet vehicles</div>
          </div>
        </div>

        {/* Filter Tabs & Search Row */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '12px',
            border: `1px solid ${theme.cardBorder}`,
            padding: '1rem',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          {/* Tabs */}
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {[
              { id: 'all', label: `All Orders (${orders.length})` },
              { id: 'online', label: `💳 Online Paid (${onlineOrdersCount})` },
              { id: 'cash', label: `💵 Cash / COD (${codOrdersCount})` },
              { id: 'confirmed', label: 'Confirmed' },
              { id: 'in_transit', label: 'Out for Delivery' },
              { id: 'delivered', label: 'Delivered' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setOrderFilterTab(tab.id)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '20px',
                  border: 'none',
                  backgroundColor: orderFilterTab === tab.id ? '#071E3D' : '#F1F5F9',
                  color: orderFilterTab === tab.id ? '#FFFFFF' : '#475467',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div style={{ position: 'relative', minWidth: '260px' }}>
            <Search size={15} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
            <input
              type="text"
              placeholder="Search by Order ID, Customer, Phone..."
              value={orderSearchQuery}
              onChange={(e) => setOrderSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '7px 12px 7px 32px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                fontSize: '0.8rem',
                outline: 'none',
              }}
            />
          </div>
        </div>

        {/* Orders Table */}
        <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', border: `1px solid ${theme.cardBorder}`, overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.82rem' }}>
              <thead>
                <tr style={{ backgroundColor: theme.tableHeaderBg, borderBottom: `1px solid ${theme.sidebarBorder}`, color: '#64748B' }}>
                  <th style={{ padding: '0.85rem 1rem' }}>Order ID & Date</th>
                  <th style={{ padding: '0.85rem 1rem' }}>Customer / Site Location</th>
                  <th style={{ padding: '0.85rem 1rem' }}>Material Items</th>
                  <th style={{ padding: '0.85rem 1rem' }}>Payment Mode & Status</th>
                  <th style={{ padding: '0.85rem 1rem' }}>Total Amount</th>
                  <th style={{ padding: '0.85rem 1rem' }}>Logistics Status</th>
                  <th style={{ padding: '0.85rem 1rem' }}>Driver / Vehicle</th>
                  <th style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.length > 0 ? (
                  filteredOrders.map((o) => {
                    const isOnline =
                      o.payment?.method?.toLowerCase().includes('online') ||
                      o.payment?.method?.toLowerCase().includes('upi') ||
                      o.payment?.method?.toLowerCase().includes('card') ||
                      o.paymentMethod?.toLowerCase().includes('online') ||
                      o.payment?.status === 'Paid';

                    const customerName =
                      o.customerName ||
                      o.shippingAddress?.fullName ||
                      o.shippingAddress?.recipientName ||
                      o.siteAddress?.recipientName ||
                      'Er. Rajesh Malviya';

                    const phone =
                      o.customerPhone ||
                      o.shippingAddress?.phone ||
                      o.siteAddress?.phone ||
                      '+91 98260 11223';

                    const siteCity =
                      o.shippingAddress?.city ||
                      o.siteAddress?.city ||
                      'Indore';

                    const siteAddressLine =
                      o.shippingAddress?.addressLine ||
                      o.siteAddress?.addressLine ||
                      'Plot 42, Super Corridor';

                    const itemsCount =
                      o.items?.reduce((acc, it) => acc + (it.quantity || 1), 0) ||
                      o.items?.length ||
                      2;

                    const grandTotal =
                      o.grandTotal ||
                      o.total ||
                      o.summary?.totalAmount ||
                      0;

                    return (
                      <tr key={o.id} style={{ borderBottom: `1px solid ${theme.tableBorder}` }}>
                        {/* Order ID */}
                        <td style={{ padding: '0.85rem 1rem' }}>
                          <div
                            onClick={() => setSelectedOrderDetailsModal(o)}
                            style={{ fontWeight: 800, color: theme.primaryBlue, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
                          >
                            <span>{o.orderNumber || o.id}</span>
                            <ExternalLink size={12} />
                          </div>
                          <div style={{ fontSize: '0.72rem', color: theme.textMuted, marginTop: '2px' }}>
                            {o.date || 'Today'} • {o.time || '10:30 AM'}
                          </div>
                        </td>

                        {/* Customer / Site */}
                        <td style={{ padding: '0.85rem 1rem' }}>
                          <div style={{ fontWeight: 800, color: theme.textDark }}>{customerName}</div>
                          <div style={{ fontSize: '0.72rem', color: theme.textMuted, display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Phone size={11} />
                            <span>{phone}</span>
                          </div>
                          <div style={{ fontSize: '0.72rem', color: '#475467', marginTop: '2px', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            📍 {siteAddressLine}, {siteCity}
                          </div>
                        </td>

                        {/* Items */}
                        <td style={{ padding: '0.85rem 1rem' }}>
                          <div style={{ fontWeight: 700, color: theme.textDark }}>
                            {itemsCount} Units / Items
                          </div>
                          <div style={{ fontSize: '0.72rem', color: theme.textMuted, maxWidth: '160px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {o.items?.map((it) => it.product?.name || it.name || 'Material Item').join(', ') || 'Building Materials'}
                          </div>
                        </td>

                        {/* Payment Mode */}
                        <td style={{ padding: '0.85rem 1rem' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '3px 8px', borderRadius: '6px', backgroundColor: isOnline ? '#DCFCE7' : '#FEF3C7', color: isOnline ? '#15803D' : '#B45309', fontWeight: 800, fontSize: '0.72rem' }}>
                            {isOnline ? <CreditCard size={12} /> : <DollarSign size={12} />}
                            <span>{isOnline ? 'Online (Paid)' : 'Cash / Pay on Site'}</span>
                          </div>
                          <div style={{ fontSize: '0.68rem', color: theme.textMuted, marginTop: '3px' }}>
                            {o.payment?.method || (isOnline ? 'Razorpay UPI' : 'Cash on Delivery')}
                          </div>
                        </td>

                        {/* Total Amount */}
                        <td style={{ padding: '0.85rem 1rem' }}>
                          <div style={{ fontWeight: 900, color: '#10B981', fontSize: '0.95rem' }}>
                            ₹{grandTotal.toLocaleString('en-IN')}
                          </div>
                          <div style={{ fontSize: '0.68rem', color: '#64748B' }}>GST 18% Included</div>
                        </td>

                        {/* Logistics Status */}
                        <td style={{ padding: '0.85rem 1rem' }}>
                          <select
                            value={o.status || 'Confirmed'}
                            onChange={(e) => {
                              updateOrderStatus(o.id, e.target.value);
                            }}
                            style={{
                              padding: '5px 8px',
                              borderRadius: '6px',
                              border: '1.5px solid #E2E8F0',
                              fontSize: '0.75rem',
                              fontWeight: 800,
                              color:
                                o.status === 'Delivered' || o.status === 'Delivered & Unloaded'
                                  ? '#10B981'
                                  : o.status === 'Cancelled'
                                  ? '#EF4444'
                                  : theme.primaryBlue,
                              backgroundColor: '#FFFFFF',
                              cursor: 'pointer',
                            }}
                          >
                            <option value="Confirmed">Order Confirmed</option>
                            <option value="Out for Delivery">Out for Delivery</option>
                            <option value="Delivered">Order Delivered</option>
                            <option value="Cancelled">Cancelled</option>
                          </select>
                        </td>

                        {/* Driver - one logistics partner, set once in Settings, shown on every order */}
                        <td style={{ padding: '0.85rem 1rem', fontSize: '0.75rem' }}>
                          <div><strong>{siteSettings.defaultDriverName || 'Not set'}</strong></div>
                          <div style={{ color: theme.textMuted }}>{siteSettings.defaultVehicleNumber || '—'}</div>
                        </td>

                        {/* Actions */}
                        <td style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>
                          <div style={{ display: 'flex', gap: '6px', justifyContent: 'center' }}>
                            <button
                              type="button"
                              onClick={() => setSelectedOrderDetailsModal(o)}
                              title="View Full Order Details"
                              style={{
                                padding: '4px 8px',
                                backgroundColor: '#EFF6FF',
                                border: '1px solid #BFDBFE',
                                borderRadius: '6px',
                                color: theme.primaryBlue,
                                fontWeight: 700,
                                fontSize: '0.72rem',
                                cursor: 'pointer',
                              }}
                            >
                              Details
                            </button>
                            <button
                              type="button"
                              onClick={() => navigateTo('order-tracking', { orderId: o.id })}
                              title="Live Fleet Tracking"
                              style={{
                                padding: '4px 8px',
                                backgroundColor: '#F1F5F9',
                                border: '1px solid #E2E8F0',
                                borderRadius: '6px',
                                color: '#475467',
                                fontWeight: 700,
                                fontSize: '0.72rem',
                                cursor: 'pointer',
                              }}
                            >
                              Track
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={8} style={{ padding: '3rem', textAlign: 'center', color: '#94A3B8' }}>
                      <Truck size={36} style={{ margin: '0 auto 8px auto', opacity: 0.5 }} />
                      <div style={{ fontWeight: 700, fontSize: '0.95rem', color: theme.textDark }}>No orders match this filter</div>
                      <div style={{ fontSize: '0.8rem', marginTop: '4px' }}>Try switching tabs or resetting your search term.</div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Order Details Pop-up Modal */}
        {selectedOrderDetailsModal && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(4, 22, 44, 0.75)',
              backdropFilter: 'blur(4px)',
              zIndex: 99999,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1rem',
            }}
          >
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '14px',
                width: '100%',
                maxWidth: '680px',
                maxHeight: '90vh',
                overflowY: 'auto',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              {/* Modal Header */}
              <div
                style={{
                  backgroundColor: '#071E3D',
                  color: '#FFFFFF',
                  padding: '1.25rem 1.5rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.72rem', color: '#94A3B8', textTransform: 'uppercase', fontWeight: 700 }}>
                    Order Details & Tax Invoice
                  </div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 800 }}>
                    {selectedOrderDetailsModal.orderNumber || selectedOrderDetailsModal.id}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedOrderDetailsModal(null)}
                  style={{
                    background: 'rgba(255,255,255,0.15)',
                    border: 'none',
                    borderRadius: '50%',
                    width: '32px',
                    height: '32px',
                    color: '#FFFFFF',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <X size={18} />
                </button>
              </div>

              {/* Modal Body */}
              <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {/* Customer & Delivery Site info */}
                <div className="admin-modal-grid-2" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem', backgroundColor: '#F8FAFC', padding: '1rem', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                  <div>
                    <div style={{ fontSize: '0.75rem', fontWeight: 800, color: theme.primaryBlue, textTransform: 'uppercase' }}>
                      Customer Contact
                    </div>
                    <div style={{ fontWeight: 800, fontSize: '0.95rem', marginTop: '2px' }}>
                      {selectedOrderDetailsModal.customerName || selectedOrderDetailsModal.siteAddress?.recipientName || 'Er. Rajesh Malviya'}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#475467', marginTop: '2px' }}>
                      Phone: {selectedOrderDetailsModal.customerPhone || selectedOrderDetailsModal.siteAddress?.phone || '+91 98260 11223'}
                    </div>
                  </div>

                  <div>
                    <div style={{ fontSize: '0.75rem', fontWeight: 800, color: theme.primaryBlue, textTransform: 'uppercase' }}>
                      Delivery Site Destination
                    </div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 700, marginTop: '2px' }}>
                      {selectedOrderDetailsModal.siteAddress?.title || 'Main Construction Site'}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#475467' }}>
                      {selectedOrderDetailsModal.siteAddress?.addressLine || 'Super Corridor Tech Zone'}, {selectedOrderDetailsModal.siteAddress?.city || 'Indore'} - {selectedOrderDetailsModal.siteAddress?.pincode || '452005'}
                    </div>
                  </div>
                </div>

                {/* Payment & Logistics Status row */}
                <div className="admin-modal-grid-2" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem' }}>
                  <div style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                    <div style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 700 }}>Payment Mode</div>
                    <div style={{ fontWeight: 800, color: '#071E3D', marginTop: '2px' }}>
                      {selectedOrderDetailsModal.payment?.method || selectedOrderDetailsModal.paymentMethod || 'Online UPI'}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: selectedOrderDetailsModal.payment?.status === 'Paid' ? '#10B981' : '#D97706', fontWeight: 700, marginTop: '2px' }}>
                      Status: {selectedOrderDetailsModal.payment?.status || 'Paid'}
                    </div>
                  </div>

                  <div style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                    <div style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 700 }}>Logistics Driver</div>
                    <div style={{ fontWeight: 800, color: '#071E3D', marginTop: '2px' }}>
                      {siteSettings.defaultDriverName || 'Not set'}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '2px' }}>
                      Truck: {siteSettings.defaultVehicleNumber || '—'}
                    </div>
                  </div>
                </div>

                {/* Items List */}
                <div>
                  <div style={{ fontWeight: 800, fontSize: '0.9rem', color: theme.textDark, marginBottom: '8px' }}>
                    Ordered Materials & Items
                  </div>
                  <div style={{ border: '1px solid #E2E8F0', borderRadius: '8px', overflow: 'hidden' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                      <thead>
                        <tr style={{ backgroundColor: '#F8FAFC', borderBottom: '1px solid #E2E8F0', color: '#64748B', textAlign: 'left' }}>
                          <th style={{ padding: '8px 12px' }}>Material</th>
                          <th style={{ padding: '8px 12px', textAlign: 'center' }}>Qty</th>
                          <th style={{ padding: '8px 12px', textAlign: 'right' }}>Price</th>
                          <th style={{ padding: '8px 12px', textAlign: 'right' }}>Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedOrderDetailsModal.items?.map((it, idx) => {
                          const rawQty = it.quantity || 1;
                          const qty = typeof rawQty === 'number' ? rawQty : parseInt(rawQty, 10) || 1;
                          const rawUnit = it.product?.unit || it.unit || '';
                          const unit = (!rawUnit || !isNaN(rawUnit) || rawUnit === '1' || rawUnit === 'Units') ? '' : rawUnit;
                          const price = Number(it.price || it.product?.price || 0);

                          return (
                            <tr key={idx} style={{ borderBottom: '1px solid #F1F5F9' }}>
                              <td style={{ padding: '8px 12px', fontWeight: 700, color: theme.textDark }}>
                                {it.product?.name || it.name || 'Building Material Item'}
                              </td>
                              <td style={{ padding: '8px 12px', textAlign: 'center', fontWeight: 700 }}>
                                {qty}{unit ? ` ${unit}` : ''}
                              </td>
                              <td style={{ padding: '8px 12px', textAlign: 'right' }}>
                                ₹{price.toLocaleString('en-IN')}
                              </td>
                              <td style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 800, color: theme.primaryBlue }}>
                                ₹{(price * qty).toLocaleString('en-IN')}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Total Summary */}
                <div style={{ padding: '12px', backgroundColor: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 800, fontSize: '1rem', color: '#071E3D' }}>Total Invoice Amount:</span>
                  <span style={{ fontWeight: 900, fontSize: '1.35rem', color: '#10B981' }}>
                    ₹{(selectedOrderDetailsModal.grandTotal || selectedOrderDetailsModal.total || 0).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {/* Modal Footer */}
              <div style={{ padding: '1rem 1.5rem', backgroundColor: '#F8FAFC', borderTop: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={() => {
                    printTaxInvoice(selectedOrderDetailsModal, siteSettings);
                  }}
                  className="btn btn-secondary btn-sm"
                  style={{ display: 'flex', gap: '6px', alignItems: 'center' }}
                >
                  <FileText size={14} />
                  <span>Print Tax Invoice & Challan</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedOrderDetailsModal(null)}
                  className="btn btn-primary btn-sm"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    );
  }

  function renderLiveTrackingView() {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: theme.textDark }}>Live Fleet Logistics Telemetry</h1>
        <div style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', border: `1px solid ${theme.cardBorder}`, padding: '1.5rem' }}>
          <p style={{ color: theme.textMuted }}>Interactive GPS fleet dispatch map with 60-minute site arrival guarantee simulation.</p>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // 6. USERS
  // -------------------------------------------------------------
  function renderUsersView(title) {
    const filteredUsers = (usersList || []).filter((u) => {
      const q = userSearchTerm.trim().toLowerCase();
      const matchesQuery =
        !q ||
        (u.name && u.name.toLowerCase().includes(q)) ||
        (u.email && u.email.toLowerCase().includes(q)) ||
        (u.phone && u.phone.includes(q)) ||
        (u.company && u.company.toLowerCase().includes(q)) ||
        (u.city && u.city.toLowerCase().includes(q)) ||
        (u.gstin && u.gstin.toLowerCase().includes(q));

      const matchesStatus =
        userStatusFilter === 'all' ||
        (userStatusFilter === 'Active' && (u.status === 'Active' || !u.status)) ||
        (userStatusFilter === 'Deactivated' && (u.status === 'Deactivated' || u.status === 'Inactive'));

      const matchesRole =
        userRoleFilter === 'all' ||
        (u.role && u.role.toLowerCase() === userRoleFilter.toLowerCase());

      return matchesQuery && matchesStatus && matchesRole;
    });

    const totalAccounts = (usersList || []).length;
    const activeCount = (usersList || []).filter((u) => u.status === 'Active' || !u.status).length;
    const deactivatedCount = (usersList || []).filter((u) => u.status === 'Deactivated' || u.status === 'Inactive').length;
    const contractorCount = (usersList || []).filter((u) => (u.role || '').toLowerCase() === 'contractor' || u.tier).length;

    const formatCustomerAddresses = (customer) => {
      const saved = Array.isArray(customer.addresses) ? customer.addresses : [];
      const addresses = [customer.address, ...saved].filter((address) =>
        address && typeof address === 'object' && Object.values(address).some((value) => String(value || '').trim())
      );
      return addresses.map((address) => [
        address.label,
        address.name,
        address.phone,
        address.street,
        address.address,
        address.line1,
        address.line2,
        address.city,
        address.state,
        address.pincode,
        address.zip,
      ].filter((value) => String(value || '').trim()).join(', ')).join(' | ');
    };
    const csvValue = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;
    const exportCustomers = () => {
      const headers = ['Customer Name', 'Email', 'Phone Number', 'Address'];
      const rows = (usersList || []).map((customer) => [
        customer.name, customer.email, customer.phone, formatCustomerAddresses(customer),
      ]);
      const csv = `\uFEFF${[headers, ...rows].map((row) => row.map(csvValue).join(',')).join('\r\n')}`;
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `mistri-customers-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    };
    const printCustomers = () => {
      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        addToast('Allow pop-ups to print the customer directory.', 'error');
        return;
      }
      const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
      }[char]));
      const field = (label, value) => `<div class="field"><b>${label}</b><span>${escapeHtml(value === undefined || value === null || value === '' ? '-' : value)}</span></div>`;
      const cards = (usersList || []).map((customer) => `
        <article class="customer">
          <h2>${escapeHtml(customer.name || 'Unnamed customer')}</h2>
          <div class="grid">
            ${field('Email', customer.email)}
            ${field('Phone Number', customer.phone)}
            ${field('Address', formatCustomerAddresses(customer))}
          </div>
        </article>`).join('');
      printWindow.document.open();
      printWindow.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Customer Directory</title><style>
        *{box-sizing:border-box}body{font:14px Arial,sans-serif;color:#172033;margin:24px}h1{font-size:22px;margin:0 0 6px}.meta{color:#596579;margin-bottom:18px}.customer{border:1px solid #cbd5e1;border-radius:8px;padding:14px;margin:0 0 12px;break-inside:avoid}.customer h2{font-size:17px;margin:0 0 10px}.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px 16px}.field{min-width:0;overflow-wrap:anywhere}.field b{display:block;font-size:10px;text-transform:uppercase;color:#64748b;margin-bottom:3px}.field span{white-space:pre-wrap}@media print{body{margin:12mm}.customer{break-inside:avoid}}
      </style></head><body><h1>Customer Directory</h1><div class="meta">${usersList.length} accounts - Generated ${escapeHtml(new Date().toLocaleString())}</div>${cards || '<p>No customer accounts found.</p>'}</body></html>`);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => printWindow.print(), 300);
    };

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {/* Top Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: theme.textDark, margin: 0 }}>
              {title} Directory & Customer Accounts
            </h1>
            <p style={{ color: theme.textMuted, fontSize: '0.84rem', margin: '4px 0 0 0' }}>
              Manage registered buyers, contractors, wholesale verification tiers, and access permissions.
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          <button
            type="button"
            onClick={exportCustomers}
            disabled={!usersList.length}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', padding: '0.6rem 0.85rem', backgroundColor: '#FFFFFF', color: '#0F172A', borderRadius: '8px', border: '1px solid #CBD5E1', fontWeight: 700, fontSize: '0.82rem', cursor: usersList.length ? 'pointer' : 'not-allowed', opacity: usersList.length ? 1 : 0.55 }}
          >
            <Download size={15} /> <span>Download CSV</span>
          </button>
          <button
            type="button"
            onClick={printCustomers}
            disabled={!usersList.length}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', padding: '0.6rem 0.85rem', backgroundColor: '#FFFFFF', color: '#0F172A', borderRadius: '8px', border: '1px solid #CBD5E1', fontWeight: 700, fontSize: '0.82rem', cursor: usersList.length ? 'pointer' : 'not-allowed', opacity: usersList.length ? 1 : 0.55 }}
          >
            <Printer size={15} /> <span>Print All</span>
          </button>
          <button
            type="button"
            onClick={handleOpenAddUserModal}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '0.6rem 1.1rem',
              backgroundColor: '#15803D',
              color: '#FFFFFF',
              borderRadius: '8px',
              border: 'none',
              fontWeight: 700,
              fontSize: '0.85rem',
              cursor: 'pointer',
              boxShadow: '0 2px 6px rgba(21, 128, 61, 0.25)',
            }}
          >
            <Plus size={16} />
            <span>Add User / Contractor</span>
          </button>
          </div>
        </div>

        {/* Stats Strip */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '10px', border: `1px solid ${theme.cardBorder}`, padding: '12px 16px' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Total Registered</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: theme.textDark, marginTop: '2px' }}>{totalAccounts}</div>
          </div>
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '10px', border: `1px solid ${theme.cardBorder}`, padding: '12px 16px' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#10B981', textTransform: 'uppercase' }}>Active Accounts</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#10B981', marginTop: '2px' }}>{activeCount}</div>
          </div>
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '10px', border: `1px solid ${theme.cardBorder}`, padding: '12px 16px' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#EF4444', textTransform: 'uppercase' }}>Deactivated</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#EF4444', marginTop: '2px' }}>{deactivatedCount}</div>
          </div>
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '10px', border: `1px solid ${theme.cardBorder}`, padding: '12px 16px' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#3B82F6', textTransform: 'uppercase' }}>Contractors / Tiered</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#3B82F6', marginTop: '2px' }}>{contractorCount}</div>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '12px',
            border: `1px solid ${theme.cardBorder}`,
            padding: '12px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          {/* Search Box */}
          <div style={{ position: 'relative', flex: '1', minWidth: '240px', maxWidth: '380px' }}>
            <Search size={16} color="#94A3B8" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              placeholder="Search by name, phone, email, company, city, GSTIN..."
              value={userSearchTerm}
              onChange={(e) => setUserSearchTerm(e.target.value)}
              style={{
                width: '100%',
                padding: '0.5rem 0.75rem 0.5rem 2.2rem',
                borderRadius: '8px',
                border: '1.5px solid #CBD5E1',
                fontSize: '0.84rem',
                outline: 'none',
                color: '#0F172A',
              }}
            />
          </div>

          {/* Filters */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <select
              value={userStatusFilter}
              onChange={(e) => setUserStatusFilter(e.target.value)}
              style={{
                padding: '0.5rem 0.75rem',
                borderRadius: '8px',
                border: '1.5px solid #CBD5E1',
                fontSize: '0.84rem',
                fontWeight: 600,
                color: '#0F172A',
                backgroundColor: '#FFFFFF',
                cursor: 'pointer',
              }}
            >
              <option value="all">All Statuses</option>
              <option value="Active">Active Only</option>
              <option value="Deactivated">Deactivated Only</option>
            </select>

            <select
              value={userRoleFilter}
              onChange={(e) => setUserRoleFilter(e.target.value)}
              style={{
                padding: '0.5rem 0.75rem',
                borderRadius: '8px',
                border: '1.5px solid #CBD5E1',
                fontSize: '0.84rem',
                fontWeight: 600,
                color: '#0F172A',
                backgroundColor: '#FFFFFF',
                cursor: 'pointer',
              }}
            >
              <option value="all">All Roles</option>
              <option value="Customer">Customer</option>
              <option value="Contractor">Contractor</option>
              <option value="Mistri">Mistri</option>
              <option value="Admin">Admin</option>
            </select>
          </div>
        </div>

        {/* Users Table */}
        <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', border: `1px solid ${theme.cardBorder}`, overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.84rem' }}>
              <thead>
                <tr style={{ backgroundColor: theme.tableHeaderBg, borderBottom: `1px solid ${theme.sidebarBorder}`, color: '#64748B' }}>
                  <th style={{ padding: '0.85rem 1rem' }}>User / Company</th>
                  <th style={{ padding: '0.85rem 1rem' }}>Contact Info</th>
                  <th style={{ padding: '0.85rem 1rem' }}>Role & Tier</th>
                  <th style={{ padding: '0.85rem 1rem' }}>City / GSTIN</th>
                  <th style={{ padding: '0.85rem 1rem' }}>Status</th>
                  <th style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ padding: '2.5rem 1rem', textAlign: 'center', color: '#94A3B8' }}>
                      <Users size={36} style={{ opacity: 0.35, marginBottom: '8px' }} />
                      <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>No registered users found matching your criteria.</div>
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((u) => {
                    const isActive = u.status === 'Active' || !u.status;
                    return (
                      <tr key={u.id} style={{ borderBottom: `1px solid ${theme.tableBorder}` }}>
                        {/* Name & Company */}
                        <td style={{ padding: '0.85rem 1rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div
                              style={{
                                width: '36px',
                                height: '36px',
                                borderRadius: '50%',
                                backgroundColor: '#E2E8F0',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontWeight: 800,
                                color: '#0F172A',
                                fontSize: '0.9rem',
                                flexShrink: 0,
                              }}
                            >
                              {(u.name || 'U').charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <div style={{ fontWeight: 800, color: theme.textDark }}>{u.name}</div>
                              <div style={{ fontSize: '0.74rem', color: theme.textMuted }}>
                                {u.company || 'Individual Account'}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Contact Info (Phone & Email) */}
                        <td style={{ padding: '0.85rem 1rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontWeight: 600, color: '#0F172A' }}>
                            <Phone size={13} color="#64748B" />
                            <span>{u.phone || 'No phone'}</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.76rem', color: u.email ? '#64748B' : '#94A3B8', marginTop: '2px' }}>
                            <Mail size={13} color={u.email ? '#64748B' : '#CBD5E1'} />
                            <span>{u.email || <em style={{ color: '#94A3B8' }}>No email (Phone only)</em>}</span>
                          </div>
                        </td>

                        {/* Role & Tier */}
                        <td style={{ padding: '0.85rem 1rem' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '2px 8px', borderRadius: '6px', backgroundColor: '#EFF6FF', color: '#1D4ED8', fontSize: '0.74rem', fontWeight: 700, textTransform: 'uppercase' }}>
                            {u.role || 'Customer'}
                          </div>
                          <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569', marginTop: '3px' }}>
                            {u.tier || 'Standard Builder Tier'}
                          </div>
                        </td>

                        {/* City / GSTIN */}
                        <td style={{ padding: '0.85rem 1rem' }}>
                          <div style={{ fontSize: '0.8rem', color: '#0F172A', fontWeight: 600 }}>
                            {u.city || 'Not specified'}
                          </div>
                          <div style={{ fontSize: '0.72rem', fontFamily: 'monospace', color: '#64748B', marginTop: '2px' }}>
                            GSTIN: {u.gstin || 'N/A'}
                          </div>
                        </td>

                        {/* Status Toggle Button */}
                        <td style={{ padding: '0.85rem 1rem' }}>
                          <button
                            type="button"
                            onClick={() => toggleUserStatus(u.id)}
                            title={isActive ? 'Click to deactivate this user account' : 'Click to reactivate this user account'}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              padding: '3px 10px',
                              borderRadius: '12px',
                              border: isActive ? '1px solid #A7F3D0' : '1px solid #FECACA',
                              backgroundColor: isActive ? '#ECFDF5' : '#FEF2F2',
                              color: isActive ? '#059669' : '#DC2626',
                              fontWeight: 700,
                              fontSize: '0.74rem',
                              cursor: 'pointer',
                              transition: 'all 0.15s ease',
                            }}
                          >
                            {isActive ? <CheckCircle size={12} /> : <XCircle size={12} />}
                            <span>{isActive ? 'Active' : 'Deactivated'}</span>
                          </button>
                        </td>

                        {/* Actions (Edit / Delete / Deactivate) */}
                        <td style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                            {/* Edit Button */}
                            <button
                              type="button"
                              onClick={() => handleOpenEditUserModal(u)}
                              title="Edit user details"
                              style={{
                                padding: '6px',
                                borderRadius: '6px',
                                border: '1px solid #E2E8F0',
                                backgroundColor: '#F8FAFC',
                                color: '#0F172A',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                            >
                              <Edit2 size={14} />
                            </button>

                            {/* Deactivate / Reactivate Quick Button */}
                            <button
                              type="button"
                              onClick={() => toggleUserStatus(u.id)}
                              title={isActive ? 'Deactivate User' : 'Activate User'}
                              style={{
                                padding: '6px',
                                borderRadius: '6px',
                                border: isActive ? '1px solid #FECACA' : '1px solid #A7F3D0',
                                backgroundColor: isActive ? '#FEF2F2' : '#ECFDF5',
                                color: isActive ? '#DC2626' : '#059669',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                            >
                              {isActive ? <XCircle size={14} /> : <CheckCircle size={14} />}
                            </button>

                            {/* Delete Button */}
                            <button
                              type="button"
                              onClick={() => handleDeleteUserConfirm(u.id, u.name)}
                              title="Permanently delete user"
                              style={{
                                padding: '6px',
                                borderRadius: '6px',
                                border: '1px solid #FEE2E2',
                                backgroundColor: '#FEF2F2',
                                color: '#EF4444',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal: Add or Edit User */}
        {isUserModalOpen && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(15, 23, 42, 0.6)',
              backdropFilter: 'blur(4px)',
              zIndex: 9999,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1rem',
            }}
            onClick={() => setIsUserModalOpen(false)}
          >
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '16px',
                width: '100%',
                maxWidth: '560px',
                maxHeight: '90vh',
                overflowY: 'auto',
                boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)',
                border: '1px solid #E2E8F0',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div
                style={{
                  padding: '1.25rem 1.5rem',
                  borderBottom: '1px solid #E2E8F0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  backgroundColor: '#F8FAFC',
                }}
              >
                <div>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                    {editingUser ? `Edit User: ${editingUser.name}` : 'Register New User / Contractor'}
                  </h3>
                  <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: '2px' }}>
                    {editingUser ? 'Update account details, role permissions, and access status.' : 'Create a registered account with custom verification tier.'}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsUserModalOpen(false)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#64748B',
                    cursor: 'pointer',
                    padding: '4px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <X size={20} />
                </button>
              </div>

              {/* Modal Form */}
              <form onSubmit={handleSaveUser} style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', marginBottom: '0.35rem' }}>
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Ramesh Patel"
                      value={userFormData.name}
                      onChange={(e) => setUserFormData({ ...userFormData, name: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.55rem 0.75rem',
                        borderRadius: '8px',
                        border: '1.5px solid #CBD5E1',
                        fontSize: '0.85rem',
                        outline: 'none',
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', marginBottom: '0.35rem' }}>
                      Mobile Number *
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="+91 98260 00000"
                      value={userFormData.phone}
                      onChange={(e) => setUserFormData({ ...userFormData, phone: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.55rem 0.75rem',
                        borderRadius: '8px',
                        border: '1.5px solid #CBD5E1',
                        fontSize: '0.85rem',
                        outline: 'none',
                      }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', marginBottom: '0.35rem' }}>
                      Email Address (Optional)
                    </label>
                    <input
                      type="email"
                      placeholder="name@email.com (optional)"
                      value={userFormData.email}
                      onChange={(e) => setUserFormData({ ...userFormData, email: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.55rem 0.75rem',
                        borderRadius: '8px',
                        border: '1.5px solid #CBD5E1',
                        fontSize: '0.85rem',
                        outline: 'none',
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', marginBottom: '0.35rem' }}>
                      {editingUser ? 'Reset Password (Leave blank to keep)' : 'Initial Password'}
                    </label>
                    <input
                      type="password"
                      placeholder={editingUser ? '••••••••' : 'Default: Mistri@123'}
                      value={userFormData.password}
                      onChange={(e) => setUserFormData({ ...userFormData, password: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.55rem 0.75rem',
                        borderRadius: '8px',
                        border: '1.5px solid #CBD5E1',
                        fontSize: '0.85rem',
                        outline: 'none',
                      }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', marginBottom: '0.35rem' }}>
                      Company / Business Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Patel Construction Co."
                      value={userFormData.company}
                      onChange={(e) => setUserFormData({ ...userFormData, company: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.55rem 0.75rem',
                        borderRadius: '8px',
                        border: '1.5px solid #CBD5E1',
                        fontSize: '0.85rem',
                        outline: 'none',
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', marginBottom: '0.35rem' }}>
                      GSTIN (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="23AAAAA0000A1Z5"
                      value={userFormData.gstin}
                      onChange={(e) => setUserFormData({ ...userFormData, gstin: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.55rem 0.75rem',
                        borderRadius: '8px',
                        border: '1.5px solid #CBD5E1',
                        fontSize: '0.85rem',
                        outline: 'none',
                        textTransform: 'uppercase',
                      }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', marginBottom: '0.35rem' }}>
                      City / Location
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Indore"
                      value={userFormData.city}
                      onChange={(e) => setUserFormData({ ...userFormData, city: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.55rem 0.75rem',
                        borderRadius: '8px',
                        border: '1.5px solid #CBD5E1',
                        fontSize: '0.85rem',
                        outline: 'none',
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', marginBottom: '0.35rem' }}>
                      Role
                    </label>
                    <select
                      value={userFormData.role}
                      onChange={(e) => setUserFormData({ ...userFormData, role: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.55rem 0.75rem',
                        borderRadius: '8px',
                        border: '1.5px solid #CBD5E1',
                        fontSize: '0.85rem',
                        outline: 'none',
                        backgroundColor: '#FFFFFF',
                      }}
                    >
                      <option value="Customer">Customer</option>
                      <option value="Contractor">Contractor</option>
                      <option value="Mistri">Mistri</option>
                      <option value="Admin">Admin</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', marginBottom: '0.35rem' }}>
                      Account Status
                    </label>
                    <select
                      value={userFormData.status}
                      onChange={(e) => setUserFormData({ ...userFormData, status: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.55rem 0.75rem',
                        borderRadius: '8px',
                        border: '1.5px solid #CBD5E1',
                        fontSize: '0.85rem',
                        outline: 'none',
                        backgroundColor: '#FFFFFF',
                      }}
                    >
                      <option value="Active">Active</option>
                      <option value="Deactivated">Deactivated</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', marginBottom: '0.35rem' }}>
                    Contractor Tier
                  </label>
                  <select
                    value={userFormData.tier}
                    onChange={(e) => setUserFormData({ ...userFormData, tier: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '0.55rem 0.75rem',
                      borderRadius: '8px',
                      border: '1.5px solid #CBD5E1',
                      fontSize: '0.85rem',
                      outline: 'none',
                      backgroundColor: '#FFFFFF',
                    }}
                  >
                    <option value="Standard Builder Tier">Standard Builder Tier</option>
                    <option value="Silver Contractor Tier">Silver Contractor Tier (Wholesale Pricing)</option>
                    <option value="Gold Builder VIP">Gold Builder VIP (Priority Dispatch + 3% Rebate)</option>
                    <option value="Platinum Infrastructure">Platinum Infrastructure (Dedicated Site Manager)</option>
                  </select>
                </div>

                {/* Submit Actions */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '10px', marginTop: '0.75rem' }}>
                  <button
                    type="button"
                    onClick={() => setIsUserModalOpen(false)}
                    style={{
                      padding: '0.6rem 1.25rem',
                      borderRadius: '8px',
                      border: '1.5px solid #CBD5E1',
                      backgroundColor: '#FFFFFF',
                      color: '#64748B',
                      fontWeight: 700,
                      fontSize: '0.85rem',
                      cursor: 'pointer',
                    }}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    style={{
                      padding: '0.6rem 1.5rem',
                      borderRadius: '8px',
                      border: 'none',
                      backgroundColor: '#15803D',
                      color: '#FFFFFF',
                      fontWeight: 800,
                      fontSize: '0.85rem',
                      cursor: 'pointer',
                      boxShadow: '0 2px 6px rgba(21, 128, 61, 0.25)',
                    }}
                  >
                    {editingUser ? 'Save Changes' : 'Create User Account'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // -------------------------------------------------------------
  // 7. COUPONS, BANNERS, BOOKINGS, SERVICES, QUOTES, SETTINGS
  // -------------------------------------------------------------
  function renderCouponsView() {
    const couponSettings = {
      allowSelfRedemption: false,
      allowCouponStacking: false,
      enableCouponSharing: true,
      restoreCouponOnCancellation: true,
      maxDiscountPerOrder: 0,
      ...(siteSettings.couponSettings || {}),
    };
    const couponTotals = couponAnalytics?.totals || {};
    const updateCouponSettings = (changes) => {
      updateSiteSettings({ couponSettings: { ...couponSettings, ...changes } });
    };
    const historySearch = couponHistorySearch.trim().toLowerCase();
    const filteredUsageHistory = (couponAnalytics?.usageHistory || []).filter((usage) => {
      const redeemedAt = usage.redeemedAt || usage.createdAt;
      const date = redeemedAt ? new Date(redeemedAt).toISOString().slice(0, 10) : '';
      const matchesSearch = !historySearch || [usage.code, usage.userName, usage.userPhone, usage.userId, usage.orderId].some((value) => String(value || '').toLowerCase().includes(historySearch));
      return matchesSearch && (!couponHistoryFrom || date >= couponHistoryFrom) && (!couponHistoryTo || date <= couponHistoryTo);
    });
    const q = (couponSearchQuery || '').toLowerCase().trim();
    const filteredCoupons = coupons.filter((c) => {
      const matchSearch =
        !q ||
        (c.code && c.code.toLowerCase().includes(q)) ||
        (c.description && c.description.toLowerCase().includes(q)) ||
        (c.badge && c.badge.toLowerCase().includes(q));

      const matchStatus =
        couponStatusFilter === 'all'
          ? true
          : couponStatusFilter === 'active'
          ? c.isActive !== false && (!c.expiryDate || new Date(c.expiryDate) >= new Date()) && (!c.startDate || new Date(c.startDate) <= new Date()) && (!(Number(c.totalUsageLimit) > 0) || Number(c.usageCount || 0) < Number(c.totalUsageLimit))
          : couponStatusFilter === 'expired'
            ? Boolean(c.expiryDate && new Date(c.expiryDate) < new Date())
            : c.isActive === false;

      return matchSearch && matchStatus;
    });

    const activeCount = coupons.filter((c) => c.isActive !== false && (!c.startDate || new Date(c.startDate) <= new Date()) && (!c.expiryDate || new Date(c.expiryDate) >= new Date()) && (!(Number(c.totalUsageLimit) > 0) || Number(c.usageCount || 0) < Number(c.totalUsageLimit))).length;
    const disabledCount = coupons.filter((c) => c.isActive === false).length;
    const totalClaims = coupons.reduce((sum, c) => sum + (Number(c.usageCount) || 0), 0);

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {/* Top Header & Add Button */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
          <div>
            <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: theme.textDark, margin: '0 0 4px 0' }}>
              Coupons & Offers Management
            </h1>
            <p style={{ fontSize: '0.85rem', color: theme.textMuted, margin: 0 }}>
              Create discount coupons, set minimum order values, percentage or flat discounts, and make them available to customers on the storefront.
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenAddCouponModal}
            style={{
              backgroundColor: '#15803D',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '10px',
              padding: '0.65rem 1.25rem',
              fontWeight: 800,
              fontSize: '0.88rem',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(21, 128, 61, 0.25)',
            }}
          >
            <Plus size={18} />
            <span>Create New Promo / Coupon</span>
          </button>
        </div>

        {/* Quick KPI Stat Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', padding: '16px', border: `1px solid ${theme.cardBorder}` }}>
            <div style={{ fontSize: '0.78rem', color: theme.textMuted, fontWeight: 700, marginBottom: '4px' }}>Total Coupons</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: theme.textDark }}>{couponTotals.totalCoupons ?? coupons.length}</div>
          </div>
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', padding: '16px', border: `1px solid ${theme.cardBorder}` }}>
            <div style={{ fontSize: '0.78rem', color: '#15803D', fontWeight: 700, marginBottom: '4px' }}>Active on Storefront</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#15803D' }}>{activeCount}</div>
          </div>
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', padding: '16px', border: `1px solid ${theme.cardBorder}` }}>
            <div style={{ fontSize: '0.78rem', color: '#2563EB', fontWeight: 700, marginBottom: '4px' }}>Successful Redemptions</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#2563EB' }}>{couponTotals.totalUsage ?? totalClaims}</div>
          </div>
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', padding: '16px', border: `1px solid ${theme.cardBorder}` }}>
            <div style={{ fontSize: '0.78rem', color: '#D97706', fontWeight: 700, marginBottom: '4px' }}>Disabled / Inactive</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#D97706' }}>{disabledCount}</div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
          <div style={{ background: '#fff', border: `1px solid ${theme.cardBorder}`, borderRadius: 12, padding: 16 }}>
            <div style={{ color: '#B45309', fontSize: 12, fontWeight: 700 }}>Expired Coupons</div>
            <div style={{ fontSize: 24, fontWeight: 800 }}>{couponTotals.expiredCoupons ?? coupons.filter((c) => c.expiryDate && new Date(c.expiryDate) < new Date()).length}</div>
          </div>
          <div style={{ background: '#fff', border: `1px solid ${theme.cardBorder}`, borderRadius: 12, padding: 16 }}>
            <div style={{ color: '#15803D', fontSize: 12, fontWeight: 700 }}>Discounts Provided</div>
            <div style={{ fontSize: 24, fontWeight: 800 }}>₹{Number(couponTotals.totalDiscounts || 0).toLocaleString('en-IN')}</div>
          </div>
        </div>

        <div style={{ background: '#fff', border: `1px solid ${theme.cardBorder}`, borderRadius: 12, padding: 16 }}>
          <h2 style={{ fontSize: 16, fontWeight: 800, margin: '0 0 12px' }}>Coupon Rules</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
            {[
              ['allowSelfRedemption', 'Allow coupon owners to redeem their own code'],
              ['allowCouponStacking', 'Allow coupon discounts to stack'],
              ['enableCouponSharing', 'Allow personal coupons to be shared'],
              ['restoreCouponOnCancellation', 'Restore coupon usage when an order is cancelled'],
            ].map(([key, label]) => (
              <label key={key} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 650, color: theme.textDark }}>
                <input type="checkbox" checked={Boolean(couponSettings[key])} onChange={(e) => updateCouponSettings({ [key]: e.target.checked })} />
                {label}
              </label>
            ))}
            <label style={{ ...adminFieldLabel, maxWidth: 300 }}>Maximum discount per order (₹; 0 = no global cap)
              <input type="number" min="0" value={couponSettings.maxDiscountPerOrder} onChange={(e) => updateCouponSettings({ maxDiscountPerOrder: Number(e.target.value) || 0 })} style={adminInput} />
            </label>
          </div>
        </div>

        {/* Search Bar & Filter Tabs */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', backgroundColor: '#FFFFFF', padding: '0.75rem 1rem', borderRadius: '12px', border: `1px solid ${theme.cardBorder}` }}>
          {/* Status Tabs */}
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {[
              { id: 'all', label: `All Promos (${coupons.length})` },
              { id: 'active', label: `Active (${activeCount})` },
              { id: 'expired', label: `Expired (${couponTotals.expiredCoupons ?? coupons.filter((c) => c.expiryDate && new Date(c.expiryDate) < new Date()).length})` },
              { id: 'disabled', label: `Disabled (${disabledCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCouponStatusFilter(tab.id)}
                style={{
                  padding: '6px 14px',
                  borderRadius: '8px',
                  border: 'none',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  backgroundColor: couponStatusFilter === tab.id ? '#0F172A' : '#F1F5F9',
                  color: couponStatusFilter === tab.id ? '#FFFFFF' : theme.textDark,
                  transition: 'all 0.15s ease',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div style={{ position: 'relative', minWidth: '240px' }}>
            <Search size={16} color="#94A3B8" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              placeholder="Search coupon code or description..."
              value={couponSearchQuery}
              onChange={(e) => setCouponSearchQuery(e.target.value)}
              style={{
                width: '100%',
                paddingLeft: '36px',
                paddingRight: '12px',
                paddingTop: '7px',
                paddingBottom: '7px',
                borderRadius: '8px',
                border: `1px solid ${theme.cardBorder}`,
                fontSize: '0.82rem',
                outline: 'none',
              }}
            />
          </div>
        </div>

        {/* Coupons List / Cards */}
        {filteredCoupons.length === 0 ? (
          <div style={{ backgroundColor: '#FFFFFF', padding: '3rem 1.5rem', textAlign: 'center', borderRadius: '12px', border: `1px solid ${theme.cardBorder}` }}>
            <Tag size={48} color="#CBD5E1" style={{ marginBottom: '0.75rem' }} />
            <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: theme.textDark, margin: '0 0 4px 0' }}>No Coupons Found</h3>
            <p style={{ fontSize: '0.85rem', color: theme.textMuted, margin: 0 }}>
              {couponSearchQuery ? 'No coupons matched your search criteria.' : 'Click "Create New Promo / Coupon" to add your first promotion.'}
            </p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '14px' }}>
            {filteredCoupons.map((c) => {
              const isFlat = c.discountType === 'flat' || (Number(c.flatAmount) > 0 && !Number(c.discountPercentage));
              const discountText = isFlat ? `₹${(c.flatAmount || c.discountAmount || 0).toLocaleString('en-IN')} FLAT OFF` : `${c.discountPercentage || 0}% OFF`;
              const isExpired = Boolean(c.expiryDate && new Date(c.expiryDate) < new Date());
              const isScheduled = Boolean(c.startDate && new Date(c.startDate) > new Date());
              const isExhausted = Number(c.totalUsageLimit) > 0 && Number(c.usageCount || 0) >= Number(c.totalUsageLimit);

              return (
                <div
                  key={c.code}
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '14px',
                    border: `1.5px solid ${c.isActive !== false ? '#E2E8F0' : '#FECDD3'}`,
                    padding: '16px',
                    boxShadow: '0 1px 4px rgba(0,0,0,0.02)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '12px',
                    position: 'relative',
                    overflow: 'hidden',
                  }}
                >
                  {/* Top Status & Badge */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div
                          style={{
                            border: '1.5px dashed #0284C7',
                            backgroundColor: '#F0F9FF',
                            padding: '4px 10px',
                            borderRadius: '8px',
                            fontSize: '0.95rem',
                            fontWeight: 800,
                            color: '#0369A1',
                            letterSpacing: '1px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                          }}
                        >
                          <Tag size={14} />
                          <span>{c.code}</span>
                        </div>

                        {c.badge && (
                          <span style={{ fontSize: '0.68rem', fontWeight: 800, color: '#C2410C', backgroundColor: '#FFEDD5', padding: '2px 6px', borderRadius: '4px' }}>
                            {c.badge}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleCouponStatus(c.code)}
                        style={{
                          padding: '3px 10px',
                          borderRadius: '12px',
                          border: 'none',
                          backgroundColor: c.isActive === false ? '#FEE2E2' : (isExpired || isExhausted) ? '#FEF3C7' : '#DCFCE7',
                          color: c.isActive === false ? '#DC2626' : (isExpired || isExhausted) ? '#B45309' : '#15803D',
                          fontWeight: 700,
                          fontSize: '0.72rem',
                          cursor: 'pointer',
                        }}
                      >
                        {c.isActive === false ? 'Disabled' : isExpired ? 'Expired' : isExhausted ? 'Limit reached' : isScheduled ? 'Scheduled' : 'Active'}
                      </button>
                    </div>

                    <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#15803D', marginBottom: '4px' }}>
                      {discountText}
                    </div>

                    <p style={{ fontSize: '0.82rem', color: '#475569', margin: '0 0 8px 0', lineHeight: 1.4 }}>
                      {c.description || 'Special promo offer on construction materials and site supplies.'}
                    </p>
                    {c.ownerUserId && <div style={{ fontSize: 12, color: '#475569', marginBottom: 8 }}>Owner: <strong>{c.ownerName || usersList.find((u) => String(u._id || u.id) === String(c.ownerUserId))?.name || c.ownerUserId}</strong></div>}

                    {/* Criteria Details */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', fontSize: '0.75rem', color: '#64748B' }}>
                      <span style={{ backgroundColor: '#F8FAFC', padding: '3px 8px', borderRadius: '6px', border: '1px solid #E2E8F0' }}>
                        Min Order: <strong>₹{(c.minOrderValue || 0).toLocaleString('en-IN')}</strong>
                      </span>
                      {!isFlat && c.maxDiscount > 0 && (
                        <span style={{ backgroundColor: '#F8FAFC', padding: '3px 8px', borderRadius: '6px', border: '1px solid #E2E8F0' }}>
                          Max Discount: <strong>₹{c.maxDiscount.toLocaleString('en-IN')}</strong>
                        </span>
                      )}
                      <span style={{ backgroundColor: '#F8FAFC', padding: '3px 8px', borderRadius: '6px', border: '1px solid #E2E8F0' }}>
                        Usage: <strong>{c.usageCount || 0}{Number(c.totalUsageLimit) > 0 ? ` / ${c.totalUsageLimit}` : ''}</strong>
                      </span>
                    </div>
                    {(() => {
                      const performance = couponAnalytics?.coupons?.find((entry) => entry.code === c.code);
                      if (!performance) return null;
                      return <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 8, fontSize: 11, color: '#475569' }}>
                        <span>Orders: <strong>{performance.successfulOrders}</strong></span>
                        <span>Order value: <strong>₹{Number(performance.generatedOrderValue || 0).toLocaleString('en-IN')}</strong></span>
                        <span>Discounts: <strong>₹{Number(performance.totalDiscountProvided || 0).toLocaleString('en-IN')}</strong></span>
                      </div>;
                    })()}
                  </div>

                  {/* Bottom Actions */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '10px', borderTop: '1px solid #F1F5F9' }}>
                    <span style={{ fontSize: '0.72rem', color: '#94A3B8' }}>
                      {c.expiryDate ? `Expires: ${new Date(c.expiryDate).toLocaleDateString()}` : 'Never expires'}
                    </span>

                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        type="button"
                        onClick={() => handleOpenEditCouponModal(c)}
                        style={{
                          backgroundColor: '#F1F5F9',
                          color: '#334155',
                          border: 'none',
                          borderRadius: '6px',
                          padding: '5px 10px',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        <Edit2 size={13} />
                        <span>Edit</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteCouponConfirm(c.code)}
                        style={{
                          backgroundColor: '#FEE2E2',
                          color: '#DC2626',
                          border: 'none',
                          borderRadius: '6px',
                          padding: '5px 8px',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                        title="Delete coupon"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div style={{ backgroundColor: '#FFFFFF', borderRadius: 12, border: `1px solid ${theme.cardBorder}`, padding: 16 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, alignItems: 'end', marginBottom: 12 }}>
            <div>
              <h2 style={{ margin: '0 0 4px', fontSize: 16, fontWeight: 800, color: theme.textDark }}>Coupon Usage History</h2>
              <div style={{ fontSize: 12, color: theme.textMuted }}>Successful coupon redemptions and order value.</div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <input type="search" placeholder="Search code, customer, order" value={couponHistorySearch} onChange={(e) => setCouponHistorySearch(e.target.value)} style={{ ...adminInput, minWidth: 210 }} />
              <label style={adminFieldLabel}>From<input type="date" value={couponHistoryFrom} onChange={(e) => setCouponHistoryFrom(e.target.value)} style={adminInput} /></label>
              <label style={adminFieldLabel}>To<input type="date" value={couponHistoryTo} onChange={(e) => setCouponHistoryTo(e.target.value)} style={adminInput} /></label>
            </div>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ ...adminTable, minWidth: 780 }}>
              <thead><tr><th style={adminTh}>Date</th><th style={adminTh}>Coupon</th><th style={adminTh}>Customer</th><th style={adminTh}>Order</th><th style={adminTh}>Order value</th><th style={adminTh}>Discount</th></tr></thead>
              <tbody>
                {filteredUsageHistory.length ? filteredUsageHistory.map((usage) => (
                  <tr key={usage.id}>
                    <td style={adminTd}>{usage.redeemedAt || usage.createdAt ? new Date(usage.redeemedAt || usage.createdAt).toLocaleDateString() : '—'}</td>
                    <td style={{ ...adminTd, fontWeight: 800 }}>{usage.code}</td>
                    <td style={adminTd}>{usage.userName || usage.userId}{usage.userPhone ? <div style={{ fontSize: 11, color: '#64748B' }}>{usage.userPhone}</div> : null}</td>
                    <td style={adminTd}>{usage.orderId || '—'}</td>
                    <td style={adminTd}>₹{Number(usage.orderValue || 0).toLocaleString('en-IN')}</td>
                    <td style={{ ...adminTd, color: '#15803D', fontWeight: 700 }}>₹{Number(usage.discountAmount || 0).toLocaleString('en-IN')}</td>
                  </tr>
                )) : <tr><td style={{ ...adminTd, color: theme.textMuted }} colSpan={6}>No coupon redemptions match these filters.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        {/* Create / Edit Coupon Modal */}
        {isCouponModalOpen && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(15, 23, 42, 0.65)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 9999,
              padding: '16px',
            }}
            onClick={() => setIsCouponModalOpen(false)}
          >
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '16px',
                width: '100%',
                maxWidth: '560px',
                maxHeight: '90vh',
                overflowY: 'auto',
                padding: '24px',
                boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', paddingBottom: '12px', borderBottom: '1px solid #E2E8F0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: '#DCFCE7', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#15803D' }}>
                    <Tag size={18} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                      {editingCoupon ? `Edit Coupon: ${editingCoupon.code}` : 'Create New Promo / Coupon'}
                    </h3>
                    <span style={{ fontSize: '0.75rem', color: '#64748B' }}>
                      Customers can apply this promo code on the Cart and Checkout pages
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsCouponModalOpen(false)}
                  style={{ background: 'none', border: 'none', color: '#64748B', cursor: 'pointer' }}
                >
                  <X size={20} />
                </button>
              </div>

              {/* Modal Form */}
              <form onSubmit={handleSaveCoupon} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {/* Coupon Code Input */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                    Promo Code (e.g. MISTRI100, SITE500) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. BUILDER20"
                    value={couponFormData.code}
                    onChange={(e) => setCouponFormData({ ...couponFormData, code: e.target.value.toUpperCase().replace(/\s+/g, '') })}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      border: '1.5px solid #CBD5E1',
                      fontSize: '0.95rem',
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      letterSpacing: '1px',
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                    Assign to a registered user (optional)
                  </label>
                  <input
                    type="search"
                    placeholder="Search by name, mobile, or user ID"
                    value={couponOwnerSearch}
                    onChange={(e) => { setCouponOwnerSearch(e.target.value); setCouponFormData({ ...couponFormData, ownerUserId: '' }); }}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.88rem', marginBottom: '6px' }}
                  />
                  <select
                    value={couponFormData.ownerUserId}
                    onChange={(e) => {
                      const selected = usersList.find((u) => String(u._id || u.id) === e.target.value);
                      setCouponFormData({ ...couponFormData, ownerUserId: e.target.value });
                      setCouponOwnerSearch(selected ? `${selected.name || 'Customer'} · ${selected.phone || selected.id}` : '');
                    }}
                    style={{ ...adminInput, width: '100%' }}
                  >
                    <option value="">General coupon — no owner</option>
                    {usersList.filter((u) => String(u.role || '').toLowerCase() === 'customer' && (() => {
                      const search = couponOwnerSearch.trim().toLowerCase();
                      return !search || [u.name, u.phone, u.id, u._id].some((v) => String(v || '').toLowerCase().includes(search));
                    })()).map((u) => <option key={u._id || u.id} value={u._id || u.id}>{u.name || 'Customer'} · {u.phone || u.id || u._id}</option>)}
                  </select>
                </div>

                {/* Offer Description */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                    Offer Description / Summary
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Flat ₹500 Off on Cement & Steel Orders over ₹5,000"
                    value={couponFormData.description}
                    onChange={(e) => setCouponFormData({ ...couponFormData, description: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      border: '1px solid #CBD5E1',
                      fontSize: '0.85rem',
                    }}
                  />
                </div>

                {/* Discount Type Selector */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                    Discount Calculation Type
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <button
                      type="button"
                      onClick={() => setCouponFormData({ ...couponFormData, discountType: 'percentage' })}
                      style={{
                        padding: '10px',
                        borderRadius: '8px',
                        border: `1.5px solid ${couponFormData.discountType === 'percentage' ? '#15803D' : '#E2E8F0'}`,
                        backgroundColor: couponFormData.discountType === 'percentage' ? '#F0FDF4' : '#FFFFFF',
                        fontWeight: 700,
                        fontSize: '0.84rem',
                        color: couponFormData.discountType === 'percentage' ? '#15803D' : '#475569',
                        cursor: 'pointer',
                      }}
                    >
                      % Percentage Discount
                    </button>

                    <button
                      type="button"
                      onClick={() => setCouponFormData({ ...couponFormData, discountType: 'flat' })}
                      style={{
                        padding: '10px',
                        borderRadius: '8px',
                        border: `1.5px solid ${couponFormData.discountType === 'flat' ? '#15803D' : '#E2E8F0'}`,
                        backgroundColor: couponFormData.discountType === 'flat' ? '#F0FDF4' : '#FFFFFF',
                        fontWeight: 700,
                        fontSize: '0.84rem',
                        color: couponFormData.discountType === 'flat' ? '#15803D' : '#475569',
                        cursor: 'pointer',
                      }}
                    >
                      ₹ Flat Rupee Amount Off
                    </button>
                  </div>
                </div>

                {/* Values row */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  {couponFormData.discountType === 'percentage' ? (
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                        Discount Percentage (%) *
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="100"
                        required
                        value={couponFormData.discountPercentage}
                        onChange={(e) => setCouponFormData({ ...couponFormData, discountPercentage: e.target.value })}
                        style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.88rem', fontWeight: 700 }}
                      />
                    </div>
                  ) : (
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                        Flat Discount Amount (₹) *
                      </label>
                      <input
                        type="number"
                        min="1"
                        required
                        value={couponFormData.flatAmount}
                        onChange={(e) => setCouponFormData({ ...couponFormData, flatAmount: e.target.value })}
                        style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.88rem', fontWeight: 700 }}
                      />
                    </div>
                  )}

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                      Minimum Order Value (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={couponFormData.minOrderValue}
                      onChange={(e) => setCouponFormData({ ...couponFormData, minOrderValue: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.88rem', fontWeight: 700 }}
                    />
                  </div>
                </div>

                {/* Optional Max Discount Cap & Badge */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  {couponFormData.discountType === 'percentage' && (
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                        Maximum Discount Cap (₹)
                      </label>
                      <input
                        type="number"
                        min="0"
                        placeholder="0 for unlimited"
                        value={couponFormData.maxDiscount}
                        onChange={(e) => setCouponFormData({ ...couponFormData, maxDiscount: e.target.value })}
                        style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.88rem' }}
                      />
                    </div>
                  )}

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                      Badge Tag (e.g. TRENDING, BEST VALUE)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. EXCLUSIVE"
                      value={couponFormData.badge}
                      onChange={(e) => setCouponFormData({ ...couponFormData, badge: e.target.value.toUpperCase() })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.88rem' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <label style={adminFieldLabel}>Start Date (optional)<input type="date" value={couponFormData.startDate} onChange={(e) => setCouponFormData({ ...couponFormData, startDate: e.target.value })} style={adminInput} /></label>
                  <label style={adminFieldLabel}>Expiry Date (optional)<input type="date" value={couponFormData.expiryDate} onChange={(e) => setCouponFormData({ ...couponFormData, expiryDate: e.target.value })} style={adminInput} /></label>
                  <label style={adminFieldLabel}>Total uses (0 = unlimited)<input type="number" min="0" value={couponFormData.totalUsageLimit} onChange={(e) => setCouponFormData({ ...couponFormData, totalUsageLimit: e.target.value })} style={adminInput} /></label>
                  <label style={adminFieldLabel}>Uses per customer (0 = unlimited)<input type="number" min="0" value={couponFormData.perUserUsageLimit} onChange={(e) => setCouponFormData({ ...couponFormData, perUserUsageLimit: e.target.value })} style={adminInput} /></label>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <label style={adminFieldLabel}>Eligible categories (optional)
                    <select multiple value={couponFormData.categoryIds} onChange={(e) => setCouponFormData({ ...couponFormData, categoryIds: Array.from(e.target.selectedOptions, (option) => option.value) })} style={{ ...adminInput, minHeight: 100 }}>
                      {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                    </select>
                  </label>
                  <label style={adminFieldLabel}>Eligible products (optional)
                    <select multiple value={couponFormData.productIds} onChange={(e) => setCouponFormData({ ...couponFormData, productIds: Array.from(e.target.selectedOptions, (option) => option.value) })} style={{ ...adminInput, minHeight: 100 }}>
                      {products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}
                    </select>
                  </label>
                  <span style={{ gridColumn: '1 / -1', fontSize: 11, color: '#64748B' }}>Leave both empty to apply the discount to all products. Hold Ctrl or Command to choose multiple options.</span>
                </div>

                {/* Active Toggle */}
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', padding: '10px 12px', backgroundColor: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                  <input
                    type="checkbox"
                    checked={couponFormData.isActive}
                    onChange={(e) => setCouponFormData({ ...couponFormData, isActive: e.target.checked })}
                    style={{ width: '18px', height: '18px', accentColor: '#15803D' }}
                  />
                  <div>
                    <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0F172A' }}>Active & Visible on Storefront</span>
                    <span style={{ display: 'block', fontSize: '0.74rem', color: '#64748B' }}>When active, customers can see and apply this promo code</span>
                  </div>
                </label>

                {/* Actions */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
                  <button
                    type="button"
                    onClick={() => setIsCouponModalOpen(false)}
                    style={{
                      padding: '8px 16px',
                      borderRadius: '8px',
                      border: '1px solid #CBD5E1',
                      backgroundColor: '#FFFFFF',
                      color: '#475569',
                      fontWeight: 700,
                      fontSize: '0.85rem',
                      cursor: 'pointer',
                    }}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    style={{
                      padding: '8px 20px',
                      borderRadius: '8px',
                      border: 'none',
                      backgroundColor: '#15803D',
                      color: '#FFFFFF',
                      fontWeight: 800,
                      fontSize: '0.88rem',
                      cursor: 'pointer',
                      boxShadow: '0 2px 6px rgba(21, 128, 61, 0.25)',
                    }}
                  >
                    {editingCoupon ? 'Save Changes' : 'Create Promo Code'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  function renderBannersView() {
    const filteredBanners = banners.filter((b) => {
      const matchPos =
        bannerPosFilter === 'all'
          ? true
          : bannerPosFilter === 'hero'
          ? b.position === 'hero' || !b.position
          : b.position === 'bottom';
      const q = bannerSearchQuery.toLowerCase();
      const matchSearch =
        !q ||
        (b.title && b.title.toLowerCase().includes(q)) ||
        (b.subtitle && b.subtitle.toLowerCase().includes(q)) ||
        (b.badge && b.badge.toLowerCase().includes(q));
      return matchPos && matchSearch;
    });

    const heroCount = banners.filter((b) => b.position === 'hero' || !b.position).length;
    const bottomCount = banners.filter((b) => b.position === 'bottom').length;

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {/* Header Title & Actions */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
          <div>
            <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: theme.textDark, marginBottom: '4px' }}>
              Hero & Bottom Banner Management
            </h1>
            <p style={{ fontSize: '0.85rem', color: theme.textMuted }}>
              Create, edit, upload images, and control active status for top hero carousel and bottom promo banners.
            </p>
          </div>
          <button
            onClick={handleOpenAddBannerModal}
            style={{
              backgroundColor: theme.primaryBlue,
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '10px',
              padding: '0.65rem 1.25rem',
              fontWeight: 700,
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(11, 41, 71, 0.2)',
            }}
          >
            <Plus size={18} />
            <span>Add New Banner</span>
          </button>
        </div>

        {/* Position Filter Tabs & Search Bar */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', backgroundColor: '#FFFFFF', padding: '0.75rem 1rem', borderRadius: '12px', border: `1px solid ${theme.cardBorder}` }}>
          {/* Tabs */}
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {[
              { id: 'all', label: `All Banners (${banners.length})` },
              { id: 'hero', label: `Hero Carousel (Top) (${heroCount})` },
              { id: 'bottom', label: `Bottom Promo Banners (${bottomCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setBannerPosFilter(tab.id)}
                style={{
                  padding: '6px 14px',
                  borderRadius: '8px',
                  border: 'none',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  backgroundColor: bannerPosFilter === tab.id ? theme.primaryBlue : '#F1F5F9',
                  color: bannerPosFilter === tab.id ? '#FFFFFF' : theme.textDark,
                  transition: 'all 0.2s ease',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div style={{ position: 'relative', minWidth: '240px' }}>
            <Search size={16} color="#94A3B8" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              placeholder="Search banners..."
              value={bannerSearchQuery}
              onChange={(e) => setBannerSearchQuery(e.target.value)}
              style={{
                width: '100%',
                paddingLeft: '36px',
                paddingRight: '12px',
                paddingTop: '6px',
                paddingBottom: '6px',
                borderRadius: '8px',
                border: `1px solid ${theme.cardBorder}`,
                fontSize: '0.82rem',
                outline: 'none',
              }}
            />
          </div>
        </div>

        {/* Banners Grid */}
        {filteredBanners.length === 0 ? (
          <div style={{ backgroundColor: '#FFFFFF', padding: '3rem 1.5rem', textAlign: 'center', borderRadius: '12px', border: `1px solid ${theme.cardBorder}` }}>
            <ImageIcon size={48} color="#CBD5E1" style={{ marginBottom: '0.75rem' }} />
            <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: theme.textDark }}>No Banners Found</h3>
            <p style={{ fontSize: '0.85rem', color: theme.textMuted, marginTop: '4px' }}>
              Click "Add New Banner" to create your first homepage banner.
            </p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.25rem' }}>
            {filteredBanners.map((b) => {
              const isHero = b.position === 'hero' || !b.position;
              return (
                <div
                  key={b.id}
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '16px',
                    border: `1px solid ${theme.cardBorder}`,
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                    transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                  }}
                >
                  {/* Banner Image / Graphic Preview */}
                  <div style={{ position: 'relative', height: '150px', backgroundColor: '#0B2947', overflow: 'hidden' }}>
                    {b.image ? (
                      <img
                        src={typeof b.image === 'object' ? b.image?.url : b.image}
                        alt={b.title}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <div
                        style={{
                          width: '100%',
                          height: '100%',
                          background: b.gradient || 'linear-gradient(135deg, #0B2947 0%, #163E68 100%)',
                          display: 'flex',
                          alignItems: 'center',
                          justify: 'center',
                          padding: '1rem',
                          color: '#FFFFFF',
                          textAlign: 'center',
                        }}
                      >
                        <div style={{ fontWeight: 800, fontSize: '1rem' }}>{b.title}</div>
                      </div>
                    )}

                    {/* Position Badge Overlay */}
                    <div style={{ position: 'absolute', top: '10px', left: '10px', display: 'flex', gap: '6px' }}>
                      <span
                        style={{
                          padding: '4px 10px',
                          borderRadius: '20px',
                          fontSize: '0.68rem',
                          fontWeight: 800,
                          backgroundColor: isHero ? '#0B2947' : '#059669',
                          color: '#FFFFFF',
                          boxShadow: '0 2px 6px rgba(0,0,0,0.3)',
                          textTransform: 'uppercase',
                        }}
                      >
                        {isHero ? '⭐ Hero Banner (Top)' : '📢 Bottom Banner (Promo)'}
                      </span>
                    </div>

                    {/* Active Status Badge Overlay */}
                    <div style={{ position: 'absolute', top: '10px', right: '10px' }}>
                      <span
                        style={{
                          padding: '4px 10px',
                          borderRadius: '20px',
                          fontSize: '0.68rem',
                          fontWeight: 800,
                          backgroundColor: b.isActive !== false ? '#10B981' : '#64748B',
                          color: '#FFFFFF',
                          boxShadow: '0 2px 6px rgba(0,0,0,0.3)',
                        }}
                      >
                        {b.isActive !== false ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  </div>

                  {/* Banner Info Details */}
                  <div style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'space-between', gap: '1rem' }}>
                    <div>
                      {b.badge && (
                        <span style={{ fontSize: '0.7rem', fontWeight: 800, color: theme.primaryBlue, backgroundColor: '#EFF6FF', padding: '3px 8px', borderRadius: '6px', textTransform: 'uppercase' }}>
                          {b.badge}
                        </span>
                      )}
                      <h3 style={{ fontSize: '1rem', fontWeight: 800, color: theme.textDark, marginTop: b.badge ? '6px' : 0, marginBottom: '4px' }}>
                        {b.title}
                      </h3>
                      <p style={{ fontSize: '0.8rem', color: theme.textMuted, lineHeight: '1.4' }}>
                        {b.subtitle || b.desc}
                      </p>
                      {(b.ctaText || b.cta) && (
                        <div style={{ marginTop: '8px', fontSize: '0.75rem', fontWeight: 700, color: '#059669' }}>
                          Button: "{b.ctaText || b.cta}" {b.target ? `→ Target: ${b.target}` : ''}
                        </div>
                      )}
                    </div>

                    {/* Card Actions Footer */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: `1px solid ${theme.cardBorder}`, paddingTop: '0.85rem' }}>
                      <button
                        onClick={() => toggleBannerStatus(b.id)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          background: 'none',
                          border: `1px solid ${b.isActive !== false ? '#F1F5F9' : '#E2E8F0'}`,
                          padding: '6px 12px',
                          borderRadius: '8px',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          color: b.isActive !== false ? '#059669' : '#64748B',
                        }}
                      >
                        {b.isActive !== false ? <Eye size={14} /> : <EyeOff size={14} />}
                        <span>{b.isActive !== false ? 'Hide' : 'Show'}</span>
                      </button>

                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          onClick={() => handleOpenEditBannerModal(b)}
                          style={{
                            padding: '6px 12px',
                            borderRadius: '8px',
                            border: `1px solid ${theme.cardBorder}`,
                            backgroundColor: '#F8FAFC',
                            color: theme.primaryBlue,
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          <Edit2 size={13} />
                          <span>Edit</span>
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm('Are you sure you want to delete this banner?')) {
                              deleteBanner(b.id);
                            }
                          }}
                          style={{
                            padding: '6px 10px',
                            borderRadius: '8px',
                            border: '1px solid #FEE2E2',
                            backgroundColor: '#FEF2F2',
                            color: '#EF4444',
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Add / Edit Banner Modal */}
        {isBannerModalOpen && (
          <div
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(15, 23, 42, 0.65)',
              backdropFilter: 'blur(4px)',
              zIndex: 99999,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1rem',
            }}
          >
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '16px',
                width: '100%',
                maxWidth: '540px',
                maxHeight: '90vh',
                overflowY: 'auto',
                boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)',
                border: `1px solid ${theme.cardBorder}`,
                margin: 'auto',
              }}
            >
              {/* Modal Header */}
              <div style={{ padding: '1.25rem 1.5rem', borderBottom: `1px solid ${theme.cardBorder}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: theme.textDark }}>
                  {editingBanner ? 'Edit Banner' : 'Create New Banner'}
                </h2>
                <button
                  onClick={() => setIsBannerModalOpen(false)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}
                >
                  <X size={20} />
                </button>
              </div>

              {/* Modal Form */}
              <form onSubmit={handleSaveBanner} style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
                {/* Position Selection */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: theme.textDark, marginBottom: '6px' }}>
                    Banner Position on Storefront *
                  </label>
                  <select
                    value={bannerFormData.position}
                    onChange={(e) => setBannerFormData((prev) => ({ ...prev, position: e.target.value }))}
                    style={{
                      width: '100%',
                      padding: '0.65rem 0.85rem',
                      borderRadius: '8px',
                      border: `1px solid ${theme.cardBorder}`,
                      fontSize: '0.85rem',
                      fontWeight: 600,
                    }}
                  >
                    <option value="hero">Top Hero Carousel Banner</option>
                    <option value="bottom">Bottom Promo Banner (Above Footer)</option>
                  </select>
                </div>

                {/* Banner Title */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: theme.textDark, marginBottom: '6px' }}>
                    Banner Headline / Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Original Plywood & MDF"
                    value={bannerFormData.title}
                    onChange={(e) => setBannerFormData((prev) => ({ ...prev, title: e.target.value }))}
                    style={{
                      width: '100%',
                      padding: '0.65rem 0.85rem',
                      borderRadius: '8px',
                      border: `1px solid ${theme.cardBorder}`,
                      fontSize: '0.85rem',
                    }}
                  />
                </div>

                {/* Banner Subtitle */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: theme.textDark, marginBottom: '6px' }}>
                    Subtitle / Description
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Short description highlighting offer or feature"
                    value={bannerFormData.subtitle}
                    onChange={(e) => setBannerFormData((prev) => ({ ...prev, subtitle: e.target.value }))}
                    style={{
                      width: '100%',
                      padding: '0.65rem 0.85rem',
                      borderRadius: '8px',
                      border: `1px solid ${theme.cardBorder}`,
                      fontSize: '0.85rem',
                    }}
                  />
                </div>

                {/* Badge & CTA Button text */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: theme.textDark, marginBottom: '6px' }}>
                      Badge Text (Tag)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. WHOLESALE PRICES"
                      value={bannerFormData.badge}
                      onChange={(e) => setBannerFormData((prev) => ({ ...prev, badge: e.target.value }))}
                      style={{
                        width: '100%',
                        padding: '0.65rem 0.85rem',
                        borderRadius: '8px',
                        border: `1px solid ${theme.cardBorder}`,
                        fontSize: '0.85rem',
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: theme.textDark, marginBottom: '6px' }}>
                      Button CTA Text
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. ORDER NOW"
                      value={bannerFormData.ctaText}
                      onChange={(e) => setBannerFormData((prev) => ({ ...prev, ctaText: e.target.value }))}
                      style={{
                        width: '100%',
                        padding: '0.65rem 0.85rem',
                        borderRadius: '8px',
                        border: `1px solid ${theme.cardBorder}`,
                        fontSize: '0.85rem',
                      }}
                    />
                  </div>
                </div>

                {/* Target Link / Redirect Product Destination */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: theme.textDark, marginBottom: '6px' }}>
                    Redirect Destination on Click *
                  </label>
                  <select
                    value={bannerFormData.target}
                    onChange={(e) => setBannerFormData((prev) => ({ ...prev, target: e.target.value }))}
                    style={{
                      width: '100%',
                      padding: '0.65rem 0.85rem',
                      borderRadius: '8px',
                      border: `1px solid ${theme.cardBorder}`,
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      marginBottom: '8px',
                      backgroundColor: '#FFFFFF',
                    }}
                  >
                    <option value="products">All Products Catalog</option>
                    <option value="plywood-mdf-hdhmr">Plywood, MDF & HDHMR</option>
                    <option value="cement">Cement (UltraTech, Ambuja, ACC)</option>
                    <option value="tmt-steel-bars">TMT Steel Bars & Rebars</option>
                    <option value="tiles-granite">Ceramic & Vitrified Tiles</option>
                    <option value="electrical-wires">Electrical Wires & Switches</option>
                    <option value="paints-putty">Paints, Emulsions & Wall Putty</option>
                    <option value="plumbing-cpvc">Plumbing Pipes & CPVC Fittings</option>
                    <option value="mistris">Book Technician / Mistri Services</option>
                    <option value="contact">Get Bulk Wholesale Quote</option>
                  </select>

                  <input
                    type="text"
                    placeholder="Or enter custom category slug / product link"
                    value={bannerFormData.target}
                    onChange={(e) => setBannerFormData((prev) => ({ ...prev, target: e.target.value }))}
                    style={{
                      width: '100%',
                      padding: '0.55rem 0.85rem',
                      borderRadius: '8px',
                      border: `1px solid ${theme.cardBorder}`,
                      fontSize: '0.82rem',
                    }}
                  />
                </div>

                {/* Direct Image Upload Box */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: theme.textDark, marginBottom: '6px' }}>
                    Banner Image *
                  </label>
                  {bannerFormData.image ? (
                    <div style={{ position: 'relative', borderRadius: '12px', overflow: 'hidden', border: `2px solid ${theme.cardBorder}`, backgroundColor: '#F8FAFC' }}>
                      <img
                        src={typeof bannerFormData.image === 'object' ? bannerFormData.image?.url : bannerFormData.image}
                        alt="Banner Preview"
                        style={{ width: '100%', height: '160px', objectFit: 'cover', display: 'block' }}
                      />
                      <div
                        style={{
                          position: 'absolute',
                          top: '8px',
                          right: '8px',
                          display: 'flex',
                          gap: '6px',
                          backgroundColor: 'rgba(15, 23, 42, 0.75)',
                          backdropFilter: 'blur(4px)',
                          padding: '4px 8px',
                          borderRadius: '8px',
                        }}
                      >
                        <label
                          style={{
                            color: '#FFFFFF',
                            fontSize: '0.75rem',
                            fontWeight: '700',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          <UploadCloud size={14} />
                          <span>Change</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleBannerFileUpload}
                            style={{ display: 'none' }}
                            disabled={isBannerUploading}
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => setBannerFormData((prev) => ({ ...prev, image: '' }))}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#F87171',
                            fontSize: '0.75rem',
                            fontWeight: '700',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          <Trash2 size={14} />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <label
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '1.75rem 1rem',
                        borderRadius: '12px',
                        border: `2px dashed ${theme.cardBorder}`,
                        backgroundColor: '#F8FAFC',
                        cursor: 'pointer',
                        textAlign: 'center',
                        transition: 'all 0.2s ease',
                      }}
                    >
                      <div
                        style={{
                          width: '44px',
                          height: '44px',
                          borderRadius: '50%',
                          backgroundColor: '#EFF6FF',
                          color: theme.primaryBlue,
                          display: 'flex',
                          alignItems: 'center',
                          justify: 'center',
                          marginBottom: '8px',
                        }}
                      >
                        <UploadCloud size={22} />
                      </div>
                      <span style={{ fontSize: '0.88rem', fontWeight: '800', color: theme.textDark }}>
                        {isBannerUploading ? 'Uploading Image...' : 'Click to Upload Banner Image'}
                      </span>
                      <span style={{ fontSize: '0.75rem', color: theme.textMuted, marginTop: '4px' }}>
                        Supports PNG, JPG, WEBP (Direct File Upload)
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleBannerFileUpload}
                        style={{ display: 'none' }}
                        disabled={isBannerUploading}
                      />
                    </label>
                  )}
                </div>

                {/* Banner Display & Fitting Adjustments */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', backgroundColor: '#F8FAFC', padding: '1rem', borderRadius: '10px', border: `1px solid ${theme.cardBorder}` }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: theme.textDark, marginBottom: '6px' }}>
                      Text Display Mode
                    </label>
                    <select
                      value={bannerFormData.showTextOverlay !== false ? 'overlay' : 'image_only'}
                      onChange={(e) => setBannerFormData((prev) => ({ ...prev, showTextOverlay: e.target.value === 'overlay' }))}
                      style={{
                        width: '100%',
                        padding: '0.55rem 0.75rem',
                        borderRadius: '8px',
                        border: `1px solid ${theme.cardBorder}`,
                        fontSize: '0.82rem',
                        fontWeight: 600,
                        backgroundColor: '#FFFFFF',
                      }}
                    >
                      <option value="overlay">Overlay Title, Subtitle & Button on Image</option>
                      <option value="image_only">Pure Image Only (Hide text overlay)</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: theme.textDark, marginBottom: '6px' }}>
                      Image Fitting Mode
                    </label>
                    <select
                      value={bannerFormData.imageFit || 'cover'}
                      onChange={(e) => setBannerFormData((prev) => ({ ...prev, imageFit: e.target.value }))}
                      style={{
                        width: '100%',
                        padding: '0.55rem 0.75rem',
                        borderRadius: '8px',
                        border: `1px solid ${theme.cardBorder}`,
                        fontSize: '0.82rem',
                        fontWeight: 600,
                        backgroundColor: '#FFFFFF',
                      }}
                    >
                      <option value="cover">Cover (Fill & scale banner container)</option>
                      <option value="contain">Contain (Fit full image inside container)</option>
                    </select>
                  </div>
                </div>

                {/* Dimensions Guidance Tip */}
                <div style={{ fontSize: '0.75rem', color: '#64748B', display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <span>💡 <strong>Tip:</strong> Recommended banner resolution for Hero Carousel is <strong>1200 × 400px (3:1)</strong> and Bottom Promo is <strong>1200 × 250px (5:1)</strong>.</span>
                </div>

                {/* Active Checkbox */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
                  <input
                    type="checkbox"
                    id="bannerActiveCheckbox"
                    checked={bannerFormData.isActive}
                    onChange={(e) => setBannerFormData((prev) => ({ ...prev, isActive: e.target.checked }))}
                    style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                  />
                  <label htmlFor="bannerActiveCheckbox" style={{ fontSize: '0.85rem', fontWeight: 700, color: theme.textDark, cursor: 'pointer' }}>
                    Publish Banner (Active on Storefront)
                  </label>
                </div>

                {/* Submit / Cancel Buttons */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '1rem', borderTop: `1px solid ${theme.cardBorder}`, paddingTop: '1rem' }}>
                  <button
                    type="button"
                    onClick={() => setIsBannerModalOpen(false)}
                    style={{
                      padding: '0.65rem 1.25rem',
                      borderRadius: '8px',
                      border: `1px solid ${theme.cardBorder}`,
                      backgroundColor: '#FFFFFF',
                      color: theme.textDark,
                      fontWeight: 700,
                      fontSize: '0.85rem',
                      cursor: 'pointer',
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    style={{
                      padding: '0.65rem 1.5rem',
                      borderRadius: '8px',
                      border: 'none',
                      backgroundColor: theme.primaryBlue,
                      color: '#FFFFFF',
                      fontWeight: 700,
                      fontSize: '0.85rem',
                      cursor: 'pointer',
                      boxShadow: '0 4px 12px rgba(11, 41, 71, 0.2)',
                    }}
                  >
                    {editingBanner ? 'Save Changes' : 'Publish Banner'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  function renderBookingsView() {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: theme.textDark }}>Technician Bookings Scheduler</h1>
        <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', border: `1px solid ${theme.cardBorder}`, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.82rem' }}>
            <thead>
              <tr style={{ backgroundColor: theme.tableHeaderBg, borderBottom: `1px solid ${theme.sidebarBorder}`, color: '#64748B' }}>
                <th style={{ padding: '0.75rem 1rem' }}>Booking ID</th>
                <th style={{ padding: '0.75rem 1rem' }}>Customer</th>
                <th style={{ padding: '0.75rem 1rem' }}>Service</th>
                <th style={{ padding: '0.75rem 1rem' }}>Assign Technician</th>
                <th style={{ padding: '0.75rem 1rem' }}>Time Slot</th>
                <th style={{ padding: '0.75rem 1rem' }}>Status</th>
                <th style={{ padding: '0.75rem 1rem' }}></th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.id} style={{ borderBottom: `1px solid ${theme.tableBorder}` }}>
                  <td style={{ padding: '0.75rem 1rem', fontWeight: 800, color: theme.primaryBlue }}>{b.id}</td>
                  <td style={{ padding: '0.75rem 1rem' }}>{b.customerName}</td>
                  <td style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>{b.serviceTitle}</td>
                  <td style={{ padding: '0.75rem 1rem' }}>
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                      <input
                        type="text"
                        placeholder={b.mistriName || 'Technician name'}
                        value={bookingAssignDrafts[b.id] ?? ''}
                        onChange={(e) => setBookingAssignDrafts({ ...bookingAssignDrafts, [b.id]: e.target.value })}
                        style={{ ...adminInput, padding: '0.35rem 0.6rem', fontSize: '0.78rem', width: '130px' }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const name = (bookingAssignDrafts[b.id] || '').trim();
                          if (!name) {
                            addToast('Enter a technician name first', 'warning');
                            return;
                          }
                          assignMistriToBooking(b.id, null, name);
                          setBookingAssignDrafts({ ...bookingAssignDrafts, [b.id]: '' });
                        }}
                        style={{ padding: '0.35rem 0.6rem', borderRadius: '6px', border: 'none', backgroundColor: theme.primaryBlue, color: '#FFFFFF', fontWeight: 700, fontSize: '0.72rem', cursor: 'pointer' }}
                      >
                        Assign
                      </button>
                    </div>
                    {b.mistriName && (
                      <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '4px' }}>Currently: {b.mistriName}</div>
                    )}
                  </td>
                  <td style={{ padding: '0.75rem 1rem' }}>{b.date} ({b.timeSlot})</td>
                  <td style={{ padding: '0.75rem 1rem' }}>
                    <select
                      value={b.status}
                      onChange={(e) => updateBookingStatus(b.id, e.target.value)}
                      style={{ padding: '0.35rem 0.5rem', borderRadius: '8px', border: `1px solid ${theme.cardBorder}`, fontWeight: 700, fontSize: '0.72rem', color: theme.primaryBlue, backgroundColor: '#EFF6FF', cursor: 'pointer' }}
                    >
                      {['Pending', 'Confirmed', 'In Progress', 'Completed', 'Cancelled'].map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                  <td style={{ padding: '0.75rem 1rem' }}>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Delete booking ${b.id}? This cannot be undone.`)) deleteBooking(b.id);
                      }}
                      title="Delete booking"
                      style={{ background: '#FEF2F2', border: 'none', borderRadius: '6px', padding: '6px', color: '#DC2626', cursor: 'pointer', display: 'flex' }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  function renderServicesView() {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
          <div>
            <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: theme.textDark, margin: '0 0 4px 0' }}>Services Catalogue</h1>
            <p style={{ fontSize: '0.85rem', color: theme.textMuted, margin: 0 }}>
              Create technician services (e.g. Plumber, Electrician) with a price - customers see these in the app's Services section.
            </p>
          </div>
          <button
            type="button"
            onClick={handleOpenAddServiceModal}
            style={{
              backgroundColor: '#15803D',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '10px',
              padding: '0.65rem 1.25rem',
              fontWeight: 800,
              fontSize: '0.88rem',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(21, 128, 61, 0.25)',
            }}
          >
            <Plus size={18} />
            <span>Create New Service</span>
          </button>
        </div>

        {services.length === 0 ? (
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', border: `1px solid ${theme.cardBorder}`, padding: '2rem', textAlign: 'center', color: theme.textMuted }}>
            No services yet. Click "Create New Service" to add your first one.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
            {services.map((s) => (
              <div key={s.id} style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', border: `1px solid ${theme.cardBorder}`, padding: '1.25rem' }}>
                {s.image && (
                  <img src={s.image} alt={s.title} style={{ width: '100%', height: '120px', borderRadius: '10px', objectFit: 'cover', marginBottom: '0.75rem' }} />
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                  <div>
                    <div style={{ fontWeight: 800, color: theme.textDark, fontSize: '0.9rem' }}>{s.title}</div>
                    {s.category && <div style={{ fontSize: '0.72rem', color: theme.textMuted, marginTop: '2px' }}>{s.category}</div>}
                  </div>
                  <div style={{ display: 'flex', gap: '4px', flexShrink: 0 }}>
                    <button
                      type="button"
                      onClick={() => handleOpenEditServiceModal(s)}
                      title="Edit service"
                      style={{ background: '#EFF6FF', border: 'none', borderRadius: '6px', padding: '6px', color: theme.primaryBlue, cursor: 'pointer', display: 'flex' }}
                    >
                      <Edit2 size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteServiceConfirm(s)}
                      title="Delete service"
                      style={{ background: '#FEF2F2', border: 'none', borderRadius: '6px', padding: '6px', color: '#DC2626', cursor: 'pointer', display: 'flex' }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                <div style={{ fontSize: '0.75rem', color: '#10B981', fontWeight: 800, marginTop: '8px' }}>Base Rate: ₹{s.basePrice} ({s.durationDays} days)</div>
              </div>
            ))}
          </div>
        )}

        {/* Create / Edit Service Modal */}
        {isServiceModalOpen && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(15, 23, 42, 0.65)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 9999,
              padding: '16px',
            }}
            onClick={() => setIsServiceModalOpen(false)}
          >
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '16px',
                width: '100%',
                maxWidth: '520px',
                maxHeight: '90vh',
                overflowY: 'auto',
                padding: '24px',
                boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', paddingBottom: '12px', borderBottom: '1px solid #E2E8F0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: '#DCFCE7', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#15803D' }}>
                    <Wrench size={18} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                      {editingService ? `Edit Service: ${editingService.title}` : 'Create New Service'}
                    </h3>
                    <span style={{ fontSize: '0.75rem', color: '#64748B' }}>
                      Customers will see this with its price in the app's Services section
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsServiceModalOpen(false)}
                  style={{ background: 'none', border: 'none', color: '#64748B', cursor: 'pointer' }}
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSaveService} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <label style={adminFieldLabel}>
                  Service Title *
                  <input
                    type="text"
                    required
                    placeholder="e.g. Plumber Visit"
                    value={serviceFormData.title}
                    onChange={(e) => setServiceFormData({ ...serviceFormData, title: e.target.value })}
                    style={adminInput}
                  />
                </label>

                <label style={adminFieldLabel}>
                  Category
                  <input
                    type="text"
                    placeholder="e.g. Plumbing, Electrical, Carpentry"
                    value={serviceFormData.category}
                    onChange={(e) => setServiceFormData({ ...serviceFormData, category: e.target.value })}
                    style={adminInput}
                  />
                </label>

                <label style={adminFieldLabel}>
                  Description
                  <textarea
                    rows={3}
                    placeholder="What's included in this service?"
                    value={serviceFormData.description}
                    onChange={(e) => setServiceFormData({ ...serviceFormData, description: e.target.value })}
                    style={{ ...adminInput, resize: 'vertical', fontFamily: 'inherit' }}
                  />
                </label>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <label style={adminFieldLabel}>
                    Base Price (₹) *
                    <input
                      type="number"
                      min="0"
                      required
                      placeholder="499"
                      value={serviceFormData.basePrice}
                      onChange={(e) => setServiceFormData({ ...serviceFormData, basePrice: e.target.value })}
                      style={adminInput}
                    />
                  </label>
                  <label style={adminFieldLabel}>
                    Duration (days)
                    <input
                      type="number"
                      min="0"
                      step="1"
                      placeholder="1"
                      value={serviceFormData.durationDays}
                      onChange={(e) => setServiceFormData({ ...serviceFormData, durationDays: e.target.value })}
                      style={adminInput}
                    />
                  </label>
                </div>

                <label style={adminFieldLabel}>
                  Service Image
                  {serviceFormData.image ? (
                    <div style={{ position: 'relative', borderRadius: '10px', overflow: 'hidden', border: '1px solid #CBD5E1' }}>
                      <img
                        src={typeof serviceFormData.image === 'object' ? serviceFormData.image?.url : serviceFormData.image}
                        alt="Service Preview"
                        style={{ width: '100%', height: '140px', objectFit: 'cover', display: 'block' }}
                      />
                      <div
                        style={{
                          position: 'absolute',
                          top: '8px',
                          right: '8px',
                          display: 'flex',
                          gap: '6px',
                          backgroundColor: 'rgba(15, 23, 42, 0.75)',
                          backdropFilter: 'blur(4px)',
                          padding: '4px 8px',
                          borderRadius: '8px',
                        }}
                      >
                        <label
                          style={{
                            color: '#FFFFFF',
                            fontSize: '0.75rem',
                            fontWeight: '700',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          <UploadCloud size={14} />
                          <span>Change</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleServiceImageUpload}
                            style={{ display: 'none' }}
                            disabled={isServiceImageUploading}
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => setServiceFormData((prev) => ({ ...prev, image: '' }))}
                          style={{ background: 'none', border: 'none', color: '#F87171', fontSize: '0.75rem', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
                        >
                          <Trash2 size={14} />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <label
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '1.5rem 1rem',
                        borderRadius: '10px',
                        border: '2px dashed #CBD5E1',
                        backgroundColor: '#F8FAFC',
                        cursor: 'pointer',
                        textAlign: 'center',
                      }}
                    >
                      <div
                        style={{
                          width: '40px',
                          height: '40px',
                          borderRadius: '50%',
                          backgroundColor: '#DCFCE7',
                          color: '#15803D',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          marginBottom: '6px',
                        }}
                      >
                        <UploadCloud size={20} />
                      </div>
                      <span style={{ fontSize: '0.85rem', fontWeight: '700', color: '#0F172A' }}>
                        {isServiceImageUploading ? 'Uploading Image...' : 'Click to Upload Image'}
                      </span>
                      <span style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '3px' }}>
                        PNG, JPG, WEBP - from your device
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleServiceImageUpload}
                        style={{ display: 'none' }}
                        disabled={isServiceImageUploading}
                      />
                    </label>
                  )}
                </label>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                  <button
                    type="button"
                    onClick={() => setIsServiceModalOpen(false)}
                    style={{ padding: '0.6rem 1.1rem', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#334155', fontWeight: 700, cursor: 'pointer' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    style={{ padding: '0.6rem 1.3rem', borderRadius: '8px', border: 'none', background: '#15803D', color: '#FFFFFF', fontWeight: 800, cursor: 'pointer' }}
                  >
                    {editingService ? 'Save Changes' : 'Create Service'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  function renderQuotationsView() {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: theme.textDark }}>Project Quotes & BOQs</h1>
        <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', border: `1px solid ${theme.cardBorder}`, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.82rem' }}>
            <thead>
              <tr style={{ backgroundColor: theme.tableHeaderBg, borderBottom: `1px solid ${theme.sidebarBorder}`, color: '#64748B' }}>
                <th style={{ padding: '0.75rem 1rem' }}>Quote ID</th>
                <th style={{ padding: '0.75rem 1rem' }}>Builder / Company</th>
                <th style={{ padding: '0.75rem 1rem' }}>Required Materials</th>
                <th style={{ padding: '0.75rem 1rem' }}>Estimated Value</th>
                <th style={{ padding: '0.75rem 1rem' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {quotations.map((q) => (
                <tr key={q.id} style={{ borderBottom: `1px solid ${theme.tableBorder}` }}>
                  <td style={{ padding: '0.75rem 1rem', fontWeight: 800, color: theme.primaryBlue }}>{q.id}</td>
                  <td style={{ padding: '0.75rem 1rem' }}>
                    <div style={{ fontWeight: 700 }}>{q.clientName}</div>
                    <div style={{ fontSize: '0.72rem', color: theme.textMuted }}>{q.company}</div>
                  </td>
                  <td style={{ padding: '0.75rem 1rem', maxWidth: '300px' }}>{q.requiredMaterials}</td>
                  <td style={{ padding: '0.75rem 1rem', fontWeight: 800, color: '#10B981' }}>₹{q.estimatedTotal?.toLocaleString('en-IN')}</td>
                  <td style={{ padding: '0.75rem 1rem' }}>
                    <span style={{ padding: '2px 8px', borderRadius: '10px', backgroundColor: '#FFF7ED', color: '#FF6B00', fontWeight: 700, fontSize: '0.72rem' }}>
                      {q.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  function renderSendNotificationView() {
    const filteredUsers = usersList.filter((u) => {
      const q = notifyUserSearch.trim().toLowerCase();
      if (!q) return true;
      return (u.name || '').toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q);
    });
    const selectedUser = usersList.find((u) => u.id === notifyUserId);
    const canSend =
      notifyTitle.trim() &&
      notifyMessage.trim() &&
      (notifyAudience === 'all' || (notifyAudience === 'user' && notifyUserId)) &&
      !isSendingNotification;

    const handleSend = async () => {
      setIsSendingNotification(true);
      try {
        await sendUserNotification({
          audience: notifyAudience,
          userId: notifyAudience === 'user' ? notifyUserId : undefined,
          title: notifyTitle.trim(),
          message: notifyMessage.trim(),
        });
        setNotifyTitle('');
        setNotifyMessage('');
        setNotifyUserId('');
        setNotifyUserSearch('');
      } catch (err) {
        // sendUserNotification already showed a toast with the reason.
      } finally {
        setIsSendingNotification(false);
      }
    };

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', maxWidth: '900px' }}>
        <div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: theme.textDark, margin: '2px 0' }}>
            Send Notification
          </h1>
          <p style={{ color: theme.textMuted, fontSize: '0.85rem', margin: 0 }}>
            Reaches everyone, or one chosen customer - saved in their account and pushed to their device(s) right away.
          </p>
        </div>

        {/* Composer */}
        <div style={{ backgroundColor: '#FFFFFF', borderRadius: '16px', border: `1px solid ${theme.cardBorder}`, padding: '1.5rem', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '1.25rem', paddingBottom: '0.85rem', borderBottom: '1px solid #F1F5F9' }}>
            <div style={{ width: '28px', height: '28px', borderRadius: '8px', backgroundColor: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: theme.primaryBlue }}>
              <Send size={16} />
            </div>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: theme.textDark, margin: 0 }}>Compose</h2>
          </div>

          {/* Audience */}
          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', marginBottom: '8px' }}>
            Send to
          </label>
          <div style={{ display: 'flex', gap: '10px', marginBottom: '1.1rem' }}>
            {[
              { id: 'all', label: 'All Users', icon: Users, hint: `Everyone (${usersList.length} account${usersList.length === 1 ? '' : 's'})` },
              { id: 'user', label: 'Specific User', icon: Search, hint: 'Choose one customer below' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setNotifyAudience(opt.id)}
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '0.85rem 1rem',
                  borderRadius: '10px',
                  border: `1.5px solid ${notifyAudience === opt.id ? theme.primaryBlue : '#E2E8F0'}`,
                  backgroundColor: notifyAudience === opt.id ? '#EFF6FF' : '#FFFFFF',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <opt.icon size={18} color={notifyAudience === opt.id ? theme.primaryBlue : '#94A3B8'} />
                <div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 700, color: theme.textDark }}>{opt.label}</div>
                  <div style={{ fontSize: '0.72rem', color: theme.textMuted }}>{opt.hint}</div>
                </div>
              </button>
            ))}
          </div>

          {notifyAudience === 'user' && (
            <div style={{ marginBottom: '1.1rem' }}>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', marginBottom: '4px' }}>
                Customer
              </label>
              {selectedUser ? (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#F8FAFC' }}>
                  <div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 700, color: theme.textDark }}>{selectedUser.name}</div>
                    <div style={{ fontSize: '0.72rem', color: theme.textMuted }}>{selectedUser.email}</div>
                  </div>
                  <button type="button" onClick={() => setNotifyUserId('')} className="btn btn-secondary btn-sm">
                    Change
                  </button>
                </div>
              ) : (
                <>
                  <input
                    type="text"
                    placeholder="Search by name or email..."
                    value={notifyUserSearch}
                    onChange={(e) => setNotifyUserSearch(e.target.value)}
                    style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.85rem', marginBottom: '8px' }}
                  />
                  <div style={{ maxHeight: '220px', overflowY: 'auto', border: '1px solid #E2E8F0', borderRadius: '8px' }}>
                    {filteredUsers.length === 0 ? (
                      <div style={{ padding: '1rem', textAlign: 'center', fontSize: '0.8rem', color: theme.textMuted }}>
                        No matching customers
                      </div>
                    ) : (
                      filteredUsers.map((u) => (
                        <div
                          key={u.id}
                          onClick={() => setNotifyUserId(u.id)}
                          style={{ padding: '0.6rem 0.85rem', cursor: 'pointer', borderBottom: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F8FAFC')}
                          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                        >
                          <div>
                            <div style={{ fontSize: '0.83rem', fontWeight: 700, color: theme.textDark }}>{u.name}</div>
                            <div style={{ fontSize: '0.72rem', color: theme.textMuted }}>{u.email}</div>
                          </div>
                          <span style={{ fontSize: '0.68rem', fontWeight: 700, color: theme.primaryBlue }}>{u.role}</span>
                        </div>
                      ))
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {/* Title */}
          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', marginBottom: '4px' }}>
            Title
          </label>
          <input
            type="text"
            placeholder="e.g. Weekend Sale is Live!"
            value={notifyTitle}
            onChange={(e) => setNotifyTitle(e.target.value)}
            maxLength={100}
            style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.88rem', fontWeight: 600, marginBottom: '1.1rem' }}
          />

          {/* Message */}
          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', marginBottom: '4px' }}>
            Message
          </label>
          <textarea
            placeholder="Write what you want them to see..."
            value={notifyMessage}
            onChange={(e) => setNotifyMessage(e.target.value)}
            maxLength={300}
            rows={4}
            style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.85rem', resize: 'vertical', fontFamily: 'inherit', marginBottom: '1.25rem' }}
          />

          <button
            type="button"
            onClick={handleSend}
            disabled={!canSend}
            className="btn btn-primary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', opacity: canSend ? 1 : 0.55, cursor: canSend ? 'pointer' : 'not-allowed' }}
          >
            {isSendingNotification ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <Send size={16} />}
            {isSendingNotification ? 'Sending...' : notifyAudience === 'all' ? 'Send to All Users' : 'Send to Selected User'}
          </button>
        </div>

        {/* Recent sends */}
        <div style={{ backgroundColor: '#FFFFFF', borderRadius: '16px', border: `1px solid ${theme.cardBorder}`, padding: '1.5rem', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
          <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: theme.textDark, margin: '0 0 1rem 0' }}>Recently Sent</h2>
          {sentNotifications.length === 0 ? (
            <div style={{ padding: '1.5rem', textAlign: 'center', fontSize: '0.85rem', color: theme.textMuted }}>
              Nothing sent yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {sentNotifications.map((n) => (
                <div key={n.id} style={{ padding: '0.75rem 0.9rem', backgroundColor: '#F8FAFC', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 700, color: theme.textDark }}>{n.title}</span>
                    <span style={{ fontSize: '0.68rem', fontWeight: 700, color: theme.primaryBlue, backgroundColor: '#EFF6FF', padding: '2px 8px', borderRadius: '10px', whiteSpace: 'nowrap' }}>
                      {n.audience === 'all' ? 'All Users' : n.userName || 'Specific User'}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.8rem', color: theme.textMuted, margin: '4px 0 0 0' }}>{n.message}</p>
                  <span style={{ fontSize: '0.7rem', color: '#94A3B8' }}>{new Date(n.createdAt).toLocaleString('en-IN')}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  function renderFaqsView() {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: theme.textDark }}>Support Tickets & FAQs</h1>
        <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', border: `1px solid ${theme.cardBorder}`, padding: '1.25rem' }}>
          <p style={{ color: theme.textMuted }}>Review user inquiries and manage help center articles.</p>
        </div>
      </div>
    );
  }

  function renderSettingsView() {
    // Simulator Calculations
    const simDiscount = 0;
    const simSubtotalAfterDisc = Math.max(0, simCartSubtotal - simDiscount);
    const currentDelType = siteSettings.deliveryType || 'free';

    let simDelFee = 0;
    let simDelRule = '100% Free Delivery';
    if (simCartSubtotal === 0) {
      simDelFee = 0;
      simDelRule = 'Cart is empty';
    } else if (currentDelType === 'free') {
      simDelFee = 0;
      simDelRule = '100% Free Delivery';
    } else if (currentDelType === 'flat') {
      simDelFee = Number(siteSettings.flatDeliveryFee) || 0;
      simDelRule = `Flat ₹${simDelFee}`;
    } else if (currentDelType === 'min_order_free') {
      const thresh = Number(siteSettings.minFreeDeliveryOrder) || 500;
      const flatF = Number(siteSettings.flatDeliveryFee) || 99;
      if (simCartSubtotal >= thresh) {
        simDelFee = 0;
        simDelRule = `Free (Order >= ₹${thresh.toLocaleString('en-IN')})`;
      } else {
        simDelFee = flatF;
        simDelRule = `₹${flatF} (Order < ₹${thresh.toLocaleString('en-IN')} threshold)`;
      }
    } else if (currentDelType === 'km_based') {
      const km = Number(simDistanceKm) || 5;
      const baseKm = Number(siteSettings.deliveryBaseKm) || 5;
      const baseFee = Number(siteSettings.deliveryBaseFee) || 0;
      const perKm = Number(siteSettings.deliveryPerKmFee) || 15;
      if (km <= baseKm) {
        simDelFee = baseFee;
        simDelRule = baseFee === 0 ? `Free within base ${baseKm} km` : `Base fee ₹${baseFee} (first ${baseKm} km)`;
      } else {
        simDelFee = baseFee + Math.round((km - baseKm) * perKm);
        simDelRule = `Base ₹${baseFee} + ${(km - baseKm)} km × ₹${perKm}/km = ₹${simDelFee}`;
      }
    }

    const simUnloading = (simCartSubtotal > 0 && siteSettings.enableUnloadingFee)
      ? (simCartSubtotal >= (Number(siteSettings.freeUnloadingThreshold) || 50000) ? 0 : (Number(siteSettings.unloadingChargeStandard) || 500))
      : 0;

    const simGstRate = (Number(siteSettings.gstRatePercent) || 18) / 100;
    const simGst = siteSettings.isGstInclusive
      ? Math.round(simSubtotalAfterDisc * (simGstRate / (1 + simGstRate)))
      : Math.round(simSubtotalAfterDisc * simGstRate);

    const simGrandTotal = Math.max(
      0,
      simSubtotalAfterDisc + simDelFee + simUnloading + (siteSettings.isGstInclusive ? 0 : simGst)
    );

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', paddingBottom: '3rem' }}>
        {/* Top Header & Save Actions */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
              <div style={{ width: '36px', height: '36px', borderRadius: '10px', backgroundColor: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2563EB' }}>
                <Truck size={20} />
              </div>
              <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: theme.textDark, margin: 0 }}>
                Platform & Logistics Pricing Engine
              </h1>
            </div>
            <p style={{ color: theme.textMuted, fontSize: '0.86rem', margin: 0 }}>
              Configure delivery freight models (Distance / KM-based, Free, Threshold), site crane unloading fees, GST tax, and company profile.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Reset all platform settings to default values?')) {
                  resetSiteSettings();
                }
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '0.65rem 1rem',
                backgroundColor: '#FFFFFF',
                border: '1px solid #CBD5E1',
                borderRadius: '8px',
                color: '#475569',
                fontWeight: 600,
                fontSize: '0.84rem',
                cursor: 'pointer',
              }}
            >
              <RotateCcw size={15} />
              <span>Reset Defaults</span>
            </button>

            <button
              type="button"
              onClick={() => addToast('Platform settings & logistics pricing saved successfully!', 'success')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '0.65rem 1.4rem',
                backgroundColor: theme.primaryBlue || '#2563EB',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '8px',
                fontWeight: 700,
                fontSize: '0.86rem',
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(37,99,235,0.25)',
              }}
            >
              <CheckCircle size={16} />
              <span>Save Changes</span>
            </button>
          </div>
        </div>

        {/* SECTION 1: Delivery Fee & Logistics Pricing Strategy (Core Feature) */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            border: `1px solid ${theme.cardBorder}`,
            padding: '1.5rem',
            boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', paddingBottom: '0.85rem', borderBottom: '1px solid #F1F5F9' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '28px', height: '28px', borderRadius: '8px', backgroundColor: '#ECFDF5', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#059669' }}>
                <Truck size={16} />
              </div>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                Delivery Fee Strategy
              </h2>
            </div>
            <span
              style={{
                fontSize: '0.74rem',
                fontWeight: 700,
                padding: '3px 10px',
                borderRadius: '9999px',
                backgroundColor: currentDelType === 'free' ? '#ECFDF5' : '#EFF6FF',
                color: currentDelType === 'free' ? '#059669' : '#2563EB',
                border: currentDelType === 'free' ? '1px solid #A7F3D0' : '1px solid #BFDBFE',
              }}
            >
              Active: {currentDelType === 'free' ? '100% Free Delivery' : currentDelType === 'km_based' ? 'Distance / KM-Based' : currentDelType === 'min_order_free' ? 'Threshold Free' : 'Flat Fee'}
            </span>
          </div>

          <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, color: '#334155', marginBottom: '10px' }}>
            Select Pricing Model:
          </label>

          {/* 4 Strategy Selection Cards */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '12px',
              marginBottom: '1.5rem',
            }}
          >
            {/* 1. Free Delivery */}
            <div
              onClick={() => updateSiteSettings({ deliveryType: 'free' })}
              style={{
                border: currentDelType === 'free' ? '2px solid #10B981' : '1px solid #E2E8F0',
                backgroundColor: currentDelType === 'free' ? '#F0FDF4' : '#F8FAFC',
                borderRadius: '12px',
                padding: '14px',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                <span style={{ fontWeight: 800, fontSize: '0.92rem', color: currentDelType === 'free' ? '#065F46' : '#0F172A' }}>
                  🚚 100% Free
                </span>
                <input
                  type="radio"
                  name="deliveryTypeRadio"
                  checked={currentDelType === 'free'}
                  onChange={() => updateSiteSettings({ deliveryType: 'free' })}
                  style={{ accentColor: '#10B981' }}
                />
              </div>
              <p style={{ fontSize: '0.78rem', color: '#64748B', margin: 0, lineHeight: '1.35' }}>
                Free delivery on all material & hardware consignments regardless of cart amount.
              </p>
            </div>

            {/* 2. KM / Distance Based */}
            <div
              onClick={() => updateSiteSettings({ deliveryType: 'km_based' })}
              style={{
                border: currentDelType === 'km_based' ? '2px solid #2563EB' : '1px solid #E2E8F0',
                backgroundColor: currentDelType === 'km_based' ? '#EFF6FF' : '#F8FAFC',
                borderRadius: '12px',
                padding: '14px',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                <span style={{ fontWeight: 800, fontSize: '0.92rem', color: currentDelType === 'km_based' ? '#1E40AF' : '#0F172A' }}>
                  📍 Per KM Distance
                </span>
                <input
                  type="radio"
                  name="deliveryTypeRadio"
                  checked={currentDelType === 'km_based'}
                  onChange={() => updateSiteSettings({ deliveryType: 'km_based' })}
                  style={{ accentColor: '#2563EB' }}
                />
              </div>
              <p style={{ fontSize: '0.78rem', color: '#64748B', margin: 0, lineHeight: '1.35' }}>
                Dynamically charged based on radial distance from Depot to Site (e.g. ₹15/km).
              </p>
            </div>

            {/* 3. Free Above Order Threshold */}
            <div
              onClick={() => updateSiteSettings({ deliveryType: 'min_order_free' })}
              style={{
                border: currentDelType === 'min_order_free' ? '2px solid #7C3AED' : '1px solid #E2E8F0',
                backgroundColor: currentDelType === 'min_order_free' ? '#F5F3FF' : '#F8FAFC',
                borderRadius: '12px',
                padding: '14px',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                <span style={{ fontWeight: 800, fontSize: '0.92rem', color: currentDelType === 'min_order_free' ? '#5B21B6' : '#0F172A' }}>
                  📦 Free Over Minimum
                </span>
                <input
                  type="radio"
                  name="deliveryTypeRadio"
                  checked={currentDelType === 'min_order_free'}
                  onChange={() => updateSiteSettings({ deliveryType: 'min_order_free' })}
                  style={{ accentColor: '#7C3AED' }}
                />
              </div>
              <p style={{ fontSize: '0.78rem', color: '#64748B', margin: 0, lineHeight: '1.35' }}>
                Free delivery on orders equal/above threshold; flat fee for smaller orders.
              </p>
            </div>

            {/* 4. Flat Rate */}
            <div
              onClick={() => updateSiteSettings({ deliveryType: 'flat' })}
              style={{
                border: currentDelType === 'flat' ? '2px solid #EA580C' : '1px solid #E2E8F0',
                backgroundColor: currentDelType === 'flat' ? '#FFF7ED' : '#F8FAFC',
                borderRadius: '12px',
                padding: '14px',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                <span style={{ fontWeight: 800, fontSize: '0.92rem', color: currentDelType === 'flat' ? '#9A3412' : '#0F172A' }}>
                  🏷️ Flat Delivery Fee
                </span>
                <input
                  type="radio"
                  name="deliveryTypeRadio"
                  checked={currentDelType === 'flat'}
                  onChange={() => updateSiteSettings({ deliveryType: 'flat' })}
                  style={{ accentColor: '#EA580C' }}
                />
              </div>
              <p style={{ fontSize: '0.78rem', color: '#64748B', margin: 0, lineHeight: '1.35' }}>
                Standard uniform delivery freight fee applied on every checkout order.
              </p>
            </div>
          </div>

          {/* Model Specific Settings Inputs */}
          {currentDelType === 'km_based' && (
            <div
              style={{
                backgroundColor: '#F0F9FF',
                border: '1px solid #BAE6FD',
                borderRadius: '12px',
                padding: '16px',
                marginBottom: '1rem',
              }}
            >
              <div style={{ fontWeight: 800, fontSize: '0.92rem', color: '#0369A1', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Sliders size={16} /> Distance / KM-Based Rate Configuration
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', marginBottom: '4px' }}>
                    Base Free/Standard Distance (KM)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={siteSettings.deliveryBaseKm ?? 5}
                    onChange={(e) => updateSiteSettings({ deliveryBaseKm: Math.max(0, Number(e.target.value)) })}
                    style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #94A3B8', fontSize: '0.88rem', fontWeight: 700 }}
                  />
                  <span style={{ fontSize: '0.72rem', color: '#64748B' }}>Deliveries within this distance incur Base Fee only.</span>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', marginBottom: '4px' }}>
                    Base Distance Charge (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={siteSettings.deliveryBaseFee ?? 0}
                    onChange={(e) => updateSiteSettings({ deliveryBaseFee: Math.max(0, Number(e.target.value)) })}
                    style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #94A3B8', fontSize: '0.88rem', fontWeight: 700 }}
                  />
                  <span style={{ fontSize: '0.72rem', color: '#64748B' }}>Set to 0 if the first {siteSettings.deliveryBaseKm || 5} KM is free.</span>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', marginBottom: '4px' }}>
                    Per KM Fee beyond Base Distance (₹/KM)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={siteSettings.deliveryPerKmFee ?? 15}
                    onChange={(e) => updateSiteSettings({ deliveryPerKmFee: Math.max(0, Number(e.target.value)) })}
                    style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #94A3B8', fontSize: '0.88rem', fontWeight: 700 }}
                  />
                  <span style={{ fontSize: '0.72rem', color: '#64748B' }}>Rate added per KM after {siteSettings.deliveryBaseKm || 5} KM.</span>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', marginBottom: '4px' }}>
                    Default / Estimated Site Distance (KM)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={siteSettings.estimatedDeliveryKm ?? 5}
                    onChange={(e) => updateSiteSettings({ estimatedDeliveryKm: Math.max(1, Number(e.target.value)) })}
                    style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #94A3B8', fontSize: '0.88rem', fontWeight: 700 }}
                  />
                  <span style={{ fontSize: '0.72rem', color: '#64748B' }}>Used for cart estimation when GPS is unavailable.</span>
                </div>
              </div>

              <div style={{ marginTop: '12px', padding: '10px 12px', backgroundColor: '#FFFFFF', borderRadius: '8px', border: '1px solid #BAE6FD', fontSize: '0.78rem', color: '#0369A1' }}>
                <strong>Formula:</strong> Total Delivery Fee = Base Charge (₹{siteSettings.deliveryBaseFee || 0}) + [Max(0, Site Distance - {siteSettings.deliveryBaseKm || 5} km) × ₹{siteSettings.deliveryPerKmFee || 15}/km]
              </div>
            </div>
          )}

          {currentDelType === 'min_order_free' && (
            <div
              style={{
                backgroundColor: '#FAF5FF',
                border: '1px solid #E9D5FF',
                borderRadius: '12px',
                padding: '16px',
                marginBottom: '1rem',
              }}
            >
              <div style={{ fontWeight: 800, fontSize: '0.92rem', color: '#6B21A8', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Sliders size={16} /> Order Value Threshold Configuration
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', marginBottom: '4px' }}>
                    Free Delivery Minimum Order Amount (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={siteSettings.minFreeDeliveryOrder ?? 500}
                    onChange={(e) => updateSiteSettings({ minFreeDeliveryOrder: Math.max(0, Number(e.target.value)) })}
                    style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #C084FC', fontSize: '0.88rem', fontWeight: 700 }}
                  />
                  <span style={{ fontSize: '0.72rem', color: '#64748B' }}>Orders equal to or above this cart value get 100% FREE delivery.</span>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', marginBottom: '4px' }}>
                    Standard Delivery Fee (For Orders Below Threshold) (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={siteSettings.flatDeliveryFee ?? 99}
                    onChange={(e) => updateSiteSettings({ flatDeliveryFee: Math.max(0, Number(e.target.value)) })}
                    style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #C084FC', fontSize: '0.88rem', fontWeight: 700 }}
                  />
                  <span style={{ fontSize: '0.72rem', color: '#64748B' }}>Charged on orders below ₹{(siteSettings.minFreeDeliveryOrder || 500).toLocaleString('en-IN')}.</span>
                </div>
              </div>
            </div>
          )}

          {currentDelType === 'flat' && (
            <div
              style={{
                backgroundColor: '#FFF7ED',
                border: '1px solid #FED7AA',
                borderRadius: '12px',
                padding: '16px',
                marginBottom: '1rem',
              }}
            >
              <div style={{ fontWeight: 800, fontSize: '0.92rem', color: '#C2410C', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Sliders size={16} /> Fixed Flat Rate Configuration
              </div>

              <div style={{ maxWidth: '320px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', marginBottom: '4px' }}>
                  Flat Delivery Charge per Order (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={siteSettings.flatDeliveryFee ?? 49}
                  onChange={(e) => updateSiteSettings({ flatDeliveryFee: Math.max(0, Number(e.target.value)) })}
                  style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #FB923C', fontSize: '0.88rem', fontWeight: 700 }}
                />
                <span style={{ fontSize: '0.72rem', color: '#64748B' }}>Every checkout order will be charged exactly this amount.</span>
              </div>
            </div>
          )}

          {currentDelType === 'free' && (
            <div
              style={{
                backgroundColor: '#F0FDF4',
                border: '1px solid #BBF7D0',
                borderRadius: '12px',
                padding: '14px 16px',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                color: '#15803D',
                fontSize: '0.82rem',
                fontWeight: 600,
              }}
            >
              <CheckCircle size={18} color="#16A34A" />
              <span>100% Free delivery is currently enabled for all products, customer carts, and pincodes.</span>
            </div>
          )}
        </div>

        {/* SECTION 2: Interactive Real-Time Bill Calculator Simulator */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            border: `1px solid ${theme.cardBorder}`,
            padding: '1.5rem',
            boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '1.25rem', paddingBottom: '0.85rem', borderBottom: '1px solid #F1F5F9' }}>
            <div style={{ width: '28px', height: '28px', borderRadius: '8px', backgroundColor: '#FDF4FF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#A855F7' }}>
              <Sparkles size={16} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                Live Interactive Bill & Delivery Simulator
              </h2>
              <p style={{ fontSize: '0.76rem', color: '#64748B', margin: 0 }}>
                Test sample cart amounts and site distances in real-time to verify customer bill calculations.
              </p>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem', alignItems: 'start' }}>
            {/* Simulator Inputs */}
            <div style={{ backgroundColor: '#F8FAFC', borderRadius: '12px', padding: '14px', border: '1px solid #E2E8F0', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <span style={{ fontSize: '0.84rem', fontWeight: 800, color: '#334155' }}>
                🎛️ Simulation Parameters
              </span>

              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                  Test Cart Subtotal (₹)
                </label>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <input
                    type="number"
                    min="0"
                    value={simCartSubtotal}
                    onChange={(e) => setSimCartSubtotal(Math.max(0, Number(e.target.value)))}
                    style={{ flex: 1, padding: '0.5rem', borderRadius: '6px', border: '1px solid #CBD5E1', fontWeight: 700, fontSize: '0.86rem' }}
                  />
                  <button
                    type="button"
                    onClick={() => setSimCartSubtotal(555)}
                    style={{ padding: '0 8px', borderRadius: '6px', border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: '0.74rem', cursor: 'pointer', fontWeight: 600 }}
                    title="Set to user test case ₹555"
                  >
                    ₹555 (Case)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSimCartSubtotal(55000)}
                    style={{ padding: '0 8px', borderRadius: '6px', border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: '0.74rem', cursor: 'pointer', fontWeight: 600 }}
                    title="Set to bulk ₹55,000"
                  >
                    ₹55k (Bulk)
                  </button>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                  Test Site Distance (KM)
                </label>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <input
                    type="number"
                    min="1"
                    value={simDistanceKm}
                    onChange={(e) => setSimDistanceKm(Math.max(1, Number(e.target.value)))}
                    style={{ flex: 1, padding: '0.5rem', borderRadius: '6px', border: '1px solid #CBD5E1', fontWeight: 700, fontSize: '0.86rem' }}
                  />
                  <button
                    type="button"
                    onClick={() => setSimDistanceKm(5)}
                    style={{ padding: '0 8px', borderRadius: '6px', border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: '0.74rem', cursor: 'pointer', fontWeight: 600 }}
                  >
                    5 km
                  </button>
                  <button
                    type="button"
                    onClick={() => setSimDistanceKm(8)}
                    style={{ padding: '0 8px', borderRadius: '6px', border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: '0.74rem', cursor: 'pointer', fontWeight: 600 }}
                  >
                    8 km
                  </button>
                  <button
                    type="button"
                    onClick={() => setSimDistanceKm(15)}
                    style={{ padding: '0 8px', borderRadius: '6px', border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: '0.74rem', cursor: 'pointer', fontWeight: 600 }}
                  >
                    15 km
                  </button>
                </div>
              </div>
            </div>

            {/* Simulator Output Preview Card */}
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '12px',
                border: '1.5px solid #2563EB',
                padding: '16px',
                boxShadow: '0 4px 12px rgba(37,99,235,0.08)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px', paddingBottom: '8px', borderBottom: '1px solid #F1F5F9' }}>
                <span style={{ fontWeight: 800, fontSize: '0.88rem', color: '#0F172A', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  🧾 Customer Bill Breakdown Preview
                </span>
                <span style={{ fontSize: '0.72rem', backgroundColor: '#EFF6FF', color: '#2563EB', fontWeight: 700, padding: '2px 8px', borderRadius: '4px' }}>
                  Live Match
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.84rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569' }}>
                  <span>Item total:</span>
                  <span style={{ fontWeight: 700, color: '#0F172A' }}>₹{simCartSubtotal.toLocaleString('en-IN')}</span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569' }}>
                  <div>
                    <span>Delivery Freight:</span>
                    <span style={{ fontSize: '0.72rem', color: '#64748B', display: 'block' }}>({simDelRule})</span>
                  </div>
                  <span style={{ fontWeight: 700, color: simDelFee === 0 ? '#10B981' : '#0F172A' }}>
                    {simDelFee === 0 ? 'FREE' : `₹${simDelFee.toLocaleString('en-IN')}`}
                  </span>
                </div>

                {siteSettings.enableUnloadingFee && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569' }}>
                    <div>
                      <span>Site Unloading / Crane:</span>
                      <span style={{ fontSize: '0.72rem', color: '#64748B', display: 'block' }}>
                        {simUnloading === 0 ? 'Free (>= ₹' + (siteSettings.freeUnloadingThreshold || 50000).toLocaleString('en-IN') + ')' : 'Standard Labor Charge'}
                      </span>
                    </div>
                    <span style={{ fontWeight: 700, color: simUnloading === 0 ? '#10B981' : '#0F172A' }}>
                      {simUnloading === 0 ? 'FREE' : `₹${simUnloading.toLocaleString('en-IN')}`}
                    </span>
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569' }}>
                  <span>Estimated GST ({siteSettings.gstRatePercent || 18}% {siteSettings.isGstInclusive ? 'Included' : 'ITC Benefit'}):</span>
                  <span style={{ fontWeight: 700, color: '#0F172A' }}>
                    {siteSettings.isGstInclusive ? `(₹${simGst.toLocaleString('en-IN')})` : `₹${simGst.toLocaleString('en-IN')}`}
                  </span>
                </div>

                <div style={{ borderTop: '1.5px dashed #CBD5E1', margin: '4px 0' }} />

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <span style={{ fontWeight: 800, fontSize: '0.96rem', color: '#0F172A' }}>
                    Grand Total:
                  </span>
                  <span style={{ fontWeight: 800, fontSize: '1.3rem', color: '#0F172A' }}>
                    ₹{simGrandTotal.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 3: Material Handling & Crane Unloading Charges */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            border: `1px solid ${theme.cardBorder}`,
            padding: '1.5rem',
            boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', paddingBottom: '0.85rem', borderBottom: '1px solid #F1F5F9', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '28px', height: '28px', borderRadius: '8px', backgroundColor: '#FEF3C7', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#D97706' }}>
                <Package size={16} />
              </div>
              <div>
                <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                  Material Unloading & Site Crane Handling Fee
                </h2>
                <span style={{ fontSize: '0.76rem', color: '#64748B' }}>
                  Optional surcharge for heavy material dispatch (steel, cement, aggregate).
                </span>
              </div>
            </div>

            {/* Toggle Switch */}
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 700, color: siteSettings.enableUnloadingFee ? '#16A34A' : '#64748B' }}>
                {siteSettings.enableUnloadingFee ? 'ENABLED (Active)' : 'DISABLED (Recommended for Retail)'}
              </span>
              <input
                type="checkbox"
                checked={Boolean(siteSettings.enableUnloadingFee)}
                onChange={(e) => updateSiteSettings({ enableUnloadingFee: e.target.checked })}
                style={{ width: '18px', height: '18px', accentColor: '#2563EB', cursor: 'pointer' }}
              />
            </label>
          </div>

          {siteSettings.enableUnloadingFee ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', marginBottom: '4px' }}>
                    Standard Unloading Service Charge (₹)
                  </label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => updateSiteSettings({ unloadingChargeStandard: Math.max(0, (siteSettings.unloadingChargeStandard ?? 199) - 10) })}
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '8px',
                        border: '1px solid #CBD5E1',
                        backgroundColor: '#F8FAFC',
                        fontWeight: '800',
                        fontSize: '1rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                      title="Decrease by ₹10"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      min="0"
                      value={siteSettings.unloadingChargeStandard ?? 199}
                      onChange={(e) => updateSiteSettings({ unloadingChargeStandard: Math.max(0, Number(e.target.value)) })}
                      style={{
                        flex: 1,
                        padding: '0.55rem 0.75rem',
                        borderRadius: '8px',
                        border: '1px solid #CBD5E1',
                        fontSize: '0.92rem',
                        fontWeight: 700,
                        textAlign: 'center',
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => updateSiteSettings({ unloadingChargeStandard: (siteSettings.unloadingChargeStandard ?? 199) + 10 })}
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '8px',
                        border: '1px solid #CBD5E1',
                        backgroundColor: '#F8FAFC',
                        fontWeight: '800',
                        fontSize: '1rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                      title="Increase by ₹10"
                    >
                      +
                    </button>
                  </div>
                  
                  {/* Quick Preset Buttons */}
                  <div style={{ display: 'flex', gap: '6px', marginTop: '6px', flexWrap: 'wrap' }}>
                    {[49, 99, 149, 199, 249, 299, 499].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => updateSiteSettings({ unloadingChargeStandard: amt })}
                        style={{
                          padding: '2px 8px',
                          fontSize: '0.72rem',
                          fontWeight: '700',
                          borderRadius: '4px',
                          border: siteSettings.unloadingChargeStandard === amt ? '1px solid #2563EB' : '1px solid #CBD5E1',
                          backgroundColor: siteSettings.unloadingChargeStandard === amt ? '#EFF6FF' : '#FFFFFF',
                          color: siteSettings.unloadingChargeStandard === amt ? '#2563EB' : '#475569',
                          cursor: 'pointer',
                        }}
                      >
                        ₹{amt}
                      </button>
                    ))}
                  </div>
                  <span style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '4px', display: 'block' }}>
                    Reflected live in user cart as "Handling Charge" (₹{siteSettings.unloadingChargeStandard ?? 199}).
                  </span>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', marginBottom: '4px' }}>
                    Helper Subtitle Label
                  </label>
                  <input
                    type="text"
                    value={siteSettings.unloadingHelperText || '1 Helper'}
                    onChange={(e) => updateSiteSettings({ unloadingHelperText: e.target.value })}
                    placeholder="e.g. 1 Helper, 2 Helpers, Site Crew"
                    style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.88rem', fontWeight: 600 }}
                  />
                  <span style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '4px', display: 'block' }}>
                    Displayed under "Unloading Service" title in user cart.
                  </span>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', marginBottom: '4px' }}>
                    Free Unloading Minimum Order Amount (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={siteSettings.freeUnloadingThreshold ?? 50000}
                    onChange={(e) => updateSiteSettings({ freeUnloadingThreshold: Math.max(0, Number(e.target.value)) })}
                    style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.88rem', fontWeight: 700 }}
                  />
                  <span style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '4px', display: 'block' }}>
                    Bulk orders equal/above this value get free unloading (₹0).
                  </span>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', marginBottom: '4px' }}>
                  Unloading Notice / Policy Description
                </label>
                <textarea
                  rows={2}
                  value={
                    siteSettings.unloadingDescription ||
                    "Includes unloading & keeping at designated place on ground level. Doesn't include shifting to upper floors."
                  }
                  onChange={(e) => updateSiteSettings({ unloadingDescription: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.55rem 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    fontSize: '0.82rem',
                    fontFamily: 'inherit',
                    resize: 'vertical',
                  }}
                />
              </div>

              {/* Customer Live Preview Box */}
              <div style={{ backgroundColor: '#F0FDF4', borderRadius: '12px', border: '1px solid #BBF7D0', padding: '12px' }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#166534', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>
                  Live Customer Preview:
                </span>
                <div style={{ fontSize: '0.74rem', color: '#374151', marginBottom: '8px' }}>
                  {siteSettings.unloadingDescription || "Includes unloading & keeping at designated place on ground level. Doesn't include shifting to upper floors."}
                </div>
                <div style={{ backgroundColor: '#FFFFFF', borderRadius: '10px', padding: '8px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', border: '1px solid #E2E8F0' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '1.2rem' }}>🚚</span>
                    <div>
                      <div style={{ fontWeight: '800', fontSize: '0.84rem', color: '#0F172A' }}>Unloading Service</div>
                      <div style={{ fontSize: '0.74rem', color: '#64748B' }}>{siteSettings.unloadingHelperText || '1 Helper'}</div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{ display: 'inline-block', border: '1.5px solid #16A34A', color: '#16A34A', borderRadius: '6px', padding: '2px 14px', fontSize: '0.78rem', fontWeight: '700' }}>
                      Add
                    </span>
                    <div style={{ fontSize: '0.84rem', fontWeight: '800', color: '#0F172A', marginTop: '2px' }}>
                      ₹{siteSettings.unloadingChargeStandard ?? 199}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div style={{ backgroundColor: '#F8FAFC', borderRadius: '10px', padding: '12px 14px', fontSize: '0.8rem', color: '#64748B' }}>
              Unloading fee is currently <strong>disabled</strong>. Customer bills will not include any unloading surcharge.
            </div>
          )}
        </div>

        {/* SECTION 3B: Assured Cashback Offer */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            border: `1px solid ${theme.cardBorder}`,
            padding: '1.5rem',
            boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '1.25rem', paddingBottom: '0.85rem', borderBottom: '1px solid #F1F5F9' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '28px', height: '28px', borderRadius: '8px', backgroundColor: '#FEF3C7', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#D97706' }}>
                <Gift size={16} />
              </div>
              <div>
                <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                  Assured Cashback Offer
                </h2>
                <span style={{ fontSize: '0.76rem', color: '#64748B' }}>
                  Taken off the bill instantly once the order reaches the minimum. The badge shown on every product uses these numbers.
                </span>
              </div>
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 700, color: siteSettings.enableCashback !== false ? '#16A34A' : '#64748B' }}>
                {siteSettings.enableCashback !== false ? 'ENABLED' : 'DISABLED'}
              </span>
              <input
                type="checkbox"
                checked={siteSettings.enableCashback !== false}
                onChange={(e) => updateSiteSettings({ enableCashback: e.target.checked })}
                style={{ width: '18px', height: '18px', cursor: 'pointer' }}
              />
            </label>
          </div>

          {siteSettings.enableCashback !== false ? (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
                {[
                  { key: 'cashbackAmount', label: 'Cashback Amount (₹)', fallback: 500, hint: 'Flat amount given on a qualifying order - you decide the number.' },
                  { key: 'cashbackMinOrder', label: 'Minimum Order (₹)', fallback: 50000, hint: 'Orders at or above this amount qualify.' },
                ].map((field) => (
                  <div key={field.key}>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', marginBottom: '4px' }}>
                      {field.label}
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="100"
                      value={siteSettings[field.key] ?? field.fallback}
                      onChange={(e) => updateSiteSettings({ [field.key]: Math.max(0, Number(e.target.value)) })}
                      style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.88rem', fontWeight: 700 }}
                    />
                    <span style={{ fontSize: '0.72rem', color: '#64748B' }}>{field.hint}</span>
                  </div>
                ))}
              </div>
              <div style={{ marginTop: '14px', backgroundColor: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: '10px', padding: '12px 14px', fontSize: '0.82rem', color: '#92400E' }}>
                Customers see <strong>{cashbackOffer(siteSettings).title}</strong> - {cashbackOffer(siteSettings).subtitle}.
                An order of ₹{Number(siteSettings.cashbackMinOrder ?? 50000).toLocaleString('en-IN')} gets
                ₹{cashbackDiscount(Number(siteSettings.cashbackMinOrder ?? 50000), siteSettings).amount.toLocaleString('en-IN')} off.
              </div>
            </>
          ) : (
            <div style={{ backgroundColor: '#F8FAFC', borderRadius: '10px', padding: '12px 14px', fontSize: '0.8rem', color: '#64748B' }}>
              Cashback is <strong>disabled</strong>. The cashback badge is hidden from products and no cashback is given.
            </div>
          )}
        </div>

        {/* SECTION 4: GST Tax & Pricing Inclusivity Rules */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            border: `1px solid ${theme.cardBorder}`,
            padding: '1.5rem',
            boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '1.25rem', paddingBottom: '0.85rem', borderBottom: '1px solid #F1F5F9' }}>
            <div style={{ width: '28px', height: '28px', borderRadius: '8px', backgroundColor: '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#334155' }}>
              <DollarSign size={16} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                GST Tax & Pricing Inclusivity
              </h2>
              <span style={{ fontSize: '0.76rem', color: '#64748B' }}>
                Define GST tax rate and choose whether catalog prices are inclusive or exclusive.
              </span>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', marginBottom: '4px' }}>
                Standard GST Rate (%)
              </label>
              <select
                value={siteSettings.gstRatePercent || 18}
                onChange={(e) => updateSiteSettings({ gstRatePercent: Number(e.target.value) })}
                style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.88rem', fontWeight: 700, backgroundColor: '#FFFFFF' }}
              >
                <option value="0">0% (GST Exempt / Composite)</option>
                <option value="5">5% (Building Stone / Aggregate)</option>
                <option value="12">12% (Paints & Primers)</option>
                <option value="18">18% (Standard Cement, Steel & Hardware - Recommended)</option>
                <option value="28">28% (Luxury Fittings / White Cement)</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', marginBottom: '8px' }}>
                Tax Display Mode on Checkout
              </label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', cursor: 'pointer' }}>
                  <input
                    type="radio"
                    name="gstMode"
                    checked={!siteSettings.isGstInclusive}
                    onChange={() => updateSiteSettings({ isGstInclusive: false })}
                    style={{ accentColor: '#2563EB' }}
                  />
                  <span>
                    <strong>Exclusive:</strong> Add GST on top at Checkout (B2B Standard)
                  </span>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', cursor: 'pointer' }}>
                  <input
                    type="radio"
                    name="gstMode"
                    checked={Boolean(siteSettings.isGstInclusive)}
                    onChange={() => updateSiteSettings({ isGstInclusive: true })}
                    style={{ accentColor: '#2563EB' }}
                  />
                  <span>
                    <strong>Inclusive:</strong> Catalog prices already include GST (B2C Retail)
                  </span>
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 5: Serviceable Delivery Areas, Cities, Pincodes & Range Control */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            border: `1px solid ${theme.cardBorder}`,
            padding: '1.5rem',
            boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
          }}
        >
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', paddingBottom: '0.85rem', borderBottom: '1px solid #F1F5F9', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '28px', height: '28px', borderRadius: '8px', backgroundColor: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2563EB' }}>
                <MapPin size={16} />
              </div>
              <div>
                <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                  Serviceable Delivery Areas, Cities, Pincodes & Range Control
                </h2>
                <span style={{ fontSize: '0.76rem', color: '#64748B' }}>
                  Define depot hub address, maximum delivery radius (KM), and configure exact cities & pincodes where you accept orders.
                </span>
              </div>
            </div>

            {/* Strict Restriction Mode Toggle */}
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer', backgroundColor: siteSettings.restrictToServiceableAreas !== false ? '#F0FDF4' : '#F8FAFC', padding: '6px 12px', borderRadius: '8px', border: siteSettings.restrictToServiceableAreas !== false ? '1px solid #BBF7D0' : '1px solid #E2E8F0' }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 700, color: siteSettings.restrictToServiceableAreas !== false ? '#15803D' : '#64748B' }}>
                {siteSettings.restrictToServiceableAreas !== false ? '✅ RESTRICTION ACTIVE (Orders checked)' : '⚪ OPEN (Accept all areas)'}
              </span>
              <input
                type="checkbox"
                checked={siteSettings.restrictToServiceableAreas !== false}
                onChange={(e) => updateSiteSettings({ restrictToServiceableAreas: e.target.checked })}
                style={{ width: '18px', height: '18px', accentColor: '#16A34A', cursor: 'pointer' }}
              />
            </label>
          </div>

          {/* 1. Depot Address & Location Details */}
          <div style={{ marginBottom: '1.5rem', backgroundColor: '#F8FAFC', borderRadius: '12px', padding: '14px', border: '1px solid #E2E8F0' }}>
            <div style={{ fontSize: '0.86rem', fontWeight: 800, color: '#1E293B', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Building size={16} color="#2563EB" />
              <span>Central Depot Dispatch Address</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
              <div style={{ gridColumn: 'span 2' }}>
                <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                  Full Depot / Warehouse Address
                </label>
                <input
                  type="text"
                  value={siteSettings.depotAddress || ''}
                  onChange={(e) => updateSiteSettings({ depotAddress: e.target.value })}
                  placeholder="e.g. Central Logistics Park, Near Vavdimohala, Kod, Dist- Dhar"
                  style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.86rem', fontWeight: 600 }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                  Depot City
                </label>
                <input
                  type="text"
                  value={siteSettings.depotCity || 'Dhar'}
                  onChange={(e) => updateSiteSettings({ depotCity: e.target.value })}
                  placeholder="e.g. Dhar / Indore"
                  style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.86rem', fontWeight: 600 }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                  Depot Pincode
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={siteSettings.depotPincode || '454001'}
                  onChange={(e) => updateSiteSettings({ depotPincode: e.target.value.replace(/\D/g, '') })}
                  placeholder="e.g. 454001"
                  style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.86rem', fontWeight: 700, letterSpacing: '1px' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                  State
                </label>
                <input
                  type="text"
                  value={siteSettings.depotState || 'Madhya Pradesh'}
                  onChange={(e) => updateSiteSettings({ depotState: e.target.value })}
                  placeholder="e.g. Madhya Pradesh"
                  style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.86rem', fontWeight: 600 }}
                />
              </div>
            </div>
          </div>

          {/* 2. Maximum Delivery Radius / Range */}
          <div style={{ marginBottom: '1.5rem', backgroundColor: '#F0F9FF', borderRadius: '12px', padding: '14px', border: '1px solid #BAE6FD' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
              <div>
                <span style={{ fontSize: '0.86rem', fontWeight: 800, color: '#0369A1', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Truck size={16} /> Maximum Delivery Radius / Range from Depot (KM)
                </span>
                <span style={{ fontSize: '0.74rem', color: '#0284C7', display: 'block', marginTop: '2px' }}>
                  Orders with calculated distance beyond this radius will be flagged or rejected.
                </span>
              </div>
              <span style={{ fontSize: '1rem', fontWeight: 800, color: '#0369A1', backgroundColor: '#E0F2FE', padding: '3px 12px', borderRadius: '9999px', border: '1px solid #BAE6FD' }}>
                {Number(siteSettings.maxDeliveryRadiusKm) > 0 ? `${siteSettings.maxDeliveryRadiusKm} KM` : 'Unlimited'}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '10px' }}>
              <input
                type="number"
                min="0"
                max="500"
                value={siteSettings.maxDeliveryRadiusKm ?? 50}
                onChange={(e) => updateSiteSettings({ maxDeliveryRadiusKm: Math.max(0, Number(e.target.value)) })}
                style={{ width: '120px', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.92rem', fontWeight: 800, textAlign: 'center', backgroundColor: '#FFFFFF' }}
              />
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {[15, 25, 35, 50, 75, 100, 150, 0].map((km) => (
                  <button
                    key={km}
                    type="button"
                    onClick={() => updateSiteSettings({ maxDeliveryRadiusKm: km })}
                    style={{
                      padding: '5px 10px',
                      borderRadius: '6px',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      border: siteSettings.maxDeliveryRadiusKm === km ? '1.5px solid #0284C7' : '1px solid #CBD5E1',
                      backgroundColor: siteSettings.maxDeliveryRadiusKm === km ? '#0284C7' : '#FFFFFF',
                      color: siteSettings.maxDeliveryRadiusKm === km ? '#FFFFFF' : '#334155',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {km === 0 ? 'All / Unlimited' : `${km} km`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 3. Serviceable Cities Manager */}
          <div style={{ marginBottom: '1.5rem', backgroundColor: '#FFFFFF', borderRadius: '12px', padding: '14px', border: '1px solid #E2E8F0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
              <div>
                <span style={{ fontSize: '0.86rem', fontWeight: 800, color: '#1E293B', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  🏙️ Serviceable Operational Cities ({Array.isArray(siteSettings.serviceableCities) ? siteSettings.serviceableCities.length : 0})
                </span>
                <span style={{ fontSize: '0.74rem', color: '#64748B', display: 'block', marginTop: '2px' }}>
                  Customers from these cities can place orders.
                </span>
              </div>
            </div>

            {/* Add City Input Box */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
              <input
                type="text"
                value={newServiceCityInput}
                onChange={(e) => setNewServiceCityInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    const trimmed = newServiceCityInput.trim();
                    if (trimmed) {
                      const current = Array.isArray(siteSettings.serviceableCities) ? siteSettings.serviceableCities : [];
                      if (!current.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
                        updateSiteSettings({ serviceableCities: [...current, trimmed] });
                      }
                      setNewServiceCityInput('');
                    }
                  }
                }}
                placeholder="Enter city name (e.g. Indore, Bhopal, Dhar) and press Add"
                style={{ flex: 1, padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.86rem' }}
              />
              <button
                type="button"
                onClick={() => {
                  const trimmed = newServiceCityInput.trim();
                  if (trimmed) {
                    const current = Array.isArray(siteSettings.serviceableCities) ? siteSettings.serviceableCities : [];
                    if (!current.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
                      updateSiteSettings({ serviceableCities: [...current, trimmed] });
                    }
                    setNewServiceCityInput('');
                  }
                }}
                style={{
                  padding: '0.55rem 1.2rem',
                  borderRadius: '8px',
                  backgroundColor: '#2563EB',
                  color: '#FFFFFF',
                  border: 'none',
                  fontWeight: 700,
                  fontSize: '0.84rem',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <Plus size={16} />
                <span>Add City</span>
              </button>
            </div>

            {/* Quick Add City Suggestions */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginBottom: '12px' }}>
              <span style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 600 }}>Quick Add:</span>
              {['Indore', 'Bhopal', 'Ujjain', 'Dewas', 'Dhar', 'Pithampur', 'Gwalior', 'Jabalpur', 'Khandwa', 'Khargone', 'Ratlam'].map((suggestedCity) => {
                const current = Array.isArray(siteSettings.serviceableCities) ? siteSettings.serviceableCities : [];
                const alreadyAdded = current.some((c) => c.toLowerCase() === suggestedCity.toLowerCase());
                if (alreadyAdded) return null;
                return (
                  <button
                    key={suggestedCity}
                    type="button"
                    onClick={() => {
                      updateSiteSettings({ serviceableCities: [...current, suggestedCity] });
                    }}
                    style={{
                      padding: '2px 8px',
                      borderRadius: '4px',
                      fontSize: '0.72rem',
                      fontWeight: 600,
                      border: '1px dashed #CBD5E1',
                      backgroundColor: '#F8FAFC',
                      color: '#475569',
                      cursor: 'pointer',
                    }}
                  >
                    + {suggestedCity}
                  </button>
                );
              })}
            </div>

            {/* Active Serviceable Cities Chips */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {(Array.isArray(siteSettings.serviceableCities) ? siteSettings.serviceableCities : []).map((city, idx) => (
                <span
                  key={idx}
                  style={{
                    backgroundColor: '#EFF6FF',
                    border: '1px solid #BFDBFE',
                    color: '#1E40AF',
                    borderRadius: '9999px',
                    padding: '4px 12px',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <span>{city}</span>
                  <button
                    type="button"
                    onClick={() => {
                      const updated = (siteSettings.serviceableCities || []).filter((_, i) => i !== idx);
                      updateSiteSettings({ serviceableCities: updated });
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      padding: '0',
                      display: 'flex',
                      alignItems: 'center',
                      color: '#1E40AF',
                    }}
                    title={`Remove ${city}`}
                  >
                    <X size={14} />
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* 4. Serviceable Pincodes Manager */}
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', padding: '14px', border: '1px solid #E2E8F0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
              <div>
                <span style={{ fontSize: '0.86rem', fontWeight: 800, color: '#1E293B', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  📮 Serviceable Pincodes Acceptance List ({Array.isArray(siteSettings.serviceablePincodes) ? siteSettings.serviceablePincodes.length : 0})
                </span>
                <span style={{ fontSize: '0.74rem', color: '#64748B', display: 'block', marginTop: '2px' }}>
                  Customer addresses with these 6-digit pincodes can complete checkout.
                </span>
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => {
                    const mpCommon = ['452001', '452002', '452003', '452005', '452010', '453331', '454001', '456001', '455001', '462001'];
                    const current = Array.isArray(siteSettings.serviceablePincodes) ? siteSettings.serviceablePincodes : [];
                    const merged = Array.from(new Set([...current, ...mpCommon]));
                    updateSiteSettings({ serviceablePincodes: merged });
                  }}
                  style={{
                    padding: '3px 10px',
                    borderRadius: '6px',
                    backgroundColor: '#F0FDF4',
                    border: '1px solid #86EFAC',
                    color: '#166534',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  + Add Common MP Pincodes
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('Clear all serviceable pincodes? (Delivery will rely on city or radius)')) {
                      updateSiteSettings({ serviceablePincodes: [] });
                    }
                  }}
                  style={{
                    padding: '3px 10px',
                    borderRadius: '6px',
                    backgroundColor: '#FEF2F2',
                    border: '1px solid #FECDD3',
                    color: '#991B1B',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Clear All
                </button>
              </div>
            </div>

            {/* Add Pincode Input Box (Supports comma separated or single) */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
              <input
                type="text"
                value={newServicePincodeInput}
                onChange={(e) => setNewServicePincodeInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    const raw = newServicePincodeInput;
                    const pins = raw.split(/[\s,]+/).map((p) => p.replace(/\D/g, '').trim()).filter((p) => p.length === 6);
                    if (pins.length > 0) {
                      const current = Array.isArray(siteSettings.serviceablePincodes) ? siteSettings.serviceablePincodes : [];
                      const updated = Array.from(new Set([...current, ...pins]));
                      updateSiteSettings({ serviceablePincodes: updated });
                      setNewServicePincodeInput('');
                    }
                  }
                }}
                placeholder="Enter 6-digit pincode or multiple comma-separated (e.g. 452001, 452005, 454001)"
                style={{ flex: 1, padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.86rem' }}
              />
              <button
                type="button"
                onClick={() => {
                  const raw = newServicePincodeInput;
                  const pins = raw.split(/[\s,]+/).map((p) => p.replace(/\D/g, '').trim()).filter((p) => p.length === 6);
                  if (pins.length > 0) {
                    const current = Array.isArray(siteSettings.serviceablePincodes) ? siteSettings.serviceablePincodes : [];
                    const updated = Array.from(new Set([...current, ...pins]));
                    updateSiteSettings({ serviceablePincodes: updated });
                    setNewServicePincodeInput('');
                  } else {
                    addToast('Please enter valid 6-digit pincodes', 'warning');
                  }
                }}
                style={{
                  padding: '0.55rem 1.2rem',
                  borderRadius: '8px',
                  backgroundColor: '#0F172A',
                  color: '#FFFFFF',
                  border: 'none',
                  fontWeight: 700,
                  fontSize: '0.84rem',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <Plus size={16} />
                <span>Add Pincode(s)</span>
              </button>
            </div>

            {/* Pincode Search Filter */}
            {(siteSettings.serviceablePincodes || []).length > 8 && (
              <div style={{ position: 'relative', marginBottom: '10px' }}>
                <Search size={14} color="#94A3B8" style={{ position: 'absolute', left: '10px', top: '9px' }} />
                <input
                  type="text"
                  placeholder="Filter active pincodes..."
                  value={pincodeSearchQuery}
                  onChange={(e) => setPincodeSearchQuery(e.target.value)}
                  style={{ width: '100%', padding: '0.4rem 0.6rem 0.4rem 32px', borderRadius: '6px', border: '1px solid #E2E8F0', fontSize: '0.78rem' }}
                />
              </div>
            )}

            {/* Active Serviceable Pincodes List */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', maxHeight: '200px', overflowY: 'auto', padding: '4px' }}>
              {(Array.isArray(siteSettings.serviceablePincodes) ? siteSettings.serviceablePincodes : [])
                .filter((p) => !pincodeSearchQuery || String(p).includes(pincodeSearchQuery))
                .map((pin, idx) => (
                  <span
                    key={idx}
                    style={{
                      backgroundColor: '#F8FAFC',
                      border: '1px solid #CBD5E1',
                      color: '#0F172A',
                      borderRadius: '6px',
                      padding: '3px 8px',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      fontFamily: 'monospace',
                    }}
                  >
                    <span>{pin}</span>
                    <button
                      type="button"
                      onClick={() => {
                        const updated = (siteSettings.serviceablePincodes || []).filter((p) => p !== pin);
                        updateSiteSettings({ serviceablePincodes: updated });
                      }}
                      style={{
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        padding: '0',
                        display: 'flex',
                        alignItems: 'center',
                        color: '#94A3B8',
                      }}
                      title={`Remove pincode ${pin}`}
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
            </div>
          </div>
        </div>

        {/* SECTION 6: Store Profile & Depot Details */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            border: `1px solid ${theme.cardBorder}`,
            padding: '1.5rem',
            boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '1.25rem', paddingBottom: '0.85rem', borderBottom: '1px solid #F1F5F9' }}>
            <div style={{ width: '28px', height: '28px', borderRadius: '8px', backgroundColor: '#EEF2FF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#4F46E5' }}>
              <Settings size={16} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                Store Identity & Central Depot Hub
              </h2>
              <span style={{ fontSize: '0.76rem', color: '#64748B' }}>
                Contact information shown in customer invoices, quotations, and live header.
              </span>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px', marginBottom: '14px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', marginBottom: '4px' }}>
                Store Brand Name
              </label>
              <input
                type="text"
                value={siteSettings.storeName || ''}
                onChange={(e) => updateSiteSettings({ storeName: e.target.value })}
                style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.86rem' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', marginBottom: '4px' }}>
                Support Hotline Phone
              </label>
              <input
                type="text"
                value={siteSettings.supportPhone || ''}
                onChange={(e) => updateSiteSettings({ supportPhone: e.target.value })}
                style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.86rem' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', marginBottom: '4px' }}>
                WhatsApp Quotation Hotline
              </label>
              <input
                type="text"
                value={siteSettings.whatsappNumber || ''}
                onChange={(e) => updateSiteSettings({ whatsappNumber: e.target.value })}
                style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.86rem' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', marginBottom: '4px' }}>
                Support Email
              </label>
              <input
                type="email"
                value={siteSettings.supportEmail || ''}
                onChange={(e) => updateSiteSettings({ supportEmail: e.target.value })}
                style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.86rem' }}
              />
            </div>
          </div>

          <div style={{ marginBottom: '14px' }}>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', marginBottom: '4px' }}>
              Central Depot Logistics Dispatch Address
            </label>
            <input
              type="text"
              value={siteSettings.depotAddress || ''}
              onChange={(e) => updateSiteSettings({ depotAddress: e.target.value })}
              style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.86rem' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', marginBottom: '4px' }}>
              Header Announcement Broadcast Ticker
            </label>
            <input
              type="text"
              value={siteSettings.tickerMessage || ''}
              onChange={(e) => updateSiteSettings({ tickerMessage: e.target.value })}
              style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.86rem' }}
            />
          </div>

          <div style={{ marginTop: '14px' }}>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', marginBottom: '4px' }}>
              Customer Cancellation Policy (Shown on Checkout & Orders - One bullet point per line)
            </label>
            <textarea
              rows={4}
              value={
                Array.isArray(siteSettings.cancellationPolicy)
                  ? siteSettings.cancellationPolicy.join('\n')
                  : siteSettings.cancellationPolicy || ''
              }
              onChange={(e) => updateSiteSettings({ cancellationPolicy: e.target.value })}
              placeholder={'Orders cannot be modified once packed.\nDelivery location cannot be changed.\nOrders cannot be cancelled once packed.'}
              style={{
                width: '100%',
                padding: '0.65rem 0.75rem',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                fontSize: '0.86rem',
                fontFamily: 'inherit',
                lineHeight: '1.5',
              }}
            />
            <p style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '4px' }}>
              Enter each policy rule on a new line. These will immediately appear in the customer's Cart, Checkout, and Order Details screens.
            </p>
          </div>
        </div>

        {/* SECTION 7: Logistics Partner - set once, shown on every order */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            border: `1px solid ${theme.cardBorder}`,
            padding: '1.5rem',
            boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '1.25rem', paddingBottom: '0.85rem', borderBottom: '1px solid #F1F5F9' }}>
            <div style={{ width: '28px', height: '28px', borderRadius: '8px', backgroundColor: '#ECFDF5', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#059669' }}>
              <Truck size={16} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                Logistics Partner
              </h2>
              <span style={{ fontSize: '0.76rem', color: '#64748B' }}>
                Set once here - shown as the assigned driver on every customer's order tracking & details page.
              </span>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', marginBottom: '4px' }}>
                Driver Name
              </label>
              <input
                type="text"
                placeholder="e.g. Vishal Patidar"
                value={siteSettings.defaultDriverName || ''}
                onChange={(e) => updateSiteSettings({ defaultDriverName: e.target.value })}
                style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.86rem' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', marginBottom: '4px' }}>
                Driver Phone
              </label>
              <input
                type="tel"
                placeholder="+91 98260 00000"
                value={siteSettings.defaultDriverPhone || ''}
                onChange={(e) => updateSiteSettings({ defaultDriverPhone: e.target.value })}
                style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.86rem' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', marginBottom: '4px' }}>
                Vehicle Number
              </label>
              <input
                type="text"
                placeholder="e.g. MP-09-TR-4421"
                value={siteSettings.defaultVehicleNumber || ''}
                onChange={(e) => updateSiteSettings({ defaultVehicleNumber: e.target.value.toUpperCase() })}
                style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.86rem' }}
              />
            </div>
          </div>
        </div>

        {/* SECTION 8: Express Delivery */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            border: `1px solid ${theme.cardBorder}`,
            padding: '1.5rem',
            boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '1.25rem', paddingBottom: '0.85rem', borderBottom: '1px solid #F1F5F9' }}>
            <div style={{ width: '28px', height: '28px', borderRadius: '8px', backgroundColor: '#FFFBEB', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#D97706' }}>
              <Zap size={16} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                Shop Hours & Express Delivery
              </h2>
              <span style={{ fontSize: '0.76rem', color: '#64748B' }}>
                Orders placed within shop hours get same-day/express handling; outside them, next-day.
              </span>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '14px', marginBottom: '18px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', marginBottom: '4px' }}>
                Opening Time
              </label>
              <input
                type="time"
                value={siteSettings.shopOpeningTime || '06:00'}
                onChange={(e) => updateSiteSettings({ shopOpeningTime: e.target.value })}
                style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.86rem' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', marginBottom: '4px' }}>
                Closing Time
              </label>
              <input
                type="time"
                value={siteSettings.shopClosingTime || '20:00'}
                onChange={(e) => updateSiteSettings({ shopClosingTime: e.target.value })}
                style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.86rem' }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: siteSettings.expressDeliveryEnabled !== false ? '14px' : 0 }}>
            <div>
              <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#0F172A' }}>Enable Express Delivery</div>
              <div style={{ fontSize: '0.76rem', color: '#64748B', marginTop: '2px' }}>
                When off, same-day orders show as regular delivery with no "Express" badge or time promise.
              </div>
            </div>
            <label style={{ position: 'relative', display: 'inline-block', width: '44px', height: '24px', flexShrink: 0 }}>
              <input
                type="checkbox"
                checked={siteSettings.expressDeliveryEnabled !== false}
                onChange={(e) => updateSiteSettings({ expressDeliveryEnabled: e.target.checked })}
                style={{ opacity: 0, width: 0, height: 0 }}
              />
              <span
                style={{
                  position: 'absolute',
                  cursor: 'pointer',
                  inset: 0,
                  backgroundColor: siteSettings.expressDeliveryEnabled !== false ? '#10B981' : '#CBD5E1',
                  borderRadius: '9999px',
                  transition: 'background-color 0.15s ease',
                }}
              >
                <span
                  style={{
                    position: 'absolute',
                    height: '18px',
                    width: '18px',
                    left: siteSettings.expressDeliveryEnabled !== false ? '23px' : '3px',
                    bottom: '3px',
                    backgroundColor: '#FFFFFF',
                    borderRadius: '50%',
                    transition: 'left 0.15s ease',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.2)',
                  }}
                />
              </span>
            </label>
          </div>

          {siteSettings.expressDeliveryEnabled !== false && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
              <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', marginBottom: '4px' }}>
                Delivery Time Estimate
              </label>
              <input
                type="text"
                placeholder="e.g. 60-90 Mins"
                value={siteSettings.expressDeliveryEstimate || ''}
                onChange={(e) => updateSiteSettings({ expressDeliveryEstimate: e.target.value })}
                style={{ width: '100%', maxWidth: '280px', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.86rem' }}
              />
              <p style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '4px' }}>
                Shown to customers as "Today, Express in {siteSettings.expressDeliveryEstimate || '60-90 Mins'}".
              </p>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', marginBottom: '4px' }}>
                  Express Delivery Fee (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  placeholder="0"
                  value={siteSettings.expressDeliveryFee ?? 0}
                  onChange={(e) => updateSiteSettings({ expressDeliveryFee: Math.max(0, Number(e.target.value)) })}
                  style={{ width: '100%', maxWidth: '280px', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.86rem' }}
                />
                <p style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '4px' }}>
                  Charged instead of the regular delivery fee when the customer selects Express. Enter 0 for free Express delivery.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  function renderReferralManagementView() {
    const config = referralAdmin?.config || {};
    const analytics = referralAdmin?.analytics || {};
    const filteredReferrals = (referralAdmin?.referrals || []).filter((r) => {
      const query = referralSearch.trim().toLowerCase();
      const owner = (referralAdmin?.users || []).find((u) => String(u._id) === String(r.referrerId));
      const date = new Date(r.createdAt);
      return (!query || `${r.referrerName} ${r.referredName} ${r.referralCode}`.toLowerCase().includes(query))
        && (referralStatusFilter === 'All' || r.status === referralStatusFilter)
        && (referralCategoryFilter === 'All' || (owner?.referralCategory || 'Normal') === referralCategoryFilter)
        && (!referralDateFrom || date >= new Date(`${referralDateFrom}T00:00:00`))
        && (!referralDateTo || date <= new Date(`${referralDateTo}T23:59:59`));
    });
    const setConfig = (key, value) => setReferralAdmin((current) => ({ ...current, config: { ...current.config, [key]: value } }));
    const field = (label, key, type = 'number', extra = {}) => <label key={key} style={{ display: 'grid', gap: 5, fontSize: 12, color: '#475569', fontWeight: 700 }}>{label}<input {...extra} type={type} value={type === 'date' && config[key] ? new Date(config[key]).toISOString().slice(0, 10) : config[key] ?? ''} onChange={(e) => setConfig(key, type === 'number' ? Number(e.target.value) : (type === 'date' && !e.target.value ? null : e.target.value))} style={{ padding: '9px 10px', border: '1px solid #CBD5E1', borderRadius: 8, color: '#0F172A', fontWeight: 500, width: '100%' }} /></label>;
    const saveConfig = async () => { setReferralSaving(true); try { const saved = await api.saveReferralConfig(config); setReferralAdmin((x) => ({ ...x, config: saved.data })); addToast('Referral settings saved', 'success'); } catch (e) { addToast(e.message || 'Could not save settings', 'error'); } finally { setReferralSaving(false); } };
    const patchUser = async (person, changes) => { try { await api.updateReferralUser(person._id, changes); await loadReferralAdmin(); addToast('Referral member settings updated', 'success'); } catch (e) { addToast(e.message || 'Could not update member', 'error'); } };
    const updateWithdrawal = async (transaction, status) => { try { await api.updateWalletWithdrawal(transaction.transactionId, status); await loadReferralAdmin(); addToast(status === 'Paid' ? 'Withdrawal marked paid' : 'Withdrawal rejected and refunded', 'success'); } catch (e) { addToast(e.message || 'Could not update withdrawal', 'error'); } };
    const updateCategory = (index, key, value) => { const categories = [...(config.categories || [])]; categories[index] = { ...categories[index], [key]: key === 'limit' ? Number(value) : value }; setConfig('categories', categories); setConfig('limits', Object.fromEntries(categories.map((x) => [x.name, Number(x.limit)]))); };
    return <div style={{ display: 'grid', gap: 18, color: '#0F172A' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}><div><h1 style={{ margin: 0, fontSize: 25, fontWeight: 850 }}>Refer & Earn Management</h1><p style={{ color: '#64748B', margin: '6px 0 0' }}>Configure referral eligibility, wallet rewards, and member limits.</p></div><button onClick={loadReferralAdmin} style={{ padding: '9px 13px', background: '#fff', border: '1px solid #CBD5E1', borderRadius: 9, cursor: 'pointer', display: 'flex', gap: 7, alignItems: 'center' }}><RefreshCw size={15}/> Refresh</button></div>
      {referralLoading ? <div style={{ padding: 55, textAlign: 'center', color: '#64748B' }}>Loading referral analytics…</div> : <>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 12 }}>{[['Total referrals', analytics.total || 0], ['Successful', analytics.successful || 0], ['Pending', analytics.pending || 0], ['Rewards distributed', `₹${Number(analytics.distributed || 0).toLocaleString('en-IN')}`], ['Rewards pending', `₹${Number(analytics.pendingRewards || 0).toLocaleString('en-IN')}`], ['Reversed', `₹${Number(analytics.reversed || 0).toLocaleString('en-IN')}`]].map(([label, value]) => <div key={label} style={{ background: '#fff', border: '1px solid #E2E8F0', borderRadius: 12, padding: 16 }}><div style={{ fontSize: 12, color: '#64748B' }}>{label}</div><strong style={{ fontSize: 23, display: 'block', marginTop: 7 }}>{value}</strong></div>)}</div>
        <section style={{ background: '#fff', border: '1px solid #E2E8F0', borderRadius: 14, padding: 20 }}><div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}><div><h2 style={{ margin: 0, fontSize: 18 }}>Reward configuration</h2><small style={{ color: '#64748B' }}>Reward values and qualification are enforced by the backend.</small></div><label style={{ display: 'flex', gap: 9, alignItems: 'center', fontWeight: 700 }}><input type="checkbox" checked={Boolean(config.enabled)} onChange={(e) => setConfig('enabled', e.target.checked)}/> Program enabled</label></div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: 13 }}>{field('Referrer reward (₹)', 'referrerReward')}{field('New customer reward (₹)', 'referredReward')}<label style={adminFieldLabel}>Reward type<select value={config.rewardType || 'fixed'} onChange={(e) => setConfig('rewardType', e.target.value)} style={adminInput}> <option value="fixed">Fixed amount</option></select></label><label style={adminFieldLabel}>Eligibility condition<select value={config.eligibility || 'orders'} onChange={(e) => setConfig('eligibility', e.target.value)} style={adminInput}><option value="orders">Successful order count</option><option value="minimumOrder">Minimum successful order value</option></select></label>{config.eligibility === 'minimumOrder' ? field('Minimum order amount (₹)', 'minimumOrderAmount') : field('Successful orders required', 'successfulOrdersRequired')}{field('Reward expiry (days, 0 = no expiry)', 'rewardExpiryDays')}{field('Program starts', 'startDate', 'date')}{field('Program ends', 'endDate', 'date')}</div>
          <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', margin: '17px 0' }}><label><input type="checkbox" checked={config.useForPurchases !== false} onChange={(e) => setConfig('useForPurchases', e.target.checked)}/> Wallet rewards usable for purchases</label><label><input type="checkbox" checked={Boolean(config.allowWithdrawals)} onChange={(e) => setConfig('allowWithdrawals', e.target.checked)}/> Allow withdrawals</label><label>Refund policy <select value={config.refundPolicy || 'reverse'} onChange={(e) => setConfig('refundPolicy', e.target.value)} style={adminInput}><option value="reverse">Reverse reward</option><option value="keep">Keep reward</option></select></label></div>
          <h3 style={{ fontSize: 15 }}>Referral membership categories</h3><div style={{ display: 'grid', gridTemplateColumns: '1.1fr .8fr 1fr 1fr auto', gap: 8, color: '#64748B', fontSize: 11, marginBottom: 6 }}><span>Name</span><span>Limit (-1 unlimited)</span><span>Referrer reward override</span><span>New customer reward override</span><span/></div>{(config.categories || []).map((category, index) => <div key={`${category.name}-${index}`} style={{ display: 'grid', gridTemplateColumns: '1.1fr .8fr 1fr 1fr auto', gap: 8, marginBottom: 8 }}><input value={category.name || ''} onChange={(e) => updateCategory(index, 'name', e.target.value)} placeholder="Category" style={adminInput}/><input type="number" value={category.limit ?? 0} onChange={(e) => updateCategory(index, 'limit', e.target.value)} style={adminInput}/><input type="number" value={category.referrerReward ?? ''} placeholder={`Default ₹${config.referrerReward || 0}`} onChange={(e) => updateCategory(index, 'referrerReward', e.target.value)} style={adminInput}/><input type="number" value={category.referredReward ?? ''} placeholder={`Default ₹${config.referredReward || 0}`} onChange={(e) => updateCategory(index, 'referredReward', e.target.value)} style={adminInput}/><button onClick={() => { const next = config.categories.filter((_, i) => i !== index); setConfig('categories', next); setConfig('limits', Object.fromEntries(next.map((x) => [x.name, Number(x.limit)]))); }} style={dangerButton}>Remove</button></div>)}<div style={{ display: 'flex', gap: 8, marginTop: 10 }}><button onClick={() => setConfig('categories', [...(config.categories || []), { name: '', limit: 0 }])} style={smallButton}>+ Add category</button><button disabled={referralSaving} onClick={saveConfig} style={{ ...smallButton, background: '#0B2947', color: '#fff', borderColor: '#0B2947' }}>{referralSaving ? 'Saving…' : 'Save referral settings'}</button></div>
        </section>
        <section style={{ background: '#fff', border: '1px solid #E2E8F0', borderRadius: 14, padding: 20 }}><h2 style={{ margin: '0 0 5px', fontSize: 18 }}>Wallet withdrawal requests</h2><p style={{ color: '#64748B', fontSize: 13, margin: '0 0 12px' }}>Review bank transfer requests. Mark a request Paid only after the transfer has been completed.</p><div style={{ overflowX: 'auto' }}><table style={adminTable}><thead><tr>{['Member','Request','Amount','Status','Requested','Actions'].map((x)=><th key={x} style={adminTh}>{x}</th>)}</tr></thead><tbody>{(referralAdmin?.withdrawals || []).map((w) => { const member = (referralAdmin?.users || []).find((u) => String(u._id) === String(w.userId)); return <tr key={w.transactionId}><td style={adminTd}>{member?.name || 'Member'}<div style={{ color: '#64748B', fontSize: 12 }}>{member?.phone || member?.email || w.userId}</div></td><td style={adminTd}>{w.transactionId}<div style={{ color: '#64748B', fontSize: 12 }}>{w.description}</div><div style={{ color: '#475569', fontSize: 12, marginTop: 5 }}>Pay to: {w.bankAccount?.accountHolderName} · {w.bankAccount?.bankName} · A/C {w.bankAccount?.accountNumber} · IFSC {w.bankAccount?.ifscCode}{w.bankAccount?.upiId ? ` · UPI ${w.bankAccount.upiId}` : ''}</div></td><td style={adminTd}>&#8377;{Math.abs(Number(w.amount || 0)).toLocaleString('en-IN')}</td><td style={adminTd}>{w.status}</td><td style={adminTd}>{new Date(w.createdAt).toLocaleString()}</td><td style={adminTd}>{w.status === 'Pending' && <div style={{ display: 'flex', gap: 6 }}><button onClick={() => updateWithdrawal(w, 'Paid')} style={smallButton}>Mark paid</button><button onClick={() => updateWithdrawal(w, 'Rejected')} style={dangerButton}>Reject &amp; refund</button></div>}</td></tr>; })}</tbody></table>{!(referralAdmin?.withdrawals || []).length && <p style={{ color: '#64748B' }}>No withdrawal requests yet.</p>}</div></section>
        <section style={{ background: '#fff', border: '1px solid #E2E8F0', borderRadius: 14, padding: 20 }}><h2 style={{ margin: '0 0 12px', fontSize: 18 }}>Member referral limits</h2><div style={{ overflowX: 'auto' }}><table style={adminTable}><thead><tr>{['Member','Referral code','Category','Custom limit','Used','Actions'].map((x)=><th key={x} style={adminTh}>{x}</th>)}</tr></thead><tbody>{(referralAdmin?.users || []).map((person)=><tr key={person._id}><td style={adminTd}>{person.name}<div style={{ color: '#64748B', fontSize: 12 }}>{person.phone || person.email}</div></td><td style={adminTd}>{person.referralCode || '—'}</td><td style={adminTd}><select value={person.referralCategory || 'Normal'} onChange={(e) => patchUser(person, { category: e.target.value })} style={adminInput}>{(config.categories || []).map((x) => <option key={x.name} value={x.name}>{x.name}</option>)}</select></td><td style={adminTd}><input type="number" placeholder="Default" defaultValue={person.referralLimitOverride ?? ''} onBlur={(e) => patchUser(person, { limit: e.target.value === '' ? null : Number(e.target.value) })} style={{ ...adminInput, width: 100 }}/></td><td style={adminTd}>{person.referralLimitUsed || 0}</td><td style={adminTd}><button onClick={() => patchUser(person, { reset: true })} style={smallButton}>Reset used count</button></td></tr>)}</tbody></table></div></section>
        <section style={{ background: '#fff', border: '1px solid #E2E8F0', borderRadius: 14, padding: 20 }}><h2 style={{ margin: '0 0 12px', fontSize: 18 }}>Referral reward status</h2><div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 8, marginBottom: 12 }}><input value={referralSearch} onChange={(e) => setReferralSearch(e.target.value)} placeholder="Search name or referral code" style={adminInput}/><select value={referralStatusFilter} onChange={(e) => setReferralStatusFilter(e.target.value)} style={adminInput}>{['All','Pending','Eligible','Approved','Credited','Rejected','Reversed'].map((x)=><option key={x}>{x}</option>)}</select><select value={referralCategoryFilter} onChange={(e) => setReferralCategoryFilter(e.target.value)} style={adminInput}><option>All</option>{(config.categories || []).map((x)=><option key={x.name}>{x.name}</option>)}</select><input type="date" value={referralDateFrom} onChange={(e) => setReferralDateFrom(e.target.value)} style={adminInput}/><input type="date" value={referralDateTo} onChange={(e) => setReferralDateTo(e.target.value)} style={adminInput}/></div><div style={{ overflowX: 'auto' }}><table style={adminTable}><thead><tr>{['Referrer','New customer','Code','Order ID','Rewards','Status','Actions'].map((x)=><th key={x} style={adminTh}>{x}</th>)}</tr></thead><tbody>{filteredReferrals.map((r)=><tr key={r._id}><td style={adminTd}>{r.referrerName}</td><td style={adminTd}>{r.referredName}</td><td style={adminTd}>{r.referralCode}</td><td style={adminTd}>{r.qualifyingOrderId || '—'}</td><td style={adminTd}>₹{Number(r.referrerReward).toLocaleString('en-IN')} / ₹{Number(r.referredReward).toLocaleString('en-IN')}</td><td style={adminTd}>{r.status}</td><td style={adminTd}>{['Pending','Eligible'].includes(r.status) && <button onClick={async () => { await api.updateReferralStatus(r._id, 'Rejected'); loadReferralAdmin(); }} style={dangerButton}>Reject</button>}{r.status === 'Credited' && <button onClick={async () => { await api.updateReferralStatus(r._id, 'Reversed'); loadReferralAdmin(); }} style={dangerButton}>Reverse</button>}</td></tr>)}</tbody></table>{!filteredReferrals.length && <p style={{ color: '#64748B' }}>No referrals match these filters.</p>}</div></section>
      </>}
    </div>;
  }

  function renderMilestonesView() {
    const config = milestoneConfig || { enabled: false, tiers: [] };
    const setConfig = (key, value) => setMilestoneConfig((current) => ({ ...current, [key]: value }));
    const updateTier = (index, key, value) => {
      const tiers = [...(config.tiers || [])];
      tiers[index] = { ...tiers[index], [key]: key === 'label' ? value : Number(value) };
      setConfig('tiers', tiers);
    };
    const addTier = () => setConfig('tiers', [...(config.tiers || []), { id: `tier_${Date.now()}`, label: '', thresholdAmount: 0, giftAmount: 0 }]);
    const removeTier = (index) => setConfig('tiers', (config.tiers || []).filter((_, i) => i !== index));
    const saveConfig = async () => {
      const tiers = config.tiers || [];
      if (tiers.some((t) => !(Number(t.thresholdAmount) > 0))) return addToast('Every tier needs a purchase amount greater than 0', 'error');
      setMilestoneSaving(true);
      try {
        const saved = await api.saveMilestoneConfig({ enabled: Boolean(config.enabled), tiers });
        setMilestoneConfig(saved.data);
        addToast('Purchase milestone settings saved', 'success');
      } catch (e) {
        addToast(e.message || 'Could not save settings', 'error');
      } finally {
        setMilestoneSaving(false);
      }
    };
    const sortedTiers = [...(config.tiers || [])].sort((a, b) => Number(a.thresholdAmount) - Number(b.thresholdAmount));

    return (
      <div style={{ display: 'grid', gap: 18, color: '#0F172A' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 25, fontWeight: 850 }}>Purchase Milestones</h1>
            <p style={{ color: '#64748B', margin: '6px 0 0' }}>
              Reward loyal customers automatically: once a customer's total completed-order spend crosses a tier, their wallet is credited with that tier's gift - shown live in their order history.
            </p>
          </div>
          <button onClick={loadMilestoneConfig} style={{ padding: '9px 13px', background: '#fff', border: '1px solid #CBD5E1', borderRadius: 9, cursor: 'pointer', display: 'flex', gap: 7, alignItems: 'center' }}>
            <RefreshCw size={15} /> Refresh
          </button>
        </div>

        {milestoneLoading ? (
          <div style={{ padding: 55, textAlign: 'center', color: '#64748B' }}>Loading purchase milestone settings…</div>
        ) : (
          <section style={{ background: '#fff', border: '1px solid #E2E8F0', borderRadius: 14, padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 style={{ margin: 0, fontSize: 18 }}>Spend tiers</h2>
              <label style={{ display: 'flex', gap: 9, alignItems: 'center', fontWeight: 700 }}>
                <input type="checkbox" checked={Boolean(config.enabled)} onChange={(e) => setConfig('enabled', e.target.checked)} /> Program enabled
              </label>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr 1fr auto', gap: 8, color: '#64748B', fontSize: 11, marginBottom: 6 }}>
              <span>Label (shown to the customer)</span>
              <span>Purchase amount required (₹)</span>
              <span>Gift amount (₹)</span>
              <span />
            </div>
            {sortedTiers.map((tier) => {
              const index = (config.tiers || []).findIndex((t) => t.id === tier.id);
              return (
                <div key={tier.id} style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr 1fr auto', gap: 8, marginBottom: 8 }}>
                  <input value={tier.label || ''} placeholder="e.g. Builder's Bonus" onChange={(e) => updateTier(index, 'label', e.target.value)} style={adminInput} />
                  <input type="number" value={tier.thresholdAmount ?? 0} onChange={(e) => updateTier(index, 'thresholdAmount', e.target.value)} style={adminInput} />
                  <input type="number" value={tier.giftAmount ?? 0} onChange={(e) => updateTier(index, 'giftAmount', e.target.value)} style={adminInput} />
                  <button onClick={() => removeTier(index)} style={dangerButton}>Remove</button>
                </div>
              );
            })}
            {!sortedTiers.length && <p style={{ color: '#64748B', fontSize: 13 }}>No tiers configured yet - add one below, e.g. "Spend ₹50,000 → ₹2,500 gift".</p>}

            <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
              <button onClick={addTier} style={smallButton}>+ Add tier</button>
              <button disabled={milestoneSaving} onClick={saveConfig} style={{ ...smallButton, background: '#0B2947', color: '#fff', borderColor: '#0B2947' }}>
                {milestoneSaving ? 'Saving…' : 'Save milestone settings'}
              </button>
            </div>
          </section>
        )}
      </div>
    );
  }

  function renderPartnerCodesView() {
    const openCreateForm = () => {
      setPartnerCodeForm({ ownerUserId: '', commissionPercent: '', minOrderValue: '', note: '' });
      setPartnerCodeOwnerSearch('');
      setIsPartnerCodeFormOpen(true);
    };

    const handleCreatePartnerCode = async (e) => {
      e.preventDefault();
      if (!partnerCodeForm.ownerUserId) return addToast('Choose which account owns this code', 'error');
      const percent = Number(partnerCodeForm.commissionPercent);
      if (!(percent > 0) || percent > 100) return addToast('Commission must be a percentage between 0 and 100', 'error');
      setPartnerCodeSaving(true);
      try {
        await api.createAdminPartnerCode({
          ownerUserId: partnerCodeForm.ownerUserId,
          commissionPercent: percent,
          minOrderValue: Math.max(0, Number(partnerCodeForm.minOrderValue) || 0),
          note: partnerCodeForm.note || '',
        });
        addToast('Partner code created', 'success');
        setIsPartnerCodeFormOpen(false);
        loadPartnerCodes();
      } catch (e2) {
        addToast(e2.message || 'Could not create partner code', 'error');
      } finally {
        setPartnerCodeSaving(false);
      }
    };

    const toggleActive = async (code, isActive) => {
      try {
        await api.updateAdminPartnerCode(code, { isActive: !isActive });
        setPartnerCodes((prev) => prev.map((c) => (c.code === code ? { ...c, isActive: !isActive } : c)));
      } catch (e2) {
        addToast(e2.message || 'Could not update partner code', 'error');
      }
    };

    const handleDelete = async (code) => {
      if (!window.confirm(`Delete partner code "${code}"? Commissions already paid are not reversed.`)) return;
      try {
        await api.deleteAdminPartnerCode(code);
        setPartnerCodes((prev) => prev.filter((c) => c.code !== code));
        addToast('Partner code deleted', 'info');
      } catch (e2) {
        addToast(e2.message || 'Could not delete partner code', 'error');
      }
    };

    return (
      <div style={{ display: 'grid', gap: 18, color: '#0F172A' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 25, fontWeight: 850 }}>Partner Codes</h1>
            <p style={{ color: '#64748B', margin: '6px 0 0', maxWidth: 640 }}>
              Give a code to a service partner (e.g. a plumber or electrician). When a customer they refer places a qualifying order with that code, the partner - not the customer - gets a percentage of the order credited straight to their wallet.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={loadPartnerCodes} style={{ padding: '9px 13px', background: '#fff', border: '1px solid #CBD5E1', borderRadius: 9, cursor: 'pointer', display: 'flex', gap: 7, alignItems: 'center' }}>
              <RefreshCw size={15} /> Refresh
            </button>
            <button onClick={openCreateForm} style={{ ...smallButton, background: '#0B2947', color: '#fff', borderColor: '#0B2947' }}>
              + Create partner code
            </button>
          </div>
        </div>

        {isPartnerCodeFormOpen && (
          <section style={{ background: '#fff', border: '1px solid #E2E8F0', borderRadius: 14, padding: 20 }}>
            <form onSubmit={handleCreatePartnerCode} style={{ display: 'grid', gap: 14, maxWidth: 520 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                  Service partner's account
                </label>
                <input
                  type="search"
                  placeholder="Search by name, mobile, or user ID"
                  value={partnerCodeOwnerSearch}
                  onChange={(e) => { setPartnerCodeOwnerSearch(e.target.value); setPartnerCodeForm((f) => ({ ...f, ownerUserId: '' })); }}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.88rem', marginBottom: '6px' }}
                />
                <select
                  value={partnerCodeForm.ownerUserId}
                  onChange={(e) => {
                    const selected = partnerCodeUsers.find((u) => String(u._id || u.id) === e.target.value);
                    setPartnerCodeForm((f) => ({ ...f, ownerUserId: e.target.value }));
                    setPartnerCodeOwnerSearch(selected ? `${selected.name || 'Customer'} · ${selected.phone || selected.id}` : '');
                  }}
                  style={{ ...adminInput, width: '100%' }}
                  disabled={partnerCodeUsersLoading}
                >
                  <option value="">{partnerCodeUsersLoading ? 'Loading accounts…' : 'Select an account'}</option>
                  {partnerCodeUsers.filter((u) => {
                    const search = partnerCodeOwnerSearch.trim().toLowerCase();
                    return !search || [u.name, u.phone, u.id, u._id].some((v) => String(v || '').toLowerCase().includes(search));
                  }).map((u) => <option key={u._id || u.id} value={u._id || u.id}>{u.name || 'Customer'} · {u.phone || u.id || u._id}</option>)}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                    Commission (%)
                  </label>
                  <input type="number" min="0" max="100" step="0.5" placeholder="e.g. 5" value={partnerCodeForm.commissionPercent} onChange={(e) => setPartnerCodeForm((f) => ({ ...f, commissionPercent: e.target.value }))} style={{ ...adminInput, width: '100%' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                    Minimum order value (₹)
                  </label>
                  <input type="number" min="0" placeholder="e.g. 50000" value={partnerCodeForm.minOrderValue} onChange={(e) => setPartnerCodeForm((f) => ({ ...f, minOrderValue: e.target.value }))} style={{ ...adminInput, width: '100%' }} />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                  Note (internal, optional)
                </label>
                <input type="text" placeholder="e.g. Ramesh - Plumber, Indore" value={partnerCodeForm.note} onChange={(e) => setPartnerCodeForm((f) => ({ ...f, note: e.target.value }))} style={{ ...adminInput, width: '100%' }} />
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                <button type="submit" disabled={partnerCodeSaving} style={{ ...smallButton, background: '#0B2947', color: '#fff', borderColor: '#0B2947' }}>
                  {partnerCodeSaving ? 'Creating…' : 'Create code'}
                </button>
                <button type="button" onClick={() => setIsPartnerCodeFormOpen(false)} style={smallButton}>Cancel</button>
              </div>
            </form>
          </section>
        )}

        {partnerCodesLoading ? (
          <div style={{ padding: 55, textAlign: 'center', color: '#64748B' }}>Loading partner codes…</div>
        ) : (
          <section style={{ background: '#fff', border: '1px solid #E2E8F0', borderRadius: 14, padding: 20, overflowX: 'auto' }}>
            {!partnerCodes.length ? (
              <p style={{ color: '#64748B', fontSize: 13 }}>No partner codes yet - create one above and hand it to a service partner.</p>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ textAlign: 'left', color: '#64748B', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    <th style={{ padding: '8px 6px' }}>Code</th>
                    <th style={{ padding: '8px 6px' }}>Owner</th>
                    <th style={{ padding: '8px 6px' }}>Commission</th>
                    <th style={{ padding: '8px 6px' }}>Min. order</th>
                    <th style={{ padding: '8px 6px' }}>Uses</th>
                    <th style={{ padding: '8px 6px' }}>Total paid</th>
                    <th style={{ padding: '8px 6px' }}>Status</th>
                    <th style={{ padding: '8px 6px' }} />
                  </tr>
                </thead>
                <tbody>
                  {partnerCodes.map((c) => (
                    <tr key={c.code} style={{ borderTop: '1px solid #F1F5F9' }}>
                      <td style={{ padding: '10px 6px', fontWeight: 800, letterSpacing: '0.5px' }}>{c.code}</td>
                      <td style={{ padding: '10px 6px' }}>{c.ownerName || c.ownerUserId}</td>
                      <td style={{ padding: '10px 6px' }}>{c.commissionPercent}%</td>
                      <td style={{ padding: '10px 6px' }}>₹{Number(c.minOrderValue || 0).toLocaleString('en-IN')}</td>
                      <td style={{ padding: '10px 6px' }}>{c.usageCount || 0}</td>
                      <td style={{ padding: '10px 6px' }}>₹{Number(c.totalCommissionPaid || 0).toLocaleString('en-IN')}</td>
                      <td style={{ padding: '10px 6px' }}>
                        <button onClick={() => toggleActive(c.code, c.isActive !== false)} style={{ padding: '4px 10px', borderRadius: 999, border: 'none', fontWeight: 700, fontSize: 11, cursor: 'pointer', background: c.isActive !== false ? '#DCFCE7' : '#FEE2E2', color: c.isActive !== false ? '#15803D' : '#B91C1C' }}>
                          {c.isActive !== false ? 'Active' : 'Inactive'}
                        </button>
                      </td>
                      <td style={{ padding: '10px 6px' }}>
                        <button onClick={() => handleDelete(c.code)} style={dangerButton}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        )}
      </div>
    );
  }

  function renderAdminUsersView() {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: theme.textDark }}>Admin Access Control</h1>
        <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', border: `1px solid ${theme.cardBorder}`, padding: '1.25rem' }}>
          <p style={{ color: theme.textMuted }}>Manage administrator roles, privileges, and API keys.</p>
        </div>
      </div>
    );
  }

  function renderSystemLogsView() {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: theme.textDark }}>Real-time System Audit Logs</h1>
        <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', border: `1px solid ${theme.cardBorder}`, padding: '1.25rem' }}>
          <p style={{ color: theme.textMuted }}>Live audit stream of material price edits, inventory drops, and technician bookings.</p>
        </div>
      </div>
    );
  }
}

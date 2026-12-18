import React, { useState, useRef, useEffect } from 'react';
import {
  Search,
  MapPin,
  Heart,
  ShoppingCart,
  User,
  Phone,
  ShieldCheck,
  Truck,
  ChevronDown,
  Layers,
  Sparkles,
  ArrowRight,
  Clock,
  X,
  Bell,
  Gift,
  Wrench,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import Logo from './Logo';
import LanguageSwitcher from './LanguageSwitcher';
import { Sliders } from 'lucide-react';

export const Header = () => {
  const {
    navigateTo,
    currentView,
    cartItemCount,
    cartSubtotal,
    wishlist,
    t,
    currentCity,
    currentPincode,
    setIsLocationModalOpen,
    user,
    openLoginModal,
    logout,
    products,
    categories,
    siteSettings,
    notifications,
    getNotificationPermission,
    requestNotificationPermission,
    registerPushToken,
    translateDynamic,
    language,
  } = useStore();

  // Translate admin-entered category names for display only (the original English
  // `categories` data is never touched) - one batched call for the whole nav strip.
  const [categoryNames, setCategoryNames] = useState({});
  useEffect(() => {
    const names = (categories || []).map((c) => c.name).filter(Boolean);
    if (!names.length) return;
    translateDynamic(names).then(setCategoryNames);
  }, [categories, language]); // eslint-disable-line react-hooks/exhaustive-deps

  const unreadNotifCount = (notifications || []).filter((n) => n.unread).length;

  // A definite click, so this is a good moment to ask for push permission if the
  // browser hasn't been asked yet - it never hurts to ask again here since we only do
  // it once per undecided state, and going to the bell is exactly what someone wanting
  // alerts would do anyway.
  const handleBellClick = () => {
    if (user && getNotificationPermission() === 'default') {
      requestNotificationPermission().then((result) => {
        if (result === 'granted') registerPushToken('user');
      });
    }
    navigateTo('notifications');
  };

  const [searchFocused, setSearchFocused] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [accountDropdownOpen, setAccountDropdownOpen] = useState(false);
  const searchRef = useRef(null);

  // Live filtered suggestions using reactive store state
  const matchingProducts = searchTerm.trim()
    ? (products || []).filter(
        (p) =>
          p.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          p.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          p.brand?.toLowerCase().includes(searchTerm.toLowerCase())
      ).slice(0, 5)
    : [];

  const matchingCategories = searchTerm.trim()
    ? (categories || []).filter((c) =>
        c.name?.toLowerCase().includes(searchTerm.toLowerCase())
      ).slice(0, 3)
    : [];

  // Close search dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchSubmit = (e) => {
    e?.preventDefault();
    if (searchTerm.trim()) {
      navigateTo('search', { query: searchTerm });
      setSearchFocused(false);
    }
  };

  const handleSelectProduct = (product) => {
    navigateTo('product-details', { product });
    setSearchFocused(false);
    setSearchTerm('');
  };

  const handleSelectCategory = (catSlug) => {
    navigateTo('category-products', { slug: catSlug });
    setSearchFocused(false);
    setSearchTerm('');
  };

  return (
    <header className="hide-on-mobile" style={{ backgroundColor: '#FFFFFF', borderBottom: '1px solid var(--border-subtle)', position: 'sticky', top: 0, zIndex: 1000, boxShadow: 'var(--shadow-xs)' }}>
      {/* 2. Main Header Bar */}
      <div style={{ padding: '12px 0' }}>
        <div className="container desktop-header-inner flex items-center justify-between gap-6">
          {/* MISTRI Brand Logo */}
          <div style={{ flexShrink: 0 }}>
            <Logo onClick={() => navigateTo('home')} size="medium" />
          </div>

          {/* Location Delivery Selector */}
          <div
            className="desktop-header-location"
            onClick={() => setIsLocationModalOpen(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '6px 14px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--bg-surface)',
              border: '1.5px solid var(--border-subtle)',
              cursor: 'pointer',
              flexShrink: 0,
              transition: 'var(--transition)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = 'var(--brand-orange)';
              e.currentTarget.style.backgroundColor = '#FFFFFF';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'var(--border-subtle)';
              e.currentTarget.style.backgroundColor = 'var(--bg-surface)';
            }}
          >
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                backgroundColor: 'var(--light-orange)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--primary-orange)',
                flexShrink: 0,
              }}
            >
              <Truck size={18} strokeWidth={2.2} />
            </div>
            <div className="desktop-header-location-content" style={{ display: 'flex', flexDirection: 'column', lineHeight: '1.2' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <span className="desktop-header-location-label" style={{ fontSize: '0.92rem', fontWeight: '800', color: 'var(--primary-navy)' }}>
                  Deliver to:
                </span>
                <ChevronDown size={14} color="var(--primary-navy)" strokeWidth={2.5} />
              </div>
              <span className="desktop-header-location-pincode" style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', fontWeight: '600' }}>
                {currentCity} ({currentPincode || '452005'})
              </span>
            </div>
          </div>

          {/* Large Search Bar with Live Autocomplete */}
          <div ref={searchRef} className="desktop-header-search" style={{ flex: 1, maxWidth: '580px', minWidth: '180px', position: 'relative' }}>
            <form onSubmit={handleSearchSubmit} style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <input
                type="text"
                placeholder="Search for cement, steel, tiles, pipes, paint, tools..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                style={{
                  width: '100%',
                  height: '46px',
                  padding: '0 48px 0 16px',
                  backgroundColor: 'var(--bg-surface)',
                  border: '1.5px solid',
                  borderColor: searchFocused ? 'var(--primary-orange)' : 'var(--border-medium)',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '0.925rem',
                  color: 'var(--text-primary)',
                  boxShadow: searchFocused ? '0 0 0 3px var(--orange-subtle)' : 'none',
                  transition: 'var(--transition)',
                }}
              />
              <button
                type="submit"
                style={{
                  position: 'absolute',
                  right: '4px',
                  top: '4px',
                  width: '38px',
                  height: '38px',
                  backgroundColor: 'var(--primary-orange)',
                  borderRadius: 'var(--radius-xs)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#FFFFFF',
                  cursor: 'pointer',
                  border: 'none',
                }}
              >
                <Search size={18} />
              </button>
            </form>

            {/* Live Autocomplete Dropdown */}
            {searchFocused && (
              <div
                style={{
                  position: 'absolute',
                  top: '52px',
                  left: 0,
                  right: 0,
                  backgroundColor: '#FFFFFF',
                  borderRadius: 'var(--radius-md)',
                  boxShadow: 'var(--shadow-lg)',
                  border: '1px solid var(--border-subtle)',
                  padding: '1rem',
                  zIndex: 2000,
                  maxHeight: '420px',
                  overflowY: 'auto',
                }}
              >
                {searchTerm.trim() ? (
                  <div>
                    {/* Matching Categories */}
                    {matchingCategories.length > 0 && (
                      <div style={{ marginBottom: '0.85rem' }}>
                        <div style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.4rem' }}>
                          Matching Categories
                        </div>
                        {matchingCategories.map((cat) => (
                          <div
                            key={cat.id}
                            onClick={() => handleSelectCategory(cat.slug)}
                            style={{
                              padding: '6px 8px',
                              borderRadius: '4px',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              fontSize: '0.875rem',
                              color: 'var(--primary-navy)',
                              fontWeight: '600',
                            }}
                            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--navy-subtle)')}
                            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                          >
                            <span>{cat.name}</span>
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{cat.itemCount}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Matching Products */}
                    <div>
                      <div style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.4rem' }}>
                        Products
                      </div>
                      {matchingProducts.length > 0 ? (
                        matchingProducts.map((p) => (
                          <div
                            key={p.id}
                            onClick={() => handleSelectProduct(p)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '12px',
                              padding: '8px',
                              borderRadius: '6px',
                              cursor: 'pointer',
                              borderBottom: '1px solid var(--border-subtle)',
                            }}
                            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-surface)')}
                            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                          >
                            <img src={p.image} alt={p.name} style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '4px' }} />
                            <div style={{ flex: 1 }}>
                              <div style={{ fontSize: '0.875rem', fontWeight: '600', color: 'var(--text-primary)' }}>{p.name}</div>
                              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{p.brand} • {p.unit}</div>
                            </div>
                            <div style={{ fontSize: '0.9rem', fontWeight: '800', color: 'var(--primary-orange)' }}>
                              ₹{p.price}
                            </div>
                          </div>
                        ))
                      ) : (
                        <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', padding: '8px 0' }}>
                          No exact products found for "{searchTerm}". Press Enter to view all results.
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div>
                    <div style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.5rem' }}>
                      Popular Construction Searches
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '1rem' }}>
                      {['UltraTech OPC 53', 'Tata Tiscon 550D', 'AAC Blocks', 'Kajaria 600x1200', 'Asian Paints Apex', 'Havells FR Wire', 'Supreme SWR Pipe', 'M-Sand'].map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => {
                            setSearchTerm(item);
                            navigateTo('search', { query: item });
                            setSearchFocused(false);
                          }}
                          style={{
                            padding: '4px 10px',
                            background: 'var(--bg-surface)',
                            borderRadius: 'var(--radius-full)',
                            fontSize: '0.8rem',
                            color: 'var(--text-primary)',
                            cursor: 'pointer',
                            border: '1px solid var(--border-subtle)',
                          }}
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Quick Action Icons: Notifications, Wishlist, My Orders, Cart, Account */}
          <div className="flex items-center gap-4 desktop-header-actions">
            {/* Notifications */}
            {user && (
              <button
                onClick={handleBellClick}
                className="desktop-header-action-btn"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '2px',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: currentView === 'notifications' ? 'var(--primary-orange)' : 'var(--text-primary)',
                  position: 'relative',
                  padding: '4px 8px',
                }}
              >
                <div style={{ position: 'relative' }}>
                  <Bell size={22} fill={unreadNotifCount > 0 ? '#F47721' : 'none'} color={unreadNotifCount > 0 ? '#F47721' : 'currentColor'} />
                  {unreadNotifCount > 0 && (
                    <span
                      style={{
                        position: 'absolute',
                        top: '-6px',
                        right: '-8px',
                        backgroundColor: 'var(--primary-orange)',
                        color: '#FFFFFF',
                        fontSize: '0.65rem',
                        fontWeight: '800',
                        width: '16px',
                        height: '16px',
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {unreadNotifCount > 9 ? '9+' : unreadNotifCount}
                    </span>
                  )}
                </div>
                <span className="desktop-header-action-label" style={{ fontSize: '0.72rem', fontWeight: '600' }}>Alerts</span>
              </button>
            )}

            {/* Language Switcher */}
            <div className="desktop-header-action-btn" style={{ display: 'flex', alignItems: 'center', padding: '4px 8px' }}>
              <LanguageSwitcher />
            </div>

            {/* Wishlist */}
            <button
              onClick={() => navigateTo('wishlist')}
              className="desktop-header-action-btn"
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '2px',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: currentView === 'wishlist' ? 'var(--primary-orange)' : 'var(--text-primary)',
                position: 'relative',
                padding: '4px 8px',
              }}
            >
              <div style={{ position: 'relative' }}>
                <Heart size={22} fill={wishlist.length > 0 ? '#F47721' : 'none'} color={wishlist.length > 0 ? '#F47721' : 'currentColor'} />
                {wishlist.length > 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      top: '-6px',
                      right: '-8px',
                      backgroundColor: 'var(--primary-orange)',
                      color: '#FFFFFF',
                      fontSize: '0.65rem',
                      fontWeight: '800',
                      width: '16px',
                      height: '16px',
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {wishlist.length}
                  </span>
                )}
              </div>
              <span className="desktop-header-action-label" style={{ fontSize: '0.72rem', fontWeight: '600' }}>{t('nav.wishlist')}</span>
            </button>

            {/* My Orders */}
            <button
              onClick={() => navigateTo('orders')}
              className="desktop-header-action-btn"
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '2px',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: currentView === 'orders' ? 'var(--primary-orange)' : 'var(--text-primary)',
                padding: '4px 8px',
              }}
            >
              <Truck size={22} />
              <span className="desktop-header-action-label" style={{ fontSize: '0.72rem', fontWeight: '600' }}>{t('nav.orders')}</span>
            </button>

            {/* Shopping Cart Button with Live Counter & Total */}
            <button
              onClick={() => navigateTo('cart')}
              className="desktop-header-cart-btn"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                backgroundColor: 'var(--primary-navy)',
                color: '#FFFFFF',
                padding: '8px 14px',
                borderRadius: 'var(--radius-sm)',
                cursor: 'pointer',
                boxShadow: 'var(--shadow-xs)',
                transition: 'var(--transition)',
                flexShrink: 0,
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--dark-navy)')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'var(--primary-navy)')}
            >
              <div style={{ position: 'relative' }}>
                <ShoppingCart size={20} />
                {cartItemCount > 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      top: '-8px',
                      right: '-10px',
                      backgroundColor: 'var(--primary-orange)',
                      color: '#FFFFFF',
                      fontSize: '0.68rem',
                      fontWeight: '800',
                      padding: '2px 5px',
                      borderRadius: '9999px',
                      lineHeight: 1,
                    }}
                  >
                    {cartItemCount}
                  </span>
                )}
              </div>
              <div className="desktop-header-cart-info" style={{ textAlign: 'left', lineHeight: '1.1' }}>
                <div className="desktop-header-cart-label" style={{ fontSize: '0.65rem', textTransform: 'uppercase', color: 'var(--light-orange)' }}>Site Cart</div>
                <div style={{ fontSize: '0.85rem', fontWeight: '800' }}>₹{cartSubtotal.toLocaleString()}</div>
              </div>
            </button>

            {/* Account / User Profile */}
            <div style={{ position: 'relative' }}>
              {user ? (
                <div>
                  <button
                    onClick={() => setAccountDropdownOpen(!accountDropdownOpen)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      background: 'var(--bg-surface)',
                      border: '1.5px solid var(--border-subtle)',
                      padding: '5px 10px',
                      borderRadius: 'var(--radius-sm)',
                      cursor: 'pointer',
                      transition: 'var(--transition)',
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.borderColor = 'var(--brand-orange)'}
                    onMouseLeave={(e) => e.currentTarget.style.borderColor = 'var(--border-subtle)'}
                  >
                    <div style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '50%',
                      background: 'var(--primary-navy)',
                      color: '#FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: '800',
                      fontSize: '0.8rem',
                    }}>
                      {user.name?.charAt(0) || 'U'}
                    </div>
                    <div style={{ textAlign: 'left', lineHeight: '1.1' }}>
                      <div style={{ fontSize: '0.65rem', color: 'var(--primary-orange)', fontWeight: '700' }}>
                        {user.role?.includes('Contractor') ? 'Gold Builder' : 'Account'}
                      </div>
                      <div style={{ fontSize: '0.8rem', fontWeight: '800', color: 'var(--text-primary)', maxWidth: '90px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {user.name?.split(' ')[0] || 'User'}
                      </div>
                    </div>
                    <ChevronDown size={14} color="var(--text-secondary)" />
                  </button>

                  {/* Account Dropdown Menu */}
                  {accountDropdownOpen && (
                    <div
                      style={{
                        position: 'absolute',
                        right: 0,
                        top: '110%',
                        backgroundColor: '#FFFFFF',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: '10px',
                        boxShadow: '0 10px 25px rgba(8, 39, 76, 0.15)',
                        width: '220px',
                        padding: '0.5rem',
                        zIndex: 100,
                      }}
                      onMouseLeave={() => setAccountDropdownOpen(false)}
                    >
                      <div style={{ padding: '0.5rem 0.75rem', borderBottom: '1px solid var(--border-subtle)', marginBottom: '4px' }}>
                        <div style={{ fontSize: '0.85rem', fontWeight: '800', color: 'var(--primary-navy)' }}>{user.name}</div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>{user.email || user.phone}</div>
                      </div>

                      <button
                        onClick={() => { navigateTo('profile'); setAccountDropdownOpen(false); }}
                        style={{ width: '100%', padding: '0.5rem 0.75rem', background: 'transparent', border: 'none', textAlign: 'left', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: 'var(--text-primary)', cursor: 'pointer', borderRadius: '6px' }}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--bg-surface)'}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                      >
                        <User size={15} color="var(--primary-navy)" />
                        <span>{t('account.profile')}</span>
                      </button>

                      <button
                        onClick={() => { navigateTo('orders'); setAccountDropdownOpen(false); }}
                        style={{ width: '100%', padding: '0.5rem 0.75rem', background: 'transparent', border: 'none', textAlign: 'left', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: 'var(--text-primary)', cursor: 'pointer', borderRadius: '6px' }}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--bg-surface)'}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                      >
                        <Truck size={15} color="var(--primary-orange)" />
                        <span>{t('account.myOrders')}</span>
                      </button>

                      <button
                        onClick={() => { navigateTo('referrals'); setAccountDropdownOpen(false); }}
                        style={{ width: '100%', padding: '0.5rem 0.75rem', background: 'transparent', border: 'none', textAlign: 'left', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: 'var(--text-primary)', cursor: 'pointer', borderRadius: '6px' }}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--bg-surface)'}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                      >
                        <Gift size={15} color="#E88916" />
                        <span>{t('account.myReferrals')}</span>
                      </button>

                      <button
                        onClick={() => { navigateTo('addresses'); setAccountDropdownOpen(false); }}
                        style={{ width: '100%', padding: '0.5rem 0.75rem', background: 'transparent', border: 'none', textAlign: 'left', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: 'var(--text-primary)', cursor: 'pointer', borderRadius: '6px' }}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--bg-surface)'}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                      >
                        <MapPin size={15} color="#10B981" />
                        <span>{t('account.myAddresses')}</span>
                      </button>

                      <div style={{ height: '1px', backgroundColor: 'var(--border-subtle)', margin: '4px 0' }} />

                      <button
                        onClick={() => { logout(); setAccountDropdownOpen(false); }}
                        style={{ width: '100%', padding: '0.5rem 0.75rem', background: 'transparent', border: 'none', textAlign: 'left', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: '#DC2626', cursor: 'pointer', borderRadius: '6px' }}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#FEF2F2'}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                      >
                        <span>{t('account.logout')}</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <button
                  onClick={() => openLoginModal('login')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    backgroundColor: 'var(--primary-orange)',
                    color: '#FFFFFF',
                    border: 'none',
                    padding: '8px 14px',
                    borderRadius: 'var(--radius-sm)',
                    cursor: 'pointer',
                    fontWeight: '700',
                    fontSize: '0.82rem',
                    boxShadow: '0 2px 6px rgba(241, 90, 36, 0.3)',
                    transition: 'var(--transition)',
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--primary-orange-hover)'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'var(--primary-orange)'}
                >
                  <User size={15} />
                  <span>{t('account.loginRegister')}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Announcement Ticker (admin-set in Settings > Store Identity) - below the search bar */}
      {siteSettings.tickerMessage && (
        <div className="qc-ticker-strip" style={{ backgroundColor: 'var(--primary-navy)', borderColor: 'var(--primary-navy)' }}>
          <div className="qc-ticker-content" style={{ color: '#FFFFFF', fontSize: '0.8rem', fontWeight: '700' }}>
            <span>{siteSettings.tickerMessage}</span>
            <span>{siteSettings.tickerMessage}</span>
          </div>
        </div>
      )}

      {/* 3. Mega Category Bar */}
      <nav style={{ backgroundColor: 'var(--primary-navy)', color: '#FFFFFF' }}>
        <div className="container" style={{ display: 'flex', alignItems: 'center', overflowX: 'auto', scrollbarWidth: 'none' }}>
          {/* All Categories Button */}
          <button
            onClick={() => navigateTo('categories')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: 'var(--primary-orange)',
              color: '#FFFFFF',
              padding: '10px 16px',
              fontWeight: '700',
              fontSize: '0.85rem',
              cursor: 'pointer',
              border: 'none',
              flexShrink: 0,
            }}
          >
            <Layers size={16} />
            <span>{t('nav.allCategories')}</span>
          </button>

          {/* Services Button */}
          <button
            onClick={() => navigateTo('services')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              background: 'none',
              color: '#FFFFFF',
              padding: '10px 14px',
              fontWeight: '700',
              fontSize: '0.835rem',
              cursor: 'pointer',
              border: 'none',
              flexShrink: 0,
            }}
          >
            <Wrench size={15} />
            <span>{t('nav.services').toUpperCase()}</span>
          </button>

          {/* Category Links - every active category, not just the first 10; the bar
              already scrolls horizontally so nothing an admin added is hidden here. */}
          <div className="desktop-header-category-strip" style={{ display: 'flex', alignItems: 'center', flexWrap: 'nowrap', gap: '2px', paddingLeft: '8px', flex: 1, overflowX: 'auto', scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
            {(categories || []).map((cat) => (
              <button
                key={cat.id}
                onClick={() => handleSelectCategory(cat.slug)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#E8EFF6',
                  padding: '10px 12px',
                  fontSize: '0.835rem',
                  fontWeight: '600',
                  whiteSpace: 'nowrap',
                  cursor: 'pointer',
                  transition: 'var(--transition)',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = '#F47721';
                  e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.06)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = '#E8EFF6';
                  e.currentTarget.style.backgroundColor = 'transparent';
                }}
              >
                {categoryNames[cat.name] || cat.name}
              </button>
            ))}
          </div>

          {/* Quick Admin Dashboard Shortcut in Category Bar */}
          <button
            onClick={() => navigateTo('admin')}
            style={{
              backgroundColor: 'rgba(255,255,255,0.1)',
              border: 'none',
              color: '#FFF',
              padding: '8px 12px',
              fontSize: '0.78rem',
              fontWeight: '700',
              borderRadius: '6px',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--primary-orange)')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.1)')}
          >
            <Sliders size={14} />
            <span>Admin Hub</span>
          </button>
        </div>
      </nav>
    </header>
  );
};

export default Header;

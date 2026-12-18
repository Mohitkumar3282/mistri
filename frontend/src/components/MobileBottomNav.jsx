import React from 'react';
import { Home, LayoutGrid, ClipboardList, User, Flame, Wrench } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const MobileBottomNav = () => {
  const { currentView, navigateTo, orders, user, setIsQuotationOpen, openLoginModal, t } = useStore();

  const activeOrdersCount = orders.filter((o) => o.statusCode !== 'delivered' && o.statusCode !== 'cancelled').length;

  const isHomeActive = currentView === 'home';
  const isCategoriesActive = currentView === 'categories' || currentView === 'category-products' || currentView === 'product-details';
  const isServicesActive = currentView === 'services';
  const isOrdersActive = currentView === 'orders' || currentView === 'order-details' || currentView === 'order-tracking' || currentView === 'order-confirmation';
  const isAccountActive = currentView === 'profile' || currentView === 'wallet' || currentView === 'referrals' || currentView === 'addresses' || currentView === 'notifications' || currentView === 'login' || currentView === 'signup' || currentView === 'forgot-password';

  // Do not show the 5-tab generic bottom bar on product details, cart, or checkout view (as they use dedicated bottom action bars)
  if (currentView === 'product-details' || currentView === 'cart' || currentView === 'checkout') return null;

  return (
    <nav
      className="hide-on-desktop"
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: '#FFFFFF',
        borderTop: '1px solid var(--border-subtle)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        zIndex: 9000,
        boxShadow: '0 -3px 14px rgba(8,39,76,0.08)',
        height: '62px',
        padding: '0 8px calc(env(safe-area-inset-bottom, 0px) + 2px) 8px',
      }}
    >
      {/* 1. Home Tab */}
      <button
        onClick={() => navigateTo('home')}
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '2px',
          background: 'none',
          border: 'none',
          color: isHomeActive ? 'var(--primary-orange)' : 'var(--text-secondary)',
          cursor: 'pointer',
          padding: '4px 0',
          transition: 'var(--transition)',
        }}
      >
        <Home size={19} fill={isHomeActive ? '#FFE8DE' : 'none'} strokeWidth={isHomeActive ? 2.5 : 2} />
        <span style={{ fontSize: '0.6rem', fontWeight: isHomeActive ? '800' : '600', whiteSpace: 'nowrap' }}>
          {t('nav.home')}
        </span>
      </button>

      {/* 2. Categories Tab */}
      <button
        onClick={() => navigateTo('categories')}
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '2px',
          background: 'none',
          border: 'none',
          color: isCategoriesActive ? 'var(--primary-orange)' : 'var(--text-secondary)',
          cursor: 'pointer',
          padding: '4px 0',
          transition: 'var(--transition)',
        }}
      >
        <LayoutGrid size={19} strokeWidth={isCategoriesActive ? 2.5 : 2} />
        <span style={{ fontSize: '0.6rem', fontWeight: isCategoriesActive ? '800' : '600', whiteSpace: 'nowrap' }}>
          {t('nav.categories')}
        </span>
      </button>

      {/* 3. Services Tab - raised circular FAB so it stands out from the other tabs */}
      <button
        onClick={() => navigateTo('services')}
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'flex-end',
          gap: '3px',
          background: 'none',
          border: 'none',
          color: isServicesActive ? 'var(--primary-orange)' : 'var(--text-secondary)',
          cursor: 'pointer',
          padding: 0,
          transition: 'var(--transition)',
        }}
      >
        <div
          style={{
            width: '52px',
            height: '52px',
            marginTop: '-26px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #059669 0%, #10B981 100%)',
            border: '4px solid #FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: isServicesActive ? '0 6px 16px rgba(5,150,105,0.5)' : '0 4px 12px rgba(5,150,105,0.35)',
            transform: isServicesActive ? 'scale(1.04)' : 'scale(1)',
            transition: 'var(--transition)',
          }}
        >
          <Wrench size={22} color="#FFFFFF" strokeWidth={2.4} />
        </div>
        <span style={{ fontSize: '0.6rem', fontWeight: isServicesActive ? '800' : '600', whiteSpace: 'nowrap' }}>
          {t('nav.services')}
        </span>
      </button>

      {/* 4. Orders Tab */}
      <button
        onClick={() => (user ? navigateTo('orders') : openLoginModal('login', () => navigateTo('orders')))}
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '2px',
          background: 'none',
          border: 'none',
          color: isOrdersActive ? 'var(--primary-orange)' : 'var(--text-secondary)',
          cursor: 'pointer',
          position: 'relative',
          padding: '4px 0',
          transition: 'var(--transition)',
        }}
      >
        <div style={{ position: 'relative' }}>
          <ClipboardList size={19} strokeWidth={isOrdersActive ? 2.5 : 2} />
          {activeOrdersCount > 0 && (
            <span
              style={{
                position: 'absolute',
                top: '-4px',
                right: '-8px',
                backgroundColor: 'var(--qc-green)',
                color: '#FFFFFF',
                fontSize: '0.58rem',
                fontWeight: '900',
                width: '14px',
                height: '14px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '1.5px solid #FFFFFF',
              }}
            >
              {activeOrdersCount}
            </span>
          )}
        </div>
        <span style={{ fontSize: '0.6rem', fontWeight: isOrdersActive ? '800' : '600', whiteSpace: 'nowrap' }}>
          {t('nav.orders')}
        </span>
      </button>

      {/* 5. Account Tab */}
      <button
        onClick={() => (user ? navigateTo('profile') : openLoginModal('login'))}
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '2px',
          background: 'none',
          border: 'none',
          color: isAccountActive ? 'var(--primary-orange)' : 'var(--text-secondary)',
          cursor: 'pointer',
          padding: '4px 0',
          transition: 'var(--transition)',
        }}
      >
        <User size={19} strokeWidth={isAccountActive ? 2.5 : 2} />
        <span style={{ fontSize: '0.6rem', fontWeight: isAccountActive ? '800' : '600', whiteSpace: 'nowrap' }}>
          {t('nav.account')}
        </span>
      </button>

      {/* 6. QUOTATION / WHATSAPP REQUIREMENT */}
      <div style={{ padding: '0 4px' }}>
        <button
          type="button"
          onClick={() => setIsQuotationOpen(true)}
          style={{
            background: 'linear-gradient(135deg, #059669 0%, #10B981 100%)',
            color: '#FFFFFF',
            border: 'none',
            borderRadius: '9px',
            padding: '5px 6px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            boxShadow: '0 2px 10px rgba(5, 150, 105, 0.35)',
            lineHeight: '1.15',
            minWidth: '54px',
            transition: 'transform 0.15s ease',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.03)')}
          onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
          title="Send Material Requirement on WhatsApp"
        >
          <span style={{ fontSize: '0.62rem', fontWeight: '900', letterSpacing: '0.04em' }}>
            {t('nav.getQuoteLine1')}
          </span>
          <span style={{ fontSize: '0.64rem', fontWeight: '900', letterSpacing: '0.04em', color: '#FEF08A' }}>
            {t('nav.getQuoteLine2')}
          </span>
        </button>
      </div>
    </nav>
  );
};

export default MobileBottomNav;

import React, { useState, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Package,
  CheckCircle2,
  Truck,
  Zap,
  RotateCw,
  Search,
  Clock,
  AlertCircle,
  XCircle,
  Gift,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { getDeliverySchedule } from '../utils/deliverySchedule';
import api from '../services/api';

export const MyOrdersView = () => {
  const { orders: storeOrders, navigateTo, user, adminUser, openLoginModal, siteSettings, t, translateDynamic, language } = useStore();
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'active' | 'delivered' | 'cancelled'
  const [itemNames, setItemNames] = useState({});
  const [milestone, setMilestone] = useState(null);

  // Purchase milestone gift progress ("spend ₹X, get a ₹Y gift") - admin-configured in
  // the Admin panel. Loaded only for a signed-in shopper, and silently hidden if the
  // admin hasn't enabled it or the request fails, so this never blocks the orders list.
  useEffect(() => {
    if (!user) { setMilestone(null); return; }
    let cancelled = false;
    api.getMilestoneProgress()
      .then((res) => { if (!cancelled) setMilestone(res?.data || null); })
      .catch(() => { if (!cancelled) setMilestone(null); });
    return () => { cancelled = true; };
  }, [user?.id, storeOrders.length]);

  // Translate the product names shown inside each order card for display only -
  // the original English item names stored on the order are never touched.
  useEffect(() => {
    const names = storeOrders.flatMap((o) => (o.items || []).map((i) => i.product?.name)).filter(Boolean);
    if (!names.length) return;
    translateDynamic(names).then(setItemNames);
  }, [storeOrders, language]); // eslint-disable-line react-hooks/exhaustive-deps

  const dt = (text) => (text ? itemNames[text] || text : text);

  if (!user) {
    return (
      <div className="container page-container" style={{ textAlign: 'center', padding: '3rem 1rem' }}>
        <div
          style={{
            maxWidth: '480px',
            margin: '0 auto',
            backgroundColor: '#FFFFFF',
            borderRadius: 'var(--radius-md)',
            padding: '2.5rem 1.5rem',
            border: '1px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          <div style={{ width: '64px', height: '64px', borderRadius: '50%', backgroundColor: 'var(--navy-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem auto', color: 'var(--primary-navy)' }}>
            <Package size={32} />
          </div>
          <h2 style={{ fontSize: '1.4rem', color: 'var(--primary-navy)', marginBottom: '0.5rem', fontWeight: '800' }}>
            {t('orders.signInTitle')}
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.75rem' }}>
            {t('orders.signInSubtitle')}
          </p>
          <button
            onClick={() => openLoginModal('login', () => navigateTo('orders'))}
            className="btn btn-primary btn-lg mobile-w-full"
            style={{ fontWeight: '800' }}
          >
            {t('orders.signInButton')}
          </button>
        </div>
      </div>
    );
  }

  // With an admin session open in this browser the store holds every customer's
  // orders, so keep only the ones that belong to the signed-in shopper.
  const ownsOrder = (o) =>
    (o.userId && String(o.userId) === String(user.id)) ||
    (!!o.customerEmail && !!user.email && o.customerEmail.toLowerCase() === user.email.toLowerCase());
  const orders = adminUser ? storeOrders.filter(ownsOrder) : storeOrders;

  const activeOrdersCount = orders.filter(
    (o) => o.statusCode !== 'delivered' && o.statusCode !== 'cancelled'
  ).length;
  const deliveredOrdersCount = orders.filter((o) => o.statusCode === 'delivered').length;
  const cancelledOrdersCount = orders.filter((o) => o.statusCode === 'cancelled').length;

  const filteredOrders = orders.filter((order) => {
    if (activeTab === 'active') return order.statusCode !== 'delivered' && order.statusCode !== 'cancelled';
    if (activeTab === 'delivered') return order.statusCode === 'delivered';
    if (activeTab === 'cancelled') return order.statusCode === 'cancelled';
    return true;
  });

  const renderStatusBadge = (order) => {
    const status = (order.statusCode || order.status || '').toLowerCase();

    if (status === 'delivered') {
      return (
        <span
          style={{
            backgroundColor: '#ECFDF5',
            color: '#059669',
            border: '1px solid #A7F3D0',
            borderRadius: '9999px',
            fontSize: '0.66rem',
            fontWeight: '800',
            letterSpacing: '0.03em',
            padding: '3px 9px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            textTransform: 'uppercase',
          }}
        >
          <CheckCircle2 size={12} strokeWidth={2.5} />
          {t('orders.statusDelivered')}
        </span>
      );
    }

    if (status === 'out_for_delivery' || status.includes('out')) {
      return (
        <span
          style={{
            backgroundColor: '#F3E8FF',
            color: '#7C3AED',
            border: '1px solid #E9D5FF',
            borderRadius: '9999px',
            fontSize: '0.66rem',
            fontWeight: '800',
            letterSpacing: '0.03em',
            padding: '3px 9px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            textTransform: 'uppercase',
          }}
        >
          <Truck size={12} strokeWidth={2.5} />
          {t('orders.statusOutForDelivery')}
        </span>
      );
    }

    if (status === 'cancelled') {
      return (
        <span
          style={{
            backgroundColor: '#FEF2F2',
            color: '#DC2626',
            border: '1px solid #FEE2E2',
            borderRadius: '9999px',
            fontSize: '0.66rem',
            fontWeight: '800',
            letterSpacing: '0.03em',
            padding: '3px 9px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            textTransform: 'uppercase',
          }}
        >
          <XCircle size={12} strokeWidth={2.5} />
          {t('orders.statusCancelled')}
        </span>
      );
    }

    // Default Confirmed / In Progress
    return (
      <span
        style={{
          backgroundColor: '#EEF2FF',
          color: '#2563EB',
          border: '1px solid #DBEAFE',
          borderRadius: '9999px',
          fontSize: '0.66rem',
          fontWeight: '800',
          letterSpacing: '0.03em',
          padding: '3px 9px',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          textTransform: 'uppercase',
        }}
      >
        <Package size={12} strokeWidth={2.5} />
        {t('orders.statusConfirmed')}
      </span>
    );
  };

  return (
    <div
      style={{
        backgroundColor: '#F8FAFC',
        minHeight: '100vh',
        paddingBottom: '80px',
      }}
    >
      <div
        style={{
          maxWidth: '640px',
          margin: '0 auto',
          padding: '16px 14px 24px 14px',
        }}
      >
        {/* 1. Header Bar: Back Arrow, Title & Subtitle */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '12px',
            marginBottom: '16px',
            paddingTop: '4px',
          }}
        >
          <button
            type="button"
            onClick={() => navigateTo('home')}
            style={{
              background: 'none',
              border: 'none',
              padding: '4px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#0F172A',
              marginLeft: '-4px',
            }}
            title="Back to Home"
          >
            <ChevronLeft size={26} strokeWidth={2.5} />
          </button>

          <div>
            <h1
              style={{
                fontSize: '1.4rem',
                fontWeight: '800',
                color: '#0F172A',
                lineHeight: '1.2',
                margin: 0,
                letterSpacing: '-0.02em',
              }}
            >
              {t('orders.title')}
            </h1>
            <p
              style={{
                fontSize: '0.84rem',
                color: '#64748B',
                marginTop: '4px',
                marginBottom: 0,
                fontWeight: '500',
              }}
            >
              {orders.length} {t('orders.ordersWord')} · {t('orders.subtitleSuffix')}
            </p>
          </div>
        </div>

        {/* 2. Filter Tabs (Pills with Badge Counts) */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            overflowX: 'auto',
            scrollbarWidth: 'none',
            paddingBottom: '14px',
            marginBottom: '6px',
          }}
        >
          {[
            { id: 'all', label: t('orders.tabAll'), count: orders.length },
            { id: 'active', label: t('orders.tabActive'), count: activeOrdersCount },
            { id: 'delivered', label: t('orders.tabDelivered'), count: deliveredOrdersCount },
            { id: 'cancelled', label: t('orders.tabCancelled'), count: cancelledOrdersCount },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 14px',
                  borderRadius: '9999px',
                  backgroundColor: isActive ? '#0F172A' : '#FFFFFF',
                  color: isActive ? '#FFFFFF' : '#334155',
                  border: isActive ? '1px solid #0F172A' : '1px solid #E2E8F0',
                  fontSize: '0.84rem',
                  fontWeight: isActive ? '700' : '600',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  boxShadow: isActive ? '0 2px 6px rgba(15, 23, 42, 0.15)' : 'none',
                  transition: 'all 0.15s ease',
                  flexShrink: 0,
                }}
              >
                <span>{tab.label}</span>
                <span
                  style={{
                    backgroundColor: isActive ? '#334155' : '#F1F5F9',
                    color: isActive ? '#FFFFFF' : '#64748B',
                    fontSize: '0.72rem',
                    fontWeight: '800',
                    padding: '1px 7px',
                    borderRadius: '9999px',
                    minWidth: '18px',
                    textAlign: 'center',
                  }}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* 2b. Purchase Milestone Gift Progress */}
        {milestone?.enabled && (
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              border: '1px solid #FDE68A',
              background: 'linear-gradient(135deg, #FFFBEB 0%, #FFFFFF 70%)',
              padding: '16px',
              marginBottom: '14px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  backgroundColor: '#FEF3C7',
                  color: '#B45309',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Gift size={19} />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '0.92rem', fontWeight: '800', color: '#0F172A' }}>
                  {t('orders.milestoneTitle')}
                </div>
                <div style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: '500' }}>
                  {t('orders.milestoneSpentSoFar')} ₹{Math.round(milestone.totalSpend).toLocaleString('en-IN')}
                </div>
              </div>
            </div>

            {milestone.nextTier ? (
              <>
                <div style={{ height: '8px', borderRadius: '9999px', backgroundColor: '#FEF3C7', overflow: 'hidden', marginBottom: '8px' }}>
                  <div
                    style={{
                      height: '100%',
                      width: `${Math.min(100, (milestone.totalSpend / Math.max(1, Number(milestone.nextTier.thresholdAmount))) * 100)}%`,
                      backgroundColor: '#D97706',
                      borderRadius: '9999px',
                      transition: 'width 0.4s ease',
                    }}
                  />
                </div>
                <p style={{ fontSize: '0.8rem', color: '#334155', fontWeight: '600', margin: 0 }}>
                  {t('orders.milestoneRemainingPrefix')} ₹{Math.round(milestone.nextTier.remainingAmount).toLocaleString('en-IN')} {t('orders.milestoneRemainingMiddle')} ₹{Math.round(milestone.nextTier.giftAmount).toLocaleString('en-IN')} {t('orders.milestoneRemainingSuffix')}
                </p>
              </>
            ) : (
              <p style={{ fontSize: '0.84rem', color: '#B45309', fontWeight: '700', margin: 0 }}>
                {t('orders.milestoneAllUnlocked')}
              </p>
            )}
          </div>
        )}

        {/* 3. Orders List */}
        {filteredOrders.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {filteredOrders.map((order) => {
              const firstItem = order.items?.[0];
              const itemSummary =
                order.items
                  ?.map((i) => dt(i.product?.name) || t('orders.materialItemFallback'))
                  .join(' | ') || t('orders.materialItemFallback');

              const itemCount = order.items?.reduce((sum, i) => sum + (i.quantity || 1), 0) || 1;
              const paymentMode = order.paymentMode || 'online';
              const paymentModeText = paymentMode === 'online' ? t('orders.paymentOnline') : paymentMode === 'cod' ? t('orders.paymentCod') : paymentMode;
              const orderDeliveryInfo = getDeliverySchedule(order, siteSettings);
              const formattedPrice = (
                order.summary?.totalAmount ||
                order.totalPrice ||
                order.grandTotal ||
                0
              ).toLocaleString('en-IN');

              const timestampText =
                order.statusCode === 'delivered'
                  ? `${t('orders.deliveredPrefix')} ${order.date} · ${order.time}`
                  : `${t('orders.placedPrefix')} ${order.date} · ${order.time}`;

              return (
                <div
                  key={order.id}
                  onClick={() => navigateTo('order-details', { id: order.id, orderId: order.id, order })}
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '16px',
                    border: '1px solid #E2E8F0',
                    padding: '16px',
                    boxShadow: '0 1px 4px rgba(0,0,0,0.03)',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    position: 'relative',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = '#CBD5E1';
                    e.currentTarget.style.boxShadow = '0 4px 14px rgba(0,0,0,0.06)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = '#E2E8F0';
                    e.currentTarget.style.boxShadow = '0 1px 4px rgba(0,0,0,0.03)';
                  }}
                >
                  {/* Top Section: Left Thumbnail + Right Details */}
                  <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
                    {/* Left Thumbnail Box */}
                    <div
                      style={{
                        width: '54px',
                        height: '54px',
                        borderRadius: '12px',
                        border: '1px solid #F1F5F9',
                        backgroundColor: '#FAFAFA',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        overflow: 'hidden',
                        padding: '4px',
                      }}
                    >
                      {firstItem?.product?.image ? (
                        <img
                          src={firstItem.product.image}
                          alt={firstItem.product.name}
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'contain',
                            borderRadius: '8px',
                          }}
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src =
                              'https://images.unsplash.com/photo-1577937927133-66ef06acdf18?auto=format&fit=crop&q=80&w=200';
                          }}
                        />
                      ) : (
                        <Package size={24} color="#94A3B8" />
                      )}
                    </div>

                    {/* Right Details Column */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      {/* Row 1: Order ID + Status Pill */}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '8px',
                          marginBottom: '3px',
                        }}
                      >
                        <span
                          style={{
                            fontSize: '0.98rem',
                            fontWeight: '800',
                            color: '#0F172A',
                            letterSpacing: '-0.01em',
                          }}
                        >
                          {t('orders.orderNumberPrefix')}{order.id}
                        </span>

                        {renderStatusBadge(order)}
                      </div>

                      {/* Row 2: Placed / Delivered Timestamp */}
                      <div
                        style={{
                          fontSize: '0.76rem',
                          color: '#64748B',
                          fontWeight: '500',
                          marginBottom: '6px',
                        }}
                      >
                        {timestampText}
                      </div>

                      {/* Row 3: Items Description (Ellipsized) */}
                      <div
                        style={{
                          fontSize: '0.84rem',
                          color: '#334155',
                          fontWeight: '500',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          marginBottom: '8px',
                          lineHeight: '1.3',
                        }}
                        title={itemSummary}
                      >
                        {itemSummary}
                      </div>

                      {/* Row 4: Express / Scheduled Delivery Badge + Time */}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: '8px',
                          marginBottom: '12px',
                        }}
                      >
                        <span
                          style={{
                            backgroundColor: orderDeliveryInfo.isAfter8PM ? '#EFF6FF' : '#FFFBEB',
                            color: orderDeliveryInfo.isAfter8PM ? '#1D4ED8' : '#D97706',
                            border: orderDeliveryInfo.isAfter8PM ? '1px solid #BFDBFE' : '1px solid #FDE68A',
                            borderRadius: '9999px',
                            fontSize: '0.66rem',
                            fontWeight: '800',
                            letterSpacing: '0.02em',
                            padding: '2px 7px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '3px',
                          }}
                        >
                          <Truck size={11} />
                          {orderDeliveryInfo.isAfter8PM ? t('orders.deliveryNextDay') : t('orders.deliveryExpress')}
                        </span>

                        <span
                          style={{
                            fontSize: '0.78rem',
                            color: '#334155',
                            fontWeight: '700',
                          }}
                        >
                          {t('orders.deliveryLabel')}: {order.deliveryDate || orderDeliveryInfo.deliveryDate}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Bottom Row / Separator: Items & Payment Mode (Left), Total Price & Chevron (Right) */}
                  <div
                    style={{
                      borderTop: '1px solid #F1F5F9',
                      paddingTop: '10px',
                      marginTop: '4px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '0.82rem',
                        color: '#64748B',
                        fontWeight: '500',
                      }}
                    >
                      {order.itemCountText ||
                        `${itemCount} ${itemCount > 1 ? t('orders.itemsWord') : t('orders.itemWord')} · ${paymentModeText}`}
                    </span>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      <span
                        style={{
                          fontSize: '1.05rem',
                          fontWeight: '800',
                          color: '#0F172A',
                          letterSpacing: '-0.01em',
                        }}
                      >
                        ₹{formattedPrice}
                      </span>
                      <ChevronRight size={18} color="#94A3B8" strokeWidth={2.2} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Empty State */
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              border: '1px solid #E2E8F0',
              padding: '48px 20px',
              textAlign: 'center',
              marginTop: '12px',
            }}
          >
            <div
              style={{
                width: '60px',
                height: '60px',
                borderRadius: '50%',
                backgroundColor: '#F8FAFC',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px auto',
              }}
            >
              <Package size={30} color="#94A3B8" />
            </div>
            <h3
              style={{
                fontSize: '1.1rem',
                fontWeight: '800',
                color: '#0F172A',
                marginBottom: '6px',
              }}
            >
              {t('orders.emptyTitlePrefix')} {activeTab !== 'all' ? t(`orders.tab${activeTab[0].toUpperCase()}${activeTab.slice(1)}`) : ''} {t('orders.emptyTitleSuffix')}
            </h3>
            <p
              style={{
                fontSize: '0.85rem',
                color: '#64748B',
                maxWidth: '300px',
                margin: '0 auto 20px auto',
              }}
            >
              {t('orders.emptyHintPrefix')} {activeTab !== 'all' ? t(`orders.tab${activeTab[0].toUpperCase()}${activeTab.slice(1)}`) : ''} {t('orders.emptyHintSuffix')}
            </p>
            <button
              type="button"
              onClick={() => navigateTo('home')}
              style={{
                backgroundColor: '#0F172A',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '9999px',
                padding: '10px 22px',
                fontWeight: '700',
                fontSize: '0.875rem',
                cursor: 'pointer',
              }}
            >
              {t('orders.browseMaterials')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default MyOrdersView;

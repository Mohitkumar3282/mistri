import React, { useState, useEffect } from 'react';
import { Wrench, X, Calendar, Clock, MapPin, Phone, User, CheckCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';

const timeSlots = [
  '09:00 AM - 11:00 AM',
  '11:00 AM - 01:00 PM',
  '02:00 PM - 04:00 PM',
  '04:00 PM - 06:00 PM',
  '06:00 PM - 08:00 PM',
];

const ServiceBookingModal = ({ service, onClose }) => {
  const { user, addBooking, addToast, currentCity } = useStore();
  const defaultAddress = (user?.addresses || []).find((a) => a.isDefault) || (user?.addresses || [])[0];

  const [formData, setFormData] = useState({
    date: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    timeSlot: timeSlots[0],
    fullName: user?.name || '',
    phone: user?.phone || '',
    addressLine: defaultAddress?.addressLine || '',
    city: defaultAddress?.city || currentCity || '',
    pincode: defaultAddress?.pincode || '',
    notes: '',
  });
  const [success, setSuccess] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.fullName || !formData.phone || !formData.addressLine || !formData.pincode) {
      addToast('Please fill in all contact and address fields', 'warning');
      return;
    }

    addBooking({
      serviceId: service.id,
      serviceTitle: service.title,
      customerName: formData.fullName,
      customerPhone: formData.phone,
      date: formData.date,
      timeSlot: formData.timeSlot,
      address: `${formData.addressLine}, ${formData.city} - ${formData.pincode}`,
      notes: formData.notes,
      amount: service.basePrice,
    });
    setSuccess(true);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-container" onClick={(e) => e.stopPropagation()}>
        <div className="service-form-pad" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-subtle)' }}>
          <div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: '700' }}>
              {success ? 'Booking Confirmed!' : 'Book This Service'}
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{service.title}</p>
          </div>
          <button onClick={onClose} style={{ background: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
            <X size={20} />
          </button>
        </div>

        <div className="service-form-pad">
          {success ? (
            <div style={{ textAlign: 'center', padding: '2rem 0' }}>
              <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem auto' }}>
                <CheckCircle size={36} />
              </div>
              <h4 style={{ fontSize: '1.3rem', fontWeight: '700', marginBottom: '0.5rem' }}>Your Booking is Confirmed!</h4>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', maxWidth: '380px', margin: '0 auto 1.5rem auto' }}>
                Our technician will reach your location on <strong>{formData.date}</strong> during <strong>{formData.timeSlot}</strong>.
              </p>
              <button onClick={onClose} className="btn btn-primary" style={{ width: '100%' }}>Done</button>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="service-form-row">
                <div className="form-group">
                  <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <Calendar size={14} /> Service Date
                  </label>
                  <input
                    type="date"
                    className="form-control"
                    value={formData.date}
                    min={new Date().toISOString().split('T')[0]}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <Clock size={14} /> Time Slot
                  </label>
                  <select
                    className="form-control"
                    value={formData.timeSlot}
                    onChange={(e) => setFormData({ ...formData, timeSlot: e.target.value })}
                  >
                    {timeSlots.map((slot) => (
                      <option key={slot} value={slot}>{slot}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="service-form-row">
                <div className="form-group">
                  <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <User size={14} /> Your Full Name
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Rahul Sharma"
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <Phone size={14} /> Mobile Phone
                  </label>
                  <input
                    type="tel"
                    className="form-control"
                    placeholder="+91 98765 43210"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <MapPin size={14} /> Flat / House / Street Address
                </label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Flat 302, Green Valley Apartments, MG Road"
                  value={formData.addressLine}
                  onChange={(e) => setFormData({ ...formData, addressLine: e.target.value })}
                  required
                />
              </div>

              <div className="service-form-row">
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Pincode</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="400001"
                    value={formData.pincode}
                    onChange={(e) => setFormData({ ...formData, pincode: e.target.value.replace(/\D/g, '') })}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Describe Issue / Additional Notes (Optional)</label>
                <textarea
                  className="form-control"
                  rows={2}
                  placeholder="e.g. Leaking tap in kitchen sink..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                />
              </div>

              <div style={{ background: 'var(--bg-surface)', padding: '1rem', borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginTop: '1rem' }}>
                <div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Estimated Cost</div>
                  <div style={{ fontSize: '1.3rem', fontWeight: '800', color: 'var(--primary-orange)' }}>₹{service.basePrice}</div>
                </div>
                <button type="submit" className="btn btn-primary" style={{ flex: '1 1 160px' }}>
                  Confirm Booking
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export const ServicesView = () => {
  const { services, user, openLoginModal, t, language, translateDynamic } = useStore();
  const [bookingService, setBookingService] = useState(null);
  const [dynText, setDynText] = useState({});

  // Translate admin-entered service titles/categories for display only - the
  // original English values in `services` are never touched.
  useEffect(() => {
    const texts = services.flatMap((s) => [s.title, s.category].filter(Boolean));
    if (!texts.length) return;
    translateDynamic(texts).then(setDynText);
  }, [services, language]); // eslint-disable-line react-hooks/exhaustive-deps

  const dt = (text) => dynText[text] || text;

  const handleBookNow = (service) => {
    if (!user) {
      openLoginModal('login', () => setBookingService(service));
      return;
    }
    setBookingService(service);
  };

  return (
    <div className="container" style={{ padding: '1.5rem 0 3rem 0' }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '10px',
              backgroundColor: '#DCFCE7',
              color: '#15803D',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Wrench size={20} strokeWidth={2} />
          </div>
          <h1 style={{ fontSize: 'clamp(1.35rem, 4vw, 2.1rem)', fontWeight: '800', margin: 0, color: 'var(--text-primary)', lineHeight: 1.2 }}>
            {t('services.heading')}
          </h1>
        </div>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', margin: 0, maxWidth: '560px', lineHeight: 1.45 }}>
          {t('services.subheading')}
        </p>
      </div>

      {services.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3.5rem 1.5rem', background: 'var(--bg-card)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
          <h3 style={{ fontSize: '1.15rem', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>{t('services.empty')}</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>{t('services.emptyHint')}</p>
        </div>
      ) : (
        <div className="product-grid">
          {services.map((s) => (
            <div key={s.id} className="qc-product-card" onClick={() => handleBookNow(s)}>
              <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
                <div className="qc-product-img-wrap">
                  {s.image ? (
                    <img src={s.image} alt={s.title} className="qc-product-img" />
                  ) : (
                    <Wrench size={40} color="var(--primary-orange)" strokeWidth={1.5} />
                  )}
                </div>
                <div className="qc-product-body">
                  <h3 className="qc-product-title" title={s.title}>{dt(s.title)}</h3>
                  {s.category && (
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginBottom: '4px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {dt(s.category)}
                    </div>
                  )}
                  <div className="qc-product-price-row">
                    <span className="qc-price-val">₹{s.basePrice}</span>
                    {s.durationDays ? (
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>/ {s.durationDays}d</span>
                    ) : null}
                  </div>
                </div>
              </div>
              <div className="qc-product-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-sm btn-block"
                  onClick={(e) => { e.stopPropagation(); handleBookNow(s); }}
                >
                  {t('common.bookNow')}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {bookingService && (
        <ServiceBookingModal service={bookingService} onClose={() => setBookingService(null)} />
      )}
    </div>
  );
};

export default ServicesView;

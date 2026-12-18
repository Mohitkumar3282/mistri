import React, { useState, useEffect } from 'react';
import { Truck, Plus, Minus } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { getProductOptions } from '../utils/pricing';
import { getOptimizedImageUrl } from '../services/cloudinaryService';

/**
 * Quick Commerce Product Card (Compact & Mobile Responsive)
 * - Yellow Discount Badge
 * - Clean Contain Product Image
 * - Free Delivery Badge
 * - Product Title & Price / MRP
 * - Assured 2% Cashback Strip
 * - Crisp Green Add / Options / Increment-Decrement Buttons
 */
export const ProductCard = ({ product }) => {
  const { navigateTo, addToCart, cart, updateCartQty, openOptionsModal, t, translateDynamic, language } = useStore();
  const [displayName, setDisplayName] = useState(product.name);

  // Translate the admin-entered product name for display only - the original
  // English value in `product.name` (and the DB) is never touched.
  useEffect(() => {
    let alive = true;
    if (!product.name) return;
    translateDynamic([product.name]).then((map) => {
      if (alive) setDisplayName(map[product.name] || product.name);
    });
    return () => { alive = false; };
  }, [product.name, language]); // eslint-disable-line react-hooks/exhaustive-deps

  const cartItem = cart.find(
    (item) => item.product?.id === product.id || item.product?.slug === product.slug || item.id === product.id
  );
  const qtyInCart = cartItem ? cartItem.quantity : 0;

  // Calculate discount percentage from price & MRP
  const priceNum = Number(product.price) || 0;
  const mrpNum = Number(product.mrp) || 0;
  let discountPercentage = 0;
  if (mrpNum > priceNum && priceNum > 0) {
    discountPercentage = Math.round(((mrpNum - priceNum) / mrpNum) * 100);
  } else if (product.discountPercent) {
    discountPercentage = Number(product.discountPercent);
  } else if (typeof product.discount === 'string') {
    const match = product.discount.match(/(\d+)/);
    if (match) discountPercentage = parseInt(match[1], 10);
  }

  const handleCardClick = () => {
    navigateTo('product-details', { product, id: product.id, productId: product.id });
  };

  const handleAddClick = (e) => {
    e.stopPropagation();
    const options = getProductOptions(product);
    if (options.length > 1) {
      // Several variants: let the customer choose one.
      openOptionsModal(product);
    } else if (options.length === 1) {
      const [opt] = options;
      addToCart(
        {
          ...product,
          name: `${product.name} - ${opt.name}`,
          price: opt.price ?? product.price,
          mrp: opt.mrp ?? product.mrp,
          variantSelection: { default: opt.name },
        },
        1
      );
    } else {
      addToCart(product, 1);
    }
  };

  const handleIncrement = (e) => {
    e.stopPropagation();
    updateCartQty(product.id, qtyInCart + 1);
  };

  const handleDecrement = (e) => {
    e.stopPropagation();
    updateCartQty(product.id, qtyInCart - 1);
  };

  return (
    <div
      onClick={handleCardClick}
      className="qc-product-card"
    >
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
        {/* Top Image Section */}
        <div className="qc-product-img-wrap">
          {/* Top-Right Green Discount Badge */}
          {discountPercentage > 0 && (
            <div className="qc-product-discount-tag-right">
              {discountPercentage}% {t('common.offPercent')}
            </div>
          )}

          {/* Product Image */}
          <img
            src={getOptimizedImageUrl(product.image, { width: 360, height: 360, crop: 'limit' }) || 'https://images.unsplash.com/photo-1590069261209-f8e9b8642343?auto=format&fit=crop&q=80&w=400'}
            alt={product.name || 'Product'}
            className="qc-product-img"
            loading="lazy"
            decoding="async"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = 'https://images.unsplash.com/photo-1590069261209-f8e9b8642343?auto=format&fit=crop&q=80&w=400';
            }}
          />
        </div>

        {/* Content Body */}
        <div className="qc-product-body">
          {/* Product Name */}
          <h3
            className="qc-product-title"
            title={displayName}
          >
            {displayName}
          </h3>

          {/* Price & MRP Row */}
          <div className="qc-product-price-row">
            <span className="qc-price-val">
              ₹ {(Number(product.price) || 0).toLocaleString('en-IN')}
            </span>
            {product.mrp && Number(product.mrp) > (Number(product.price) || 0) && (
              <span className="qc-mrp-val">
                ₹ {Number(product.mrp).toLocaleString('en-IN')}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Action Button Section */}
      <div className="qc-product-actions">
        {product.hasOptions ? (
          /* Multi-variant button e.g. "25 Options" or "6 Options" */
          <button
            type="button"
            onClick={handleAddClick}
            className="qc-options-btn"
          >
            <span>{product.optionsLabel || `${product.optionsCount || 4} ${t('common.options')}`}</span>
          </button>
        ) : qtyInCart > 0 ? (
          /* Quantity Increment / Decrement Counter */
          <div
            onClick={(e) => e.stopPropagation()}
            className="qc-qty-counter"
          >
            <button
              type="button"
              onClick={handleDecrement}
              className="qc-qty-btn-minus"
              aria-label="Decrease quantity"
            >
              <Minus size={12} strokeWidth={2.5} />
            </button>
            <span className="qc-qty-number">
              {qtyInCart}
            </span>
            <button
              type="button"
              onClick={handleIncrement}
              className="qc-qty-btn-plus"
              aria-label="Increase quantity"
            >
              <Plus size={12} strokeWidth={2.5} />
            </button>
          </div>
        ) : (
          /* Single SKU Crisp Green "Add" Button */
          <button
            type="button"
            onClick={handleAddClick}
            className="qc-add-btn"
          >
            <span>{t('common.add')}</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default ProductCard;

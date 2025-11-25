import React, { useState, useEffect } from 'react';
import MyOrders from './MyOrders';
import ReturnForm from './ReturnForm';

// ============== MAIN COMPONENT ==============
export default function ShopEase() {
  const [state, setState] = useState({
    products: [],
    filtered: [],
    search: '',
    category: 'all',
    sort: 'featured',
    loading: true,
    error: null,
    // NEW: Order management
    myOrders: [],
    currentView: 'products', // 'products', 'orders', 'return-form'
    selectedOrderForReturn: null
  });

  const parseCSV = (text) => {
    const lines = text.trim().split(/\r?\n/);
    const header = lines[0].split(',').map(h => h.trim());
    const rows = lines.slice(1);
    const data = [];
    for (const rawRow of rows) {
      if (!rawRow.trim()) continue;
      const cells = [];
      let current = '';
      let inQuotes = false;
      for (let i = 0; i < rawRow.length; i++) {
        const ch = rawRow[i];
        if (ch === '"' && rawRow[i + 1] === '"') {
          current += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = !inQuotes;
        } else if (ch === ',' && !inQuotes) {
          cells.push(current);
          current = '';
        } else {
          current += ch;
        }
      }
      cells.push(current);
      const obj = {};
      header.forEach((h, idx) => {
        obj[h] = (cells[idx] || '').trim();
      });
      data.push(obj);
    }
    return data;
  };

  const normalisePrice = (p) => {
    if (!p) return null;
    let s = p.replace(/₹|,/g, '').trim();
    const parsed = parseFloat(s);
    return Number.isNaN(parsed) ? null : parsed;
  };

  const normaliseRating = (r) => {
    const parsed = parseFloat(String(r).trim());
    return Number.isNaN(parsed) ? null : parsed;
  };

  const normaliseCount = (c) => {
    if (!c) return 0;
    let s = String(c).replace(/,/g, '').trim();
    const parsed = parseInt(s, 10);
    return Number.isNaN(parsed) ? 0 : parsed;
  };

  useEffect(() => {
    fetch('amazon.csv')
      .then(res => {
        if (!res.ok) throw new Error('Failed to load CSV');
        return res.text();
      })
      .then(text => {
        const rows = parseCSV(text);
        const products = rows.map((row, i) => ({
          id: i,
          name: row.name,
          main_category: row.main_category || 'Other',
          sub_category: row.sub_category || '',
          image: row.image?.replace(/^\[?|\]?$/g, '').replace(/\((.*?)\)/, '$1'),
          link: row.link?.replace(/^\[?|\]?$/g, '').replace(/\((.*?)\)/, '$1'),
          rating: normaliseRating(row.ratings),
          ratingCount: normaliseCount(row.no_of_ratings),
          discountPrice: normalisePrice(row.discount_price),
          actualPrice: normalisePrice(row.actual_price)
        }));
        setState(prev => ({
          ...prev,
          products,
          filtered: products,
          loading: false
        }));
      })
      .catch(err => {
        setState(prev => ({
          ...prev,
          loading: false,
          error: 'Failed to load amazon.csv – ensure it is in the same folder.'
        }));
        console.error(err);
      });
  }, []);

  useEffect(() => {
    applyFilters();
  }, [state.search, state.category, state.sort, state.products]);

  const applyFilters = () => {
    const search = state.search.toLowerCase();
    const category = state.category;
    const sort = state.sort;

    let items = state.products.filter(p => {
      const inCategory = category === 'all' || p.main_category === category;
      const haystack = `${p.name || ''} ${p.main_category || ''} ${p.sub_category || ''}`;
      const matchesSearch = haystack.toLowerCase().includes(search);
      return inCategory && matchesSearch;
    });

    if (sort === 'price-asc') {
      items = items.slice().sort((a, b) => {
        const pa = a.discountPrice ?? a.actualPrice ?? Infinity;
        const pb = b.discountPrice ?? b.actualPrice ?? Infinity;
        return pa - pb;
      });
    } else if (sort === 'price-desc') {
      items = items.slice().sort((a, b) => {
        const pa = a.discountPrice ?? a.actualPrice ?? 0;
        const pb = b.discountPrice ?? b.actualPrice ?? 0;
        return pb - pa;
      });
    } else if (sort === 'rating-desc') {
      items = items.slice().sort((a, b) => {
        const ra = a.rating ?? 0;
        const rb = b.rating ?? 0;
        if (rb === ra) {
          return (b.ratingCount || 0) - (a.ratingCount || 0);
        }
        return rb - ra;
      });
    }

    setState(prev => ({ ...prev, filtered: items }));
  };

  const formatINR = (value) => {
    if (value == null) return '';
    return '₹' + value.toLocaleString('en-IN');
  };

  const computeDiscount = (discountPrice, actualPrice) => {
    if (discountPrice == null || actualPrice == null) return null;
    if (actualPrice === 0) return null;
    const pct = Math.round(((actualPrice - discountPrice) / actualPrice) * 100);
    if (pct <= 0) return null;
    return pct;
  };

    const handleBuyProduct = (product) => {
    const randomDaysAgo = Math.floor(Math.random() * 10);
    const orderDate = new Date();
    orderDate.setDate(orderDate.getDate() - randomDaysAgo);
    
    const newOrder = {
        orderId: `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        productId: product.id,
        name: product.name,
        category: product.main_category,
        price: product.discountPrice ?? product.actualPrice,
        image: product.image,
        rating: product.rating ?? 0,
        orderDate: orderDate.toISOString(),
        status: 'Delivered',
        canReturn: true // CHANGED: All orders can be returned now
    };
    
    setState(prev => ({
        ...prev,
        myOrders: [...prev.myOrders, newOrder]
    }));
    
    alert('Order placed successfully! ✅');
    };

  // NEW: Return Submit Handler
  const handleReturnSubmit = (returnData) => {
    const returnOrder = {
      returnId: `RET-${Date.now()}`,
      orderId: state.selectedOrderForReturn.orderId,
      ...returnData,
      submittedAt: new Date().toISOString()
    };
    
    console.log('Return Data to POST:', JSON.stringify(returnOrder, null, 2));
    
    setState(prev => ({
      ...prev,
      myOrders: prev.myOrders.map(order =>
        order.orderId === returnOrder.orderId
          ? { ...order, status: 'Return Requested', returnData: returnOrder }
          : order
      ),
      currentView: 'orders',
      selectedOrderForReturn: null
    }));
    
    alert('Return request submitted successfully! 📦');
  };

  const categories = Array.from(
    new Set(state.products.map(p => p.main_category || 'Other'))
  ).sort((a, b) => a.localeCompare(b));

  const hasSearch = state.search.trim().length > 0;
  const hasCategory = state.category !== 'all';
  const hasSort = state.sort !== 'featured';
  const activeCount = [hasSearch, hasCategory, hasSort].filter(Boolean).length;

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        document.getElementById('searchInput')?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div style={styles.body}>
      <div style={styles.appShell}>
        <header style={styles.header}>
          <div style={styles.brand}>
            <span style={styles.brandIcon}>🛍️</span>
            <span style={styles.brandText}>ShopEase</span>
          </div>
          <div style={styles.headerActions}>
            <button style={styles.iconBtn} type="button" title="Settings">
              ⚙️
            </button>
            <button style={styles.iconBtn} type="button" title="Cart">
              🛒
            </button>
          </div>
        </header>

        {/* NEW: Navigation Buttons */}
        <div style={styles.navButtons}>
          <button
            onClick={() => setState(prev => ({ ...prev, currentView: 'products' }))}
            style={{
              ...styles.navBtn,
              ...(state.currentView === 'products' ? styles.navBtnActive : {})
            }}
          >
            🛍️ Products
          </button>
          <button
            onClick={() => setState(prev => ({ ...prev, currentView: 'orders' }))}
            style={{
              ...styles.navBtn,
              ...(state.currentView === 'orders' ? styles.navBtnActive : {})
            }}
          >
            📦 My Orders ({state.myOrders?.length || 0})
          </button>
        </div>

        {/* CONDITIONAL RENDERING */}
        {state.currentView === 'products' && (
          <>
            <div style={styles.toolbar}>
              <div style={styles.searchBox}>
                <span style={styles.searchIcon}>🔍</span>
                <input
                  id="searchInput"
                  type="text"
                  placeholder="Search products… (Ctrl+K)"
                  value={state.search}
                  onChange={e => setState(prev => ({ ...prev, search: e.target.value }))}
                  style={styles.searchInput}
                />
                {state.search && (
                  <button
                    onClick={() => setState(prev => ({ ...prev, search: '' }))}
                    style={styles.clearBtn}
                    type="button"
                    title="Clear search"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>

            <div style={styles.filtersRow}>
              <div style={styles.filterGroup}>
                <label style={styles.filterLabel}>Category</label>
                <select
                  value={state.category}
                  onChange={e => setState(prev => ({ ...prev, category: e.target.value }))}
                  style={styles.select}
                >
                  <option value="all">All Categories</option>
                  {categories.map(cat => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div style={styles.filterGroup}>
                <label style={styles.filterLabel}>Sort By</label>
                <select
                  value={state.sort}
                  onChange={e => setState(prev => ({ ...prev, sort: e.target.value }))}
                  style={styles.select}
                >
                  <option value="featured">Featured</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="rating-desc">Highest Rated</option>
                </select>
              </div>

              {activeCount > 0 && (
                <button
                  onClick={() =>
                    setState(prev => ({
                      ...prev,
                      search: '',
                      category: 'all',
                      sort: 'featured'
                    }))
                  }
                  style={styles.resetBtn}
                  type="button"
                >
                  Reset Filters ({activeCount})
                </button>
              )}
            </div>

            <div style={styles.metaRow}>
              <span style={styles.metaCount}>
                {state.filtered.length} product{state.filtered.length !== 1 ? 's' : ''}
              </span>
            </div>

            {state.loading && (
              <div style={styles.loading}>Loading products from CSV...</div>
            )}

            {state.error && (
              <div style={styles.loading}>{state.error}</div>
            )}

            <div style={styles.gridWrapper}>
              <div style={styles.productGrid}>
                {state.filtered.map(p => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    formatINR={formatINR}
                    computeDiscount={computeDiscount}
                    onBuy={handleBuyProduct}
                  />
                ))}
              </div>
            </div>

            {!state.loading && state.filtered.length === 0 && (
              <div style={styles.emptyState}>
                <strong>No results.</strong> Try clearing search or changing filters.
              </div>
            )}
          </>
        )}

        {state.currentView === 'orders' && (
          <MyOrders
            orders={state.myOrders}
            formatINR={formatINR}
            onReturnClick={(order) => setState(prev => ({
              ...prev,
              currentView: 'return-form',
              selectedOrderForReturn: order
            }))}
          />
        )}

        {state.currentView === 'return-form' && state.selectedOrderForReturn && (
          <ReturnForm
            order={state.selectedOrderForReturn}
            formatINR={formatINR}
            onSubmit={handleReturnSubmit}
            onCancel={() => setState(prev => ({
              ...prev,
              currentView: 'orders',
              selectedOrderForReturn: null
            }))}
          />
        )}
      </div>
    </div>
  );
}

// ============== PRODUCT CARD COMPONENT ==============
function ProductCard({ product, formatINR, computeDiscount, onBuy }) {
  const discountPct = computeDiscount(product.discountPrice, product.actualPrice);

  return (
    <div style={styles.card}>
      <div style={styles.cardImage}>
        <img
          src={product.image || 'https://via.placeholder.com/300x300?text=No+Image'}
          alt={product.name}
          style={styles.img}
          onError={e => {
            e.target.src = 'https://via.placeholder.com/300x300?text=No+Image';
          }}
        />
        {discountPct != null && (
          <div style={styles.discountBadge}>-{discountPct}%</div>
        )}
      </div>

      <div style={styles.cardBody}>
        <h3 style={styles.productTitle}>{product.name}</h3>

        <div style={styles.categoryRow}>
          <span style={styles.categoryBadge}>{product.main_category}</span>
        </div>

        {product.rating != null && (
          <div style={styles.ratingRow}>
            <span style={styles.ratingStars}>
              {'★'.repeat(Math.round(product.rating))}
              {'☆'.repeat(5 - Math.round(product.rating))}
            </span>
            <span style={styles.ratingText}>
              {product.rating.toFixed(1)}
            </span>
            {product.ratingCount > 0 && (
              <span style={styles.ratingCount}>
                ({product.ratingCount.toLocaleString()})
              </span>
            )}
          </div>
        )}

        <div style={styles.priceRow}>
          {product.discountPrice != null ? (
            <>
              <span style={styles.discountPrice}>
                {formatINR(product.discountPrice)}
              </span>
              {product.actualPrice != null && (
                <span style={styles.actualPrice}>
                  {formatINR(product.actualPrice)}
                </span>
              )}
            </>
          ) : (
            <span style={styles.discountPrice}>
              {formatINR(product.actualPrice)}
            </span>
          )}
        </div>

        <button
          style={styles.addBtn}
          type="button"
          onClick={() => onBuy(product)}
        >
          <span>🛒</span> Buy
        </button>
      </div>
    </div>
  );
}

// // ============== MY ORDERS COMPONENT ==============
// function MyOrders({ orders, formatINR, onReturnClick }) {
//   const formatDate = (isoDate) => {
//     return new Date(isoDate).toLocaleDateString('en-IN', {
//       year: 'numeric',
//       month: 'short',
//       day: 'numeric'
//     });
//   };

//   return (
//     <div style={styles.ordersContainer}>
//       <h1 style={styles.ordersTitle}>My Orders</h1>
      
//       {orders.length === 0 ? (
//         <div style={styles.emptyState}>
//           <strong>No orders yet.</strong> Start shopping to see your orders here!
//         </div>
//       ) : (
//         <div style={styles.ordersList}>
//           {orders.map(order => (
//             <div key={order.orderId} style={styles.orderCard}>
//               <div style={styles.orderCardContent}>
//                 <img
//                   src={order.image || 'https://via.placeholder.com/100x100?text=No+Image'}
//                   alt={order.name}
//                   style={styles.orderImage}
//                   onError={e => {
//                     e.target.src = 'https://via.placeholder.com/100x100?text=No+Image';
//                   }}
//                 />
//                 <div style={styles.orderDetails}>
//                   <h3 style={styles.orderName}>{order.name}</h3>
//                   <p style={styles.orderPrice}>{formatINR(order.price)}</p>
//                   <p style={styles.orderDate}>
//                     Ordered on: {formatDate(order.orderDate)}
//                   </p>
//                   <p style={{
//                     ...styles.orderStatus,
//                     color: order.status === 'Return Requested' ? '#ef4444' : '#10b981'
//                   }}>
//                     {order.status}
//                   </p>
//                 </div>
                
//                 {order.canReturn && order.status === 'Delivered' && (
//                   <button
//                     onClick={() => onReturnClick(order)}
//                     style={styles.returnBtn}
//                   >
//                     Return Order
//                   </button>
//                 )}
//               </div>
//             </div>
//           ))}
//         </div>
//       )}
//     </div>
//   );
// }

// // ============== RETURN FORM COMPONENT ==============
// function ReturnForm({ order, formatINR, onSubmit, onCancel }) {
//   const [formData, setFormData] = useState({
//     category: order.category,
//     price: order.price,
//     daysToReturn: 7,
//     returnReason: '',
//     rating: 0
//   });

//   const handleSubmit = (e) => {
//     e.preventDefault();
    
//     if (!formData.returnReason) {
//       alert('Please select a return reason');
//       return;
//     }
    
//     onSubmit(formData);
//   };

//   const returnReasons = [
//     'Wrong item',
//     'Fake promise',
//     'Damaged',
//     'Size issue',
//     'Not needed'
//   ];

//   return (
//     <div style={styles.returnFormContainer}>
//       <h1 style={styles.returnFormTitle}>Return Order</h1>
      
//       <div style={styles.returnOrderInfo}>
//         <h3 style={styles.returnOrderName}>{order.name}</h3>
//         <p style={styles.returnOrderPrice}>{formatINR(order.price)}</p>
//       </div>

//       <form onSubmit={handleSubmit} style={styles.form}>
//         <div style={styles.formGroup}>
//           <label style={styles.formLabel}>Return Reason *</label>
//           <select
//             value={formData.returnReason}
//             onChange={(e) => setFormData({ ...formData, returnReason: e.target.value })}
//             style={styles.formSelect}
//             required
//           >
//             <option value="">Select a reason</option>
//             {returnReasons.map(reason => (
//               <option key={reason} value={reason}>{reason}</option>
//             ))}
//           </select>
//         </div>

//         <div style={styles.formGroup}>
//           <label style={styles.formLabel}>Days to Return</label>
//           <input
//             type="number"
//             value={formData.daysToReturn}
//             onChange={(e) => setFormData({ ...formData, daysToReturn: parseInt(e.target.value) })}
//             style={styles.formInput}
//             min="1"
//             max="30"
//           />
//         </div>

//         <div style={styles.formGroup}>
//           <label style={styles.formLabel}>Rating (0-5)</label>
//           <div style={styles.starRating}>
//             {[1, 2, 3, 4, 5].map(star => (
//               <button
//                 key={star}
//                 type="button"
//                 // onClick={() => setFormData({ ...formData, rating: star })}
//                 style={{
//                   ...styles.starBtn,
//                   color: star <= formData.rating ? '#facc15' : '#d1d5db'
//                 }}
//               >
//                 ★
//               </button>
//             ))}
//           </div>
//         </div>

//         <div style={styles.formActions}>
//           <button type="submit" style={styles.submitBtn}>
//             Submit Return Request
//           </button>
//           <button type="button" onClick={onCancel} style={styles.cancelBtn}>
//             Cancel
//           </button>
//         </div>
//       </form>
//     </div>
//   );
// }

// ============== STYLES ==============
const styles = {
  body: {
    margin: 0,
    padding: 0,
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
    minHeight: '100vh',
    color: '#e2e8f0'
  },
  appShell: {
    maxWidth: '1400px',
    margin: '0 auto',
    padding: '20px'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '24px',
    padding: '12px 0',
    borderBottom: '1px solid rgba(148, 163, 184, 0.2)'
  },
  brand: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px'
  },
  brandIcon: {
    fontSize: '32px'
  },
  brandText: {
    fontSize: '28px',
    fontWeight: '700',
    background: 'linear-gradient(135deg, #60a5fa 0%, #a78bfa 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text'
  },
  headerActions: {
    display: 'flex',
    gap: '8px'
  },
  iconBtn: {
    background: 'rgba(15, 23, 42, 0.8)',
    border: '1px solid rgba(148, 163, 184, 0.3)',
    borderRadius: '8px',
    padding: '8px 12px',
    fontSize: '18px',
    cursor: 'pointer',
    transition: 'all 0.2s'
  },
  navButtons: {
    display: 'flex',
    gap: '12px',
    marginBottom: '20px'
  },
  navBtn: {
    padding: '10px 20px',
    borderRadius: '999px',
    border: '1px solid rgba(148, 163, 184, 0.45)',
    background: 'rgba(15, 23, 42, 0.8)',
    color: '#9ca3af',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '500',
    transition: 'all 0.2s'
  },
  navBtnActive: {
    border: '1px solid rgba(59, 130, 246, 0.9)',
    background: 'rgba(59, 130, 246, 0.2)',
    color: '#60a5fa'
  },
  toolbar: {
    marginBottom: '16px'
  },
  searchBox: {
    position: 'relative',
    width: '100%',
    maxWidth: '600px'
  },
  searchIcon: {
    position: 'absolute',
    left: '14px',
    top: '50%',
    transform: 'translateY(-50%)',
    fontSize: '18px',
    pointerEvents: 'none'
  },
  searchInput: {
    width: '100%',
    padding: '12px 40px 12px 44px',
    borderRadius: '12px',
    border: '1px solid rgba(148, 163, 184, 0.3)',
    background: 'rgba(15, 23, 42, 0.6)',
    color: '#e2e8f0',
    fontSize: '15px',
    outline: 'none',
    transition: 'all 0.2s'
  },
  clearBtn: {
    position: 'absolute',
    right: '8px',
    top: '50%',
    transform: 'translateY(-50%)',
    background: 'rgba(239, 68, 68, 0.2)',
    border: 'none',
    borderRadius: '6px',
    padding: '4px 8px',
    color: '#f87171',
    cursor: 'pointer',
    fontSize: '16px'
  },
  filtersRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '12px',
    marginBottom: '16px',
    alignItems: 'flex-end'
  },
  filterGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px'
  },
  filterLabel: {
    fontSize: '13px',
    color: '#94a3b8',
    fontWeight: '500'
  },
  select: {
    padding: '10px 14px',
    borderRadius: '8px',
    border: '1px solid rgba(148, 163, 184, 0.3)',
    background: 'rgba(15, 23, 42, 0.8)',
    color: '#e2e8f0',
    fontSize: '14px',
    cursor: 'pointer',
    minWidth: '180px'
  },
  resetBtn: {
    padding: '10px 16px',
    borderRadius: '8px',
    border: '1px solid rgba(239, 68, 68, 0.5)',
    background: 'rgba(239, 68, 68, 0.15)',
    color: '#f87171',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: '500'
  },
  metaRow: {
    marginBottom: '16px',
    fontSize: '14px',
    color: '#94a3b8'
  },
  metaCount: {
    fontWeight: '500'
  },
  loading: {
    textAlign: 'center',
    padding: '60px 20px',
    fontSize: '16px',
    color: '#94a3b8'
  },
  gridWrapper: {
    marginBottom: '40px'
  },
  productGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
    gap: '20px'
  },
  card: {
    background: 'rgba(15, 23, 42, 0.8)',
    border: '1px solid rgba(148, 163, 184, 0.2)',
    borderRadius: '12px',
    overflow: 'hidden',
    transition: 'all 0.3s',
    cursor: 'pointer'
  },
  cardImage: {
    position: 'relative',
    width: '100%',
    height: '280px',
    overflow: 'hidden',
    background: 'rgba(30, 41, 59, 0.5)'
  },
  img: {
    width: '100%',
    height: '100%',
    objectFit: 'contain'
  },
  discountBadge: {
    position: 'absolute',
    top: '12px',
    right: '12px',
    background: '#ef4444',
    color: '#fff',
    padding: '6px 10px',
    borderRadius: '6px',
    fontSize: '13px',
    fontWeight: '600'
  },
  cardBody: {
    padding: '16px'
  },
  productTitle: {
    fontSize: '16px',
    fontWeight: '600',
    color: '#e2e8f0',
    marginBottom: '10px',
    display: '-webkit-box',
    WebkitLineClamp: 2,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
    lineHeight: '1.4'
  },
  categoryRow: {
    marginBottom: '10px'
  },
  categoryBadge: {
    display: 'inline-block',
    background: 'rgba(96, 165, 250, 0.2)',
    color: '#60a5fa',
    padding: '4px 10px',
    borderRadius: '6px',
    fontSize: '11px',
    fontWeight: '500',
    textTransform: 'uppercase'
  },
  ratingRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    marginBottom: '12px'
  },
  ratingStars: {
    color: '#facc15',
    fontSize: '14px'
  },
  ratingText: {
    fontSize: '13px',
    fontWeight: '600',
    color: '#e2e8f0'
  },
  ratingCount: {
    fontSize: '12px',
    color: '#94a3b8'
  },
  priceRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '14px'
  },
  discountPrice: {
    fontSize: '20px',
    fontWeight: '700',
    color: '#10b981'
  },
  actualPrice: {
    fontSize: '15px',
    color: '#94a3b8',
    textDecoration: 'line-through'
  },
  addBtn: {
    width: '100%',
    padding: '12px',
    background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    fontSize: '15px',
    fontWeight: '600',
    cursor: 'pointer',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    gap: '8px',
    transition: 'all 0.2s'
  },
  emptyState: {
    textAlign: 'center',
    padding: '60px 20px',
    fontSize: '16px',
    color: '#94a3b8'
  },
  ordersContainer: {
    padding: '20px 0'
  },
  ordersTitle: {
    fontSize: '28px',
    fontWeight: '700',
    marginBottom: '24px',
    color: '#e2e8f0'
  },
  ordersList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px'
  },
  orderCard: {
    background: 'rgba(15, 23, 42, 0.8)',
    border: '1px solid rgba(148, 163, 184, 0.2)',
    borderRadius: '12px',
    padding: '20px'
  },
  orderCardContent: {
    display: 'flex',
    gap: '20px',
    alignItems: 'flex-start'
  },
  orderImage: {
    width: '100px',
    height: '100px',
    objectFit: 'cover',
    borderRadius: '8px',
    background: 'rgba(30, 41, 59, 0.5)'
  },
  orderDetails: {
    flex: 1
  },
  orderName: {
    fontSize: '18px',
    fontWeight: '600',
    color: '#e2e8f0',
    marginBottom: '8px'
  },
  orderPrice: {
    fontSize: '16px',
    color: '#10b981',
    marginBottom: '4px',
    fontWeight: '600'
  },
  orderDate: {
    fontSize: '13px',
    color: '#94a3b8',
    marginBottom: '4px'
  },
  orderStatus: {
    fontSize: '14px',
    fontWeight: '600'
  },
  returnBtn: {
    padding: '10px 20px',
    background: '#ef4444',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'all 0.2s'
  },
  returnFormContainer: {
    maxWidth: '600px',
    margin: '0 auto',
    padding: '20px'
  },
  returnFormTitle: {
    fontSize: '28px',
    fontWeight: '700',
    marginBottom: '24px',
    color: '#e2e8f0'
  },
  returnOrderInfo: {
    background: 'rgba(30, 41, 59, 0.5)',
    padding: '16px',
    borderRadius: '8px',
    marginBottom: '24px'
  },
  returnOrderName: {
    fontSize: '16px',
    fontWeight: '600',
    color: '#e2e8f0',
    marginBottom: '8px'
  },
  returnOrderPrice: {
    fontSize: '18px',
    color: '#10b981',
    fontWeight: '600'
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px'
  },
  formGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  formLabel: {
    fontSize: '14px',
    fontWeight: '600',
    color: '#e2e8f0'
  },
  formSelect: {
    padding: '12px',
    borderRadius: '8px',
    border: '1px solid rgba(148, 163, 184, 0.3)',
    background: 'rgba(15, 23, 42, 0.8)',
    color: '#e2e8f0',
    fontSize: '14px',
    cursor: 'pointer'
  },
  formInput: {
    padding: '12px',
    borderRadius: '8px',
    border: '1px solid rgba(148, 163, 184, 0.3)',
    background: 'rgba(15, 23, 42, 0.8)',
    color: '#e2e8f0',
    fontSize: '14px'
  },
  starRating: {
    display: 'flex',
    gap: '8px'
  },
  starBtn: {
    background: 'none',
    border: 'none',
    fontSize: '32px',
    cursor: 'pointer',
    transition: 'all 0.2s',
    padding: 0
  },
  formActions: {
    display: 'flex',
    gap: '12px',
    marginTop: '8px'
  },
  submitBtn: {
    flex: 1,
    padding: '12px 24px',
    background: '#ef4444',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    fontSize: '15px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'all 0.2s'
  },
  cancelBtn: {
    flex: 1,
    padding: '12px 24px',
    background: 'rgba(148, 163, 184, 0.2)',
    color: '#e2e8f0',
    border: '1px solid rgba(148, 163, 184, 0.3)',
    borderRadius: '8px',
    fontSize: '15px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'all 0.2s'
  }
};

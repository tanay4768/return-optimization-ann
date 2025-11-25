import React from 'react';

export default function MyOrders({ orders, onReturnClick }) {
  const formatDate = (isoDate) => {
    return new Date(isoDate).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <div style={{
      maxWidth: '72rem',
      margin: '0 auto',
      padding: '1.5rem'
    }}>
      <h1 style={{
        fontSize: '1.875rem',
        lineHeight: '2.25rem',
        fontWeight: '800',
        marginBottom: '1.5rem',
        color: '#ffffff'
      }}>My Orders</h1>
      
      {orders.length === 0 ? (
        <p style={{
          color: '#9ca3af',
          textAlign: 'center',
          paddingTop: '3rem',
          paddingBottom: '3rem',
          fontSize: '1.125rem'
        }}>
          No orders yet. Start shopping to see your orders here! 🛍️
        </p>
      ) : (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem'
        }}>
          {orders.map(order => (
            <div 
              key={order.orderId} 
              style={{
                border: '1px solid #374151',
                borderRadius: '0.5rem',
                padding: '1rem',
                backgroundColor: '#1e293b',
                boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)'
              }}
            >
              <div style={{
                display: 'flex',
                gap: '1rem',
                alignItems: 'flex-start'
              }}>
                <img
                  src={order.image || 'https://via.placeholder.com/120x120?text=No+Image'}
                  alt={order.name}
                  style={{
                    width: '7rem',
                    height: '7rem',
                    objectFit: 'cover',
                    borderRadius: '0.5rem'
                  }}
                  onError={(e) => {
                    e.target.src = 'https://via.placeholder.com/120x120?text=No+Image';
                  }}
                />
                
                <div style={{
                  flex: 1
                }}>
                  <h3 style={{
                    fontWeight: '600',
                    fontSize: '1.125rem',
                    lineHeight: '1.75rem',
                    color: '#ffffff',
                    marginBottom: '0.5rem'
                  }}>
                    {order.name}
                  </h3>
                  <p style={{
                    color: '#4ade80',
                    fontWeight: '700',
                    fontSize: '1.25rem',
                    lineHeight: '1.75rem',
                    marginBottom: '0.25rem'
                  }}>
                    ₹{order.price?.toLocaleString('en-IN')}
                  </p>
                  <p style={{
                    fontSize: '0.875rem',
                    lineHeight: '1.25rem',
                    color: '#9ca3af',
                    marginBottom: '0.25rem'
                  }}>
                    📅 Ordered on: {formatDate(order.orderDate)}
                  </p>
                  <p style={{
                    fontSize: '0.875rem',
                    lineHeight: '1.25rem',
                    fontWeight: '600',
                    color: 
                      order.status === 'Delivered' ? '#10b981' : 
                      order.status === 'Return Requested' ? '#f59e0b' :
                      order.status === 'Return Approved' ? '#3b82f6' :
                      order.status === 'Return Rejected' ? '#ef4444' :
                      '#9ca3af'
                  }}>
                    ✓ {order.status}
                  </p>
                  
                  {order.returnData && (
                    <div style={{
                      marginTop: '0.5rem',
                      fontSize: '0.75rem',
                      lineHeight: '1rem',
                      color: '#9ca3af'
                    }}>
                      <p>Return Reason: {order.returnData.returnReason}</p>
                      <p>Rating: {order.returnData.rating}/5 ⭐</p>
                    </div>
                  )}
                </div>
                {/* RETURN BUTTON - Only show if order can be returned and is delivered */}
                {order.canReturn && order.status === 'Delivered' && (
                  <button
                    onClick={() => onReturnClick(order)}
                    style={{
                      padding: '0.75rem 1.5rem',
                      backgroundColor: '#ef4444',
                      color: '#ffffff',
                      borderRadius: '0.5rem',
                      fontWeight: '600',
                      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      height: 'fit-content',
                      border: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    <span>↩️</span>
                    Return Order
                  </button>
                )}
                
                {/* Show message if return period expired */}
                {!order.canReturn && order.status === 'Delivered' && (
                  <div style={{
                    color: '#6b7280',
                    fontSize: '0.875rem',
                    lineHeight: '1.25rem',
                    fontStyle: 'italic'
                  }}>
                    Return period expired
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
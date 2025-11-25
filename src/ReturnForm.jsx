import React, { useState } from 'react';

export default function ReturnForm({ order, onSubmit, onCancel }) {
  // Calculate days_to_return based on order date (30 days return policy)
  const calculateDaysToReturn = () => {
    const orderDate = new Date(order.orderDate);
    const today = new Date();
    const daysPassed = Math.floor((today - orderDate) / (1000 * 60 * 60 * 24));
    const daysRemaining = Math.max(7 - daysPassed, 1);
    return daysRemaining;
  };

  const [formData, setFormData] = useState({
    category: order.category,
    price: order.price,
    days_to_return: calculateDaysToReturn(),
    return_reason: '',
    rating: order.rating ?? 0  // From CSV - NOT editable
  });
  
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.return_reason) {
      alert('Please select a return reason');
      return;
    }
    
    setIsSubmitting(true);
    
    // Prepare data for ML model
    const mlData = {
      category: formData.category,
      price: formData.price,
      days_to_return: formData.days_to_return,
      return_reason: formData.return_reason,
      rating: formData.rating
    };
    
    // Print JSON data to console
    console.log('═══════════════════════════════════════════');
    console.log('RETURN REQUEST JSON DATA:');
    console.log('═══════════════════════════════════════════');
    console.log(JSON.stringify(mlData, null, 2));
    console.log('═══════════════════════════════════════════');
    
    // Also show in alert
    alert(`Return Request Data:\n\n${JSON.stringify(mlData, null, 2)}`);
    
  // In handleSubmit function, uncomment this section:
try {
  const response = await fetch('http://localhost:5000/predict_return', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(mlData)
  });

  if (!response.ok) {
    throw new Error('ML prediction failed');
  }

  const result = await response.json();
  console.log('ML Model Response:', result);

  if (result.prediction === 'fake') {
    alert(`⚠️ Return Request Flagged as Suspicious!\nConfidence: ${(result.confidence * 100).toFixed(1)}%`);
  } else {
    alert(`✅ Return Request Verified as Genuine!\nConfidence: ${(result.confidence * 100).toFixed(1)}%`);
  }

  // Add ML result to form data
  formData.ml_prediction = result.prediction;
  formData.ml_confidence = result.confidence;
} catch (error) {
  console.error('ML Model Error:', error);
  alert('Could not verify return with ML model. Proceeding anyway...');
}

    
    setIsSubmitting(false);
    onSubmit(formData);
  };

  const returnReasons = [
    'Wrong Item',
    'Fake Promise',
    'Damaged',
    'Not Needed',
    'Late Delivery'
  ];

  // Calculate how many days have passed since order
  const orderDate = new Date(order.orderDate);
  const today = new Date();
  const daysPassed = Math.floor((today - orderDate) / (1000 * 60 * 60 * 24));

  return (
    <div style={{
      maxWidth: '42rem',
      margin: '0 auto',
      padding: '1.5rem'
    }}>
      <h1 style={{
        fontSize: '1.875rem',
        lineHeight: '2.25rem',
        fontWeight: '800',
        marginBottom: '1.5rem',
        color: '#ffffff'
      }}>Return Order</h1>
      
      <div style={{
        backgroundColor: '#1e293b',
        padding: '1rem',
        borderRadius: '0.5rem',
        marginBottom: '1.5rem',
        border: '1px solid #374151'
      }}>
        <h3 style={{
          fontWeight: '600',
          color: '#ffffff',
          fontSize: '1.125rem',
          lineHeight: '1.75rem',
          marginBottom: '0.5rem'
        }}>{order.name}</h3>
        <p style={{
          color: '#4ade80',
          fontWeight: '700',
          fontSize: '1.25rem',
          lineHeight: '1.75rem'
        }}>
          ₹{order.price?.toLocaleString('en-IN')}
        </p>
        <p style={{
          color: '#9ca3af',
          fontSize: '0.875rem',
          lineHeight: '1.25rem',
          marginTop: '0.25rem'
        }}>Category: {order.category}</p>
        <p style={{
          color: '#fbbf24',
          fontSize: '0.875rem',
          lineHeight: '1.25rem',
          marginTop: '0.25rem'
        }}>
          Product Rating: {formData.rating > 0 ? `${formData.rating.toFixed(1)}/5 ⭐` : 'Not rated'}
        </p>
        <p style={{
          color: '#60a5fa',
          fontSize: '0.875rem',
          lineHeight: '1.25rem',
          marginTop: '0.25rem'
        }}>
          Order placed {daysPassed} day{daysPassed !== 1 ? 's' : ''} ago
        </p>
      </div>

      <form onSubmit={handleSubmit} style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '1.5rem'
      }}>
        <div>
          <label style={{
            display: 'block',
            fontWeight: '500',
            marginBottom: '0.5rem',
            color: '#ffffff'
          }}>
            Return Reason <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <select
            value={formData.return_reason}
            onChange={(e) => setFormData({ ...formData, return_reason: e.target.value })}
            style={{
              width: '100%',
              border: '1px solid #4b5563',
              borderRadius: '0.5rem',
              padding: '0.75rem',
              backgroundColor: '#1e293b',
              color: '#ffffff',
              outline: 'none'
            }}
            required
          >
            <option value="">Select a reason</option>
            {returnReasons.map(reason => (
              <option key={reason} value={reason}>{reason}</option>
            ))}
          </select>
        </div>

        {/* Days to Return - Auto-calculated from 7-day policy */}
        <div>
          <label style={{
            display: 'block',
            fontWeight: '500',
            marginBottom: '0.5rem',
            color: '#ffffff'
          }}>
            Days Remaining to Return
          </label>
          <input
            type="number"
            value={formData.days_to_return}
            readOnly
            disabled
            style={{
              width: '100%',
              border: '1px solid #4b5563',
              borderRadius: '0.5rem',
              padding: '0.75rem',
              backgroundColor: '#374151',
              color: '#9ca3af',
              cursor: 'not-allowed',
              fontWeight: '600',
              fontSize: '1.125rem',
              outline: 'none'
            }}
          />
          <p style={{
            fontSize: '0.75rem',
            color: '#9ca3af',
            marginTop: '0.25rem'
          }}>
            ⓘ Calculated based on 7-day return policy from order date
          </p>
          <p style={{
            fontSize: '0.75rem',
            color: '#60a5fa',
            marginTop: '0.25rem'
          }}>
            {daysPassed >= 7 
              ? '⚠️ Return period has technically expired, but you can still submit a request'
              : `✓ You have ${formData.days_to_return} day${formData.days_to_return !== 1 ? 's' : ''} left to return this item`
            }
          </p>
        </div>

        {/* Rating - DISPLAY ONLY (from CSV) - NO INTERACTION */}
        <div>
          <label style={{
            display: 'block',
            fontWeight: '500',
            marginBottom: '0.5rem',
            color: '#ffffff'
          }}>
            Rating (0-5)
          </label>
          
          {/* NON-INTERACTIVE STARS - Just for display */}
          <div style={{
            display: 'flex',
            gap: '0.5rem',
            marginBottom: '0.5rem',
            pointerEvents: 'none',
            userSelect: 'none'
          }}>
            {[1, 2, 3, 4, 5].map(star => (
              <span
                key={star}
                style={{
                  fontSize: '2.25rem',
                  lineHeight: '2.25rem',
                  color: star <= Math.round(formData.rating) ? '#fbbf24' : '#4b5563'
                }}
              >
                ★
              </span>
            ))}
          </div>
          
          <p style={{
            fontSize: '0.875rem',
            color: '#d1d5db',
            backgroundColor: '#1e293b',
            padding: '0.5rem',
            borderRadius: '0.25rem'
          }}>
            <strong>Product rating from CSV:</strong> {formData.rating > 0 ? `${formData.rating.toFixed(1)}/5` : 'Not available'}
          </p>
          <p style={{
            fontSize: '0.75rem',
            color: '#f59e0b',
            marginTop: '0.5rem'
          }}>
            ⚠️ This rating is automatically taken from the product data and cannot be changed
          </p>
        </div>

        {/* Summary Box */}
        <div style={{
          backgroundColor: 'rgba(30, 58, 138, 0.2)',
          border: '1px solid #1d4ed8',
          borderRadius: '0.5rem',
          padding: '1rem'
        }}>
          <h4 style={{
            fontWeight: '600',
            color: '#93c5fd',
            marginBottom: '0.5rem'
          }}>📋 Return Request Summary</h4>
          <div style={{
            backgroundColor: '#0f172a',
            padding: '0.75rem',
            borderRadius: '0.25rem',
            fontFamily: 'monospace',
            fontSize: '0.75rem',
            color: '#d1d5db',
            overflowX: 'auto'
          }}>
            <pre>{JSON.stringify({
              category: formData.category,
              price: formData.price,
              days_to_return: formData.days_to_return,
              return_reason: formData.return_reason || 'Not selected',
              rating: formData.rating
            }, null, 2)}</pre>
          </div>
        </div>

        <div style={{
          display: 'flex',
          gap: '1rem'
        }}>
          <button
            type="submit"
            disabled={isSubmitting}
            style={{
              flex: 1,
              padding: '0.75rem 1.5rem',
              backgroundColor: '#ef4444',
              color: '#ffffff',
              borderRadius: '0.5rem',
              fontWeight: '600',
              boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
              transition: 'all 0.15s ease-in-out',
              opacity: isSubmitting ? 0.5 : 1,
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              border: 'none'
            }}
            onMouseOver={(e) => {
              if (!isSubmitting) {
                e.target.style.backgroundColor = '#dc2626';
                e.target.style.boxShadow = '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)';
              }
            }}
            onMouseOut={(e) => {
              if (!isSubmitting) {
                e.target.style.backgroundColor = '#ef4444';
                e.target.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)';
              }
            }}
          >
            {isSubmitting ? '⏳ Processing...' : '✓ Submit Return Request'}
          </button>
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            style={{
              flex: 1,
              padding: '0.75rem 1.5rem',
              backgroundColor: '#4b5563',
              color: '#ffffff',
              borderRadius: '0.5rem',
              fontWeight: '600',
              border: 'none',
              boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
              transition: 'all 0.15s ease-in-out',
              cursor: 'pointer'
            }}
            onMouseOver={(e) => {
              if (!isSubmitting) {
                e.target.style.backgroundColor = '#374151';
                e.target.style.boxShadow = '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)';
              }
            }}
            onMouseOut={(e) => {
              if (!isSubmitting) {
                e.target.style.backgroundColor = '#4b5563';
                e.target.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)';
              }
            }}
          >
            ✕ Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
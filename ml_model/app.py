from flask import Flask, request, jsonify
from flask_cors import CORS
import numpy as np
import pickle
import pandas as pd

app = Flask(__name__)
CORS(app)  # Enable CORS for React frontend
 
# Load model parameters at startup
def load_ann_model():
    """Load trained model parameters and preprocessing objects"""
    try:
        with open('ann_model.pkl', 'rb') as f:
            data = pickle.load(f)
        
        print("ANN model loaded successfully!")
        return data
    except FileNotFoundError:
        print("ERROR: ann_model.pkl not found. Please train the model first by running train_ann.py")
        raise
    except Exception as e:
        print(f"ERROR loading model: {e}")
        raise
# Load model at startup
model_data = load_ann_model()
ann_model = model_data['model']
scaler = model_data['scaler']
label_encoders = model_data['label_encoders']
feature_order = model_data['feature_order']

@app.route('/predict_return', methods=['POST'])
def predict_return():
    """
    Endpoint to predict if a return request is fake or genuine
    
    Expected JSON body:
    {
        "category": "Electronics",
        "price": 599.99,
        "days_to_return": 15,
        "return_reason": "damaged",
        "rating": 4
    }
    """
    try:
        # Get JSON data from request
        data = request.get_json()
        print(f"Received data for prediction: {data}")
        if not data:
            return jsonify({'error': 'No data provided'}), 400
        
        # Validate required fields
        required_fields = ['category', 'price', 'days_to_return', 'return_reason', 'rating']
        missing_fields = [field for field in required_fields if field not in data]
        
        if missing_fields:
            return jsonify({'error': f'Missing fields: {", ".join(missing_fields)}'}), 400
        
        # Extract features
        category = data['category']
        price = float(data['price'])
        days_to_return = int(data['days_to_return'])
        return_reason = data['return_reason']
        rating = int(data['rating'])
        
        # Encode categorical features
        try:
            category_encoded = label_encoders['category'].transform([category])[0]
        except ValueError:
            return jsonify({'error': f'Unknown category: {category}'}), 400
            
        try:
            return_reason_encoded = label_encoders['return_reason'].transform([return_reason])[0]
        except ValueError:
            return jsonify({'error': f'Unknown return reason: {return_reason}'}), 400
        
        # Create feature array (must match training feature order)
        # Order: price, days_to_return, rating, category, return_reason
        feature_values = [price, days_to_return, rating, category_encoded, return_reason_encoded]
        features_df = pd.DataFrame([feature_values], columns=feature_order)
        
        # Scale numerical features
        numerical_features = ['price', 'days_to_return', 'rating']
        features_df[numerical_features] = scaler.transform(features_df[numerical_features])
        
        # Get prediction probability
        prob = ann_model.predict_proba(features_df)[0][1]  # Probability of class 1 (fake)
        
        # Determine prediction
        prediction = 'fake' if prob > 0.5 else 'genuine'
        confidence = prob if prob > 0.5 else (1 - prob)
        
        # Log prediction
        print(f"Prediction: {prediction} (confidence: {confidence:.2%})")
        
        return jsonify({
            'prediction': prediction,
            'confidence': float(confidence),
            'probability': float(prob),
            'details': {
                'category': category,
                'price': price,
                'days_to_return': days_to_return,
                'return_reason': return_reason,
                'rating': rating
            }
        })
        
    except Exception as e:
        print(f"Error during prediction: {e}")
        return jsonify({'error': str(e)}), 500


@app.route('/health', methods=['GET'])
def health():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'model': 'loaded',
        'model_type': 'scikit-learn MLPClassifier'
    })

@app.route('/model_info', methods=['GET'])
def model_info():
    """Get detailed model information"""
    return jsonify({
        'model_type': 'scikit-learn MLPClassifier',
        'features': feature_order,
        'categories': list(label_encoders['category'].classes_),
        'return_reasons': list(label_encoders['return_reason'].classes_)
    })

@app.route('/batch_predict', methods=['POST'])
def batch_predict():
    """
    Endpoint for batch predictions (multiple returns at once)
    
    Expected JSON body:
    {
        "returns": [
            {"category": "Electronics", "price": 599.99, ...},
            {"category": "Clothing", "price": 49.99, ...},
            ...
        ]
    }
    """
    try:
        data = request.get_json()
        
        if not data or 'returns' not in data:
            return jsonify({'error': 'No returns array provided'}), 400
        
        returns = data['returns']
        predictions = []
        
        for idx, return_data in enumerate(returns):
            try:
                # Extract and encode features
                category = return_data['category']
                price = float(return_data['price'])
                days_to_return = int(return_data['days_to_return'])
                return_reason = return_data['return_reason']
                rating = int(return_data['rating'])
                
                category_encoded = label_encoders['category'].transform([category])[0]
                return_reason_encoded = label_encoders['return_reason'].transform([return_reason])[0]
                
                feature_values = [price, days_to_return, rating, category_encoded, return_reason_encoded]
                features_df = pd.DataFrame([feature_values], columns=feature_order)
                
                numerical_features = ['price', 'days_to_return', 'rating']
                features_df[numerical_features] = scaler.transform(features_df[numerical_features])
                
                prob = ann_model.predict_proba(features_df)[0][1]

                prediction = 'fake' if prob > 0.5 else 'genuine'
                confidence = prob if prob > 0.5 else (1 - prob)
                
                predictions.append({
                    'index': idx,
                    'prediction': prediction,
                    'confidence': float(confidence),
                    'probability': float(prob)
                })
                
            except Exception as e:
                predictions.append({
                    'index': idx,
                    'error': str(e)
                })
        
        return jsonify({'predictions': predictions})
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    print("\n" + "="*60)
    print("🚀 Fraud Detection API Server Starting...")
    print("="*60)
    print(f"✓ Model type: scikit-learn MLPClassifier")
    print(f"✓ Available categories: {list(label_encoders['category'].classes_)}")
    print(f"✓ Available return reasons: {list(label_encoders['return_reason'].classes_)}")
    print("="*60)
    print("\nEndpoints:")
    print("  POST /predict_return     - Single prediction")
    print("  POST /batch_predict      - Batch predictions")
    print("  GET  /health             - Health check")
    print("  GET  /model_info         - Model details")
    print("\nServer running on http://localhost:5000")
    print("="*60 + "\n")
    
    app.run(debug=True, port=5000, host='0.0.0.0')

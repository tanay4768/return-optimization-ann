import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.neural_network import MLPClassifier
from sklearn.metrics import classification_report, accuracy_score
import pickle

print("Starting model training script...")

# 1. Load the dataset
try:
    df = pd.read_csv('dataset.csv')
    print("Dataset loaded successfully.")
except FileNotFoundError:
    print("Error: dataset.csv not found. Make sure it's in the same directory.")
    exit()

# 2. Preprocessing
print("Preprocessing data...")

# Drop unnecessary columns
df = df.drop(['order_id', 'customer_id', 'product_id'], axis=1)

# Define categorical and numerical features
categorical_features = ['category', 'return_reason']
numerical_features = ['price', 'days_to_return', 'rating']
target = 'is_fake'

# Encode categorical features
label_encoders = {}
for col in categorical_features:
    le = LabelEncoder()
    df[col] = le.fit_transform(df[col])
    label_encoders[col] = le
print("Categorical features encoded.")

# Separate features (X) and target (y)
X = df.drop(target, axis=1)
y = df[target]

# Ensure feature order is consistent for prediction
feature_order = ['price', 'days_to_return', 'rating', 'category', 'return_reason']
X = X[feature_order]

# Split data (using the full dataset for final model training)
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

# Scale numerical features
scaler = StandardScaler()
X_train[numerical_features] = scaler.fit_transform(X_train[numerical_features])
X_test[numerical_features] = scaler.transform(X_test[numerical_features])
print("Numerical features scaled.")

# 3. Train the ANN model
print("\nTraining MLPClassifier model...")
ann_model = MLPClassifier(random_state=42, max_iter=1000, hidden_layer_sizes=(100, 50), activation='relu', solver='adam')
ann_model.fit(X_train, y_train)
print("Model training complete.")

# 4. Save the model and preprocessing objects
model_payload = {'model': ann_model, 'scaler': scaler, 'label_encoders': label_encoders, 'feature_order': feature_order}
with open('ann_model.pkl', 'wb') as f:
    pickle.dump(model_payload, f)

print("\n✅ Model, scaler, and label encoders saved to ann_model.pkl")
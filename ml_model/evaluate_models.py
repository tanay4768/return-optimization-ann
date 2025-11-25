import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.metrics import accuracy_score, classification_report

# Import classifiers
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.neural_network import MLPClassifier
from sklearn.naive_bayes import GaussianNB
from sklearn.linear_model import LogisticRegression
from sklearn.svm import SVC

print("Starting model evaluation script...")

# 1. Load the dataset
try:
    df = pd.read_csv('dataset.csv')
    print("Dataset loaded successfully.")
except FileNotFoundError:
    print("Error: synthetic_ecommerce_returns.csv not found. Make sure it's in the same directory.")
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

# Split data
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

# Scale numerical features
scaler = StandardScaler()
X_train[numerical_features] = scaler.fit_transform(X_train[numerical_features])
X_test[numerical_features] = scaler.transform(X_test[numerical_features])
print("Numerical features scaled.")

# 3. Define models to evaluate
print("\nInitializing models...")
models = {
    "Decision Tree": DecisionTreeClassifier(random_state=42),
    "Random Forest": RandomForestClassifier(random_state=42),
    "Neural Network (ANN)": MLPClassifier(random_state=42, max_iter=1000, hidden_layer_sizes=(100,50)),
    "Gaussian Naive Bayes": GaussianNB(),
    "Logistic Regression": LogisticRegression(random_state=42),
    "Support Vector Machine": SVC(random_state=42)
}

# 4. Train and evaluate each model
print("Starting training and evaluation loop...\n")

results = {}

for name, model in models.items():
    print(f"--- Evaluating {name} ---")
    
    # Train the model
    model.fit(X_train, y_train)
    
    # Make predictions on the test set
    y_pred = model.predict(X_test)
    
    # Evaluate the model
    accuracy = accuracy_score(y_test, y_pred)
    report = classification_report(y_test, y_pred)
    
    results[name] = accuracy
    
    print(f"Accuracy: {accuracy:.4f}")
    print("Classification Report:")
    print(report)
    print("-" * (20 + len(name)))
    print("\n")

print("--- All Models Evaluated ---")
for name, acc in sorted(results.items(), key=lambda item: item[1], reverse=True):
    print(f"{name}: {acc:.4f} Accuracy")
print("----------------------------")
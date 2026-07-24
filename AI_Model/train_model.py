import pandas as pd
from sklearn.ensemble import RandomForestClassifier
import joblib

# Sample dataset
data = {
    "http": [1, 0, 1, 0, 1, 0],
    "shortener": [1, 0, 0, 0, 1, 0],
    "login": [1, 0, 0, 1, 1, 0],
    "trusted": [0, 1, 1, 0, 0, 1],
    "label": [1, 0, 0, 1, 1, 0]
}

df = pd.DataFrame(data)

X = df[["http", "shortener", "login", "trusted"]]
y = df["label"]

model = RandomForestClassifier()
model.fit(X, y)

joblib.dump(model, "qr_model.pkl")

print("Model trained successfully!")
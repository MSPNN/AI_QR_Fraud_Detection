from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import joblib
import numpy as np
import sqlite3
import os

from qr_scanner import scan_qr
from google_safe_browsing import check_url

app = Flask(
    __name__,
    static_folder="../Frontend",
    static_url_path=""
)

CORS(app)

# -----------------------------
# Paths
# -----------------------------
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

MODEL_PATH = os.path.join(BASE_DIR, "..", "AI_Model", "qr_model.pkl")
DB_PATH = os.path.join(BASE_DIR, "..", "Database", "scan_history.db")

# Load AI Model
model = joblib.load(MODEL_PATH)


@app.route('/')
def home():
    return send_from_directory(app.static_folder, "index.html")


# -------------------------------------
# Manual URL Scan
# -------------------------------------
@app.route('/scan', methods=['POST'])
def scan():

    data = request.json

    qr_text = data.get("qr_data", "").lower()

    risk_score = 0
    reasons = []

    # -------------------------
    # Google Safe Browsing
    # -------------------------
    google_result = check_url(qr_text)

    if "Unsafe" in google_result:
        risk_score += 40
        reasons.append("Malware detected by Google Safe Browsing")

    # -------------------------
    # Feature Extraction
    # -------------------------
    http = 1 if qr_text.startswith("http://") else 0

    shortener = 1 if any(x in qr_text for x in [
        "bit.ly",
        "tinyurl.com",
        "t.co",
        "goo.gl",
        "rb.gy"
    ]) else 0

    login = 1 if "login" in qr_text else 0

    trusted = 1 if any(x in qr_text for x in [
        "google.com",
        "github.com",
        "youtube.com",
        "openai.com"
    ]) else 0

    features = np.array([[http, shortener, login, trusted]])

    prediction = model.predict(features)[0]

    ai_result = "✅ Safe" if prediction == 0 else "🔴 Fraudulent"

    if trusted:
        reasons.append("Trusted Domain")

    if http:
        risk_score += 30
        reasons.append("Uses HTTP")

    if shortener:
        risk_score += 30
        reasons.append("Shortened URL")

    if login:
        risk_score += 10
        reasons.append("Contains Login Keyword")

    conn = sqlite3.connect(DB_PATH)

    cursor = conn.cursor()

    cursor.execute(
        """
        INSERT INTO scans(qr_data, ai_prediction, risk_score)
        VALUES (?, ?, ?)
        """,
        (qr_text, ai_result, risk_score)
    )

    conn.commit()

    conn.close()

    return jsonify({
        "qr_data": qr_text,
        "ai_prediction": ai_result,
        "google_result": google_result,
        "risk_score": risk_score,
        "reasons": reasons
    })
# -------------------------------------
# QR Image Scan
# -------------------------------------
@app.route('/scan-image', methods=['POST'])
def scan_image():

    if 'image' not in request.files:
        return jsonify({"error": "No image uploaded"}), 400

    image = request.files['image']

    image_path = os.path.join(BASE_DIR, "temp_qr.png")
    image.save(image_path)

    qr_text = scan_qr(image_path)

    if qr_text is None:
        return jsonify({
            "result": "No QR Code Found"
        })

    qr_text = qr_text.lower()

    risk_score = 0
    reasons = []

    # -------------------------
    # Google Safe Browsing
    # -------------------------
    google_result = check_url(qr_text)

    if "Unsafe" in google_result:
        risk_score += 40
        reasons.append("Malware detected by Google Safe Browsing")

    # -------------------------
    # Feature Extraction
    # -------------------------
    http = 1 if qr_text.startswith("http://") else 0

    shortener = 1 if any(x in qr_text for x in [
        "bit.ly",
        "tinyurl.com",
        "t.co",
        "goo.gl",
        "rb.gy"
    ]) else 0

    login = 1 if "login" in qr_text else 0

    trusted = 1 if any(x in qr_text for x in [
        "google.com",
        "github.com",
        "youtube.com",
        "openai.com"
    ]) else 0

    features = np.array([[http, shortener, login, trusted]])

    prediction = model.predict(features)[0]

    ai_result = "✅ Safe" if prediction == 0 else "🔴 Fraudulent"

    if trusted:
        reasons.append("Trusted Domain")

    if http:
        risk_score += 30
        reasons.append("Uses HTTP")

    if shortener:
        risk_score += 30
        reasons.append("Shortened URL")

    if login:
        risk_score += 10
        reasons.append("Contains Login Keyword")

    conn = sqlite3.connect(DB_PATH)

    cursor = conn.cursor()

    cursor.execute(
        """
        INSERT INTO scans(qr_data, ai_prediction, risk_score)
        VALUES (?, ?, ?)
        """,
        (qr_text, ai_result, risk_score)
    )

    conn.commit()
    conn.close()

    return jsonify({
        "qr_data": qr_text,
        "ai_prediction": ai_result,
        "google_result": google_result,
        "risk_score": risk_score,
        "reasons": reasons
    })


# -------------------------------------
# Scan History
# -------------------------------------
@app.route('/history', methods=['GET'])
def history():

    conn = sqlite3.connect(DB_PATH)

    cursor = conn.cursor()

    cursor.execute("""
        SELECT qr_data, ai_prediction, risk_score, scan_time
        FROM scans
        ORDER BY id DESC
    """)

    rows = cursor.fetchall()

    conn.close()

    history = []

    for row in rows:

        history.append({
            "qr_data": row[0],
            "ai_prediction": row[1],
            "risk_score": row[2],
            "scan_time": row[3]
        })

    return jsonify(history)


if __name__ == "__main__":
    print("Running Flask...")
    app.run(debug=True)
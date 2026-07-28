// ---------------------------
// Manual URL Scan
// ---------------------------
async function scanQR() {

    const qr = document.getElementById("qrData").value;

    if (qr.trim() === "") {
        alert("Please enter a URL");
        return;
    }

    try {

        const response = await fetch("http://127.0.0.1:5000/scan", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                qr_data: qr
            })
        });

        const data = await response.json();

        document.getElementById("result").innerHTML = `
        <div style="padding:15px;border-radius:10px;background:white">

            <h2>🔗 QR Content</h2>
            <p>${data.qr_data}</p>

            <hr>

            <h2>🤖 AI Prediction</h2>
            <h3 style="color:${data.ai_prediction.includes("Safe") ? "green" : "red"}">
                ${data.ai_prediction}
            </h3>

            <h2>🛡 Google Safe Browsing</h2>
            <h3>${data.google_result}</h3>

            <h2>📊 Risk Score</h2>
            <h3>${data.risk_score}%</h3>

            <h2>📋 Detection Reasons</h2>
            <p>${data.reasons.join("<br>")}</p>

        </div>
        `;

        loadHistory();

    } catch (error) {

        alert("Backend Error");
        console.log(error);

    }

}



// ---------------------------
// QR Image Scan
// ---------------------------
async function scanImage() {

    const fileInput = document.getElementById("qrImage");

    if (fileInput.files.length === 0) {
        alert("Choose QR Image");
        return;
    }

    const formData = new FormData();

    formData.append("image", fileInput.files[0]);

    try {

        const response = await fetch("http://127.0.0.1:5000/scan-image", {
            method: "POST",
            body: formData
        });

        const data = await response.json();

        document.getElementById("result").innerHTML = `
        <div style="padding:15px;border-radius:10px;background:white">

            <h2>🖼 QR Content</h2>
            <p>${data.qr_data}</p>

            <hr>

            <h2>🤖 AI Prediction</h2>
            <h3 style="color:${data.ai_prediction.includes("Safe") ? "green" : "red"}">
                ${data.ai_prediction}
            </h3>

            <h2>🛡 Google Safe Browsing</h2>
            <h3>${data.google_result}</h3>

            <h2>📊 Risk Score</h2>
            <h3>${data.risk_score}%</h3>

        </div>
        `;

        loadHistory();

    } catch (error) {

        alert("Backend Error");
        console.log(error);

    }

}



// ---------------------------
// Camera QR Scan
// ---------------------------
function startCamera() {

    const html5QrCode = new Html5Qrcode("reader");

    html5QrCode.start(
        { facingMode: "environment" },
        {
            fps: 10,
            qrbox: 250
        },
        function (decodedText) {

            html5QrCode.stop();

            document.getElementById("qrData").value = decodedText;

            scanQR();

        },
        function (errorMessage) {
            // Ignore scan errors
        }

    ).catch(err => {

        alert("Unable to access camera");

        console.log(err);

    });

}



// ---------------------------
// Scan History
// ---------------------------
async function loadHistory() {

    try {

        const response = await fetch("http://127.0.0.1:5000/history");

        const data = await response.json();

        const tbody = document.querySelector("#historyTable tbody");

        tbody.innerHTML = "";

        data.forEach(item => {

            tbody.innerHTML += `
            <tr>

                <td>${item.qr_data}</td>

                <td style="color:${item.ai_prediction.includes("Safe") ? "green" : "red"}">
                    ${item.ai_prediction}
                </td>

                <td>${item.risk_score}%</td>

                <td>${item.scan_time}</td>

            </tr>
            `;

        });

    } catch (error) {

        console.log(error);

    }

}



// Load history automatically
window.onload = loadHistory;
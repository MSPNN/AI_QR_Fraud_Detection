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

        document.getElementById("result").innerHTML =
            `
            <h2>AI Prediction: ${data.ai_prediction}</h2>
            <h3>Google Safe Browsing: ${data.google_result}</h3>
            <h3>Risk Score: ${data.risk_score}%</h3>
            <p><b>Reasons:</b><br>${data.reasons.join("<br>")}</p>
            `;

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
        alert("Choose a QR Image");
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

        document.getElementById("result").innerHTML =
            `
            <h2>QR Data</h2>
            <p>${data.qr_data}</p>

            <h2>AI Prediction</h2>
            <p>${data.ai_prediction}</p>

            <h2>Google Safe Browsing</h2>
            <p>${data.google_result}</p>

            <h2>Risk Score</h2>
            <p>${data.risk_score}%</p>
            `;

    } catch (error) {

        alert("Backend Error");
        console.log(error);

    }

}


// ---------------------------
// Scan History
// ---------------------------
async function loadHistory() {

    const response = await fetch("http://127.0.0.1:5000/history");

    const data = await response.json();

    const tbody = document.querySelector("#historyTable tbody");

    tbody.innerHTML = "";

    data.forEach(item => {

        tbody.innerHTML += `
        <tr>
            <td>${item.qr_data}</td>
            <td>${item.ai_prediction}</td>
            <td>${item.risk_score}</td>
            <td>${item.scan_time}</td>
        </tr>
        `;

    });

}
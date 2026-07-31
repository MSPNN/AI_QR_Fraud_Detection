/* =========================================================
   AI QR FRAUD DETECTION
   FRONTEND JAVASCRIPT
========================================================= */


/* =========================================================
   BACKEND CONFIGURATION
========================================================= */

/*
   Your Flask server is currently running at:

   http://127.0.0.1:5000

   IMPORTANT:
   Your friend's backend may use different API routes.

   Change these routes only if your app.py uses different
   endpoint names.
*/

const API_BASE = "http://127.0.0.1:5000";

const API = {

    scanURL: API_BASE + "/scan",

    scanQR: API_BASE + "/scan-qr",

    health: API_BASE + "/"

};


/* =========================================================
   GLOBAL VARIABLES
========================================================= */

let qrScanner = null;

let largeScanner = null;

let historyData = [];


/* =========================================================
   PAGE NAVIGATION
========================================================= */

function showSection(sectionId, button = null) {

    document.querySelectorAll(".section").forEach(section => {
        section.classList.remove("active-section");
    });

    const section = document.getElementById(sectionId);

    if (section) {
        section.classList.add("active-section");
    }

    document.querySelectorAll(".menu-item").forEach(item => {
        item.classList.remove("active");
    });

    if (button) {
        button.classList.add("active");
    }

    const titles = {

        dashboard: "Dashboard",

        scanner: "QR Security Scanner",

        history: "Scan History",

        analysis: "URL Analysis",

        statistics: "Statistics",

        threatmap: "Threat Map",

        settings: "Settings"

    };

    document.getElementById("pageTitle").textContent =
        titles[sectionId] || "Dashboard";

    closeSidebar();

}


/* =========================================================
   MOBILE SIDEBAR
========================================================= */

function toggleSidebar() {

    document.getElementById("sidebar")
        .classList.toggle("open");

}

function closeSidebar() {

    document.getElementById("sidebar")
        .classList.remove("open");

}


/* =========================================================
   THEME
========================================================= */

function toggleTheme() {

    document.body.classList.toggle("light-mode");

    showToast("Theme updated");

}


/* =========================================================
   SCANNER TABS
========================================================= */

function openScannerTab(tab, button) {

    document.querySelectorAll(".scanner-tab")
        .forEach(element => element.classList.add("hidden"));

    document.querySelectorAll(".tab")
        .forEach(element => element.classList.remove("active"));

    button.classList.add("active");

    if (tab === "camera") {

        document.getElementById("cameraTab")
            .classList.remove("hidden");

    }

    if (tab === "upload") {

        document.getElementById("uploadTab")
            .classList.remove("hidden");

    }

    if (tab === "url") {

        document.getElementById("urlTab")
            .classList.remove("hidden");

    }

}


/* =========================================================
   START CAMERA
========================================================= */

function startCamera() {

    if (qrScanner) {

        try {
            qrScanner.clear();
        } catch (error) {}

    }

    qrScanner = new Html5Qrcode("reader");

    qrScanner.start(

        { facingMode: "environment" },

        {
            fps: 10,
            qrbox: {
                width: 220,
                height: 220
            }
        },

        decodedText => {

            stopCamera();

            processScannedData(decodedText);

        },

        errorMessage => {

            // Ignore continuous scanner errors.

        }

    ).catch(error => {

        console.error(error);

        showToast(
            "Camera unavailable. Check browser permission."
        );

    });

}


function stopCamera() {

    if (!qrScanner) return;

    qrScanner.stop()
        .then(() => {

            qrScanner.clear();

        })
        .catch(() => {});

}


/* =========================================================
   LARGE CAMERA
========================================================= */

function startLargeCamera() {

    if (largeScanner) {

        try {
            largeScanner.clear();
        } catch (error) {}

    }

    largeScanner = new Html5Qrcode("readerLarge");

    largeScanner.start(

        { facingMode: "environment" },

        {
            fps: 10,
            qrbox: {
                width: 280,
                height: 280
            }
        },

        decodedText => {

            try {
                largeScanner.stop();
            } catch (error) {}

            processScannedData(decodedText);

        },

        errorMessage => {}

    ).catch(error => {

        console.error(error);

        showToast("Unable to start camera");

    });

}


/* =========================================================
   UPLOAD QR IMAGE
========================================================= */

function scanUploadedQR(event) {

    const file = event.target.files[0];

    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {

        showToast("Image must be below 5 MB");

        return;

    }

    showLoading();

    const scanner = new Html5Qrcode("reader");

    scanner.scanFile(file, true)

        .then(decodedText => {

            hideLoading();

            processScannedData(decodedText);

        })

        .catch(error => {

            hideLoading();

            console.error(error);

            showToast(
                "Could not detect a QR code in this image."
            );

        });

}


/* =========================================================
   PROCESS QR DATA
========================================================= */

function processScannedData(data) {

    if (!data) return;

    showLoading();

    analyzeWithBackend(data)

        .then(result => {

            hideLoading();

            displayResult(
                data,
                result
            );

        })

        .catch(error => {

            console.warn(
                "Backend unavailable:",
                error
            );

            /*
                Demo fallback.

                This allows you to test the frontend even if
                your friend's API endpoint is different.
            */

            const demoResult =
                localDemoAnalysis(data);

            hideLoading();

            displayResult(
                data,
                demoResult
            );

            showToast(
                "Demo analysis used - check backend API"
            );

        });

}


/* =========================================================
   ANALYZE URL BUTTON
========================================================= */

function analyzeURL() {

    const input =
        document.getElementById("urlInput");

    const url =
        input.value.trim();

    if (!url) {

        showToast("Please enter a URL");

        input.focus();

        return;

    }

    processScannedData(url);

}


/* =========================================================
   BACKEND REQUEST
========================================================= */

async function analyzeWithBackend(data) {

    /*
       Most Flask projects accept JSON like:

       {
           "url": "https://example.com"
       }

       If your app.py expects another format,
       change this section.
    */

    const response = await fetch(API.scanURL, {

        method: "POST",

        headers: {
            "Content-Type": "application/json"
        },

        body: JSON.stringify({
            qr_url: data
        })

    });

    if (!response.ok) {

        throw new Error(
            "Backend returned HTTP " +
            response.status
        );

    }

    return await response.json();

}


/* =========================================================
   DEMO AI ANALYSIS
========================================================= */

function localDemoAnalysis(data) {

    const lower =
        data.toLowerCase();

    let score = 8;

    let status = "SAFE";

    let reasons = [];


    /* IP address */

    if (
        /^https?:\/\/\d{1,3}(\.\d{1,3}){3}/
            .test(data)
    ) {

        score += 30;

        reasons.push(
            "URL uses an IP address"
        );

    }


    /* HTTP */

    if (
        lower.startsWith("http://")
    ) {

        score += 20;

        reasons.push(
            "HTTPS connection not detected"
        );

    }


    /* Login keywords */

    const suspiciousWords = [

        "login",
        "verify",
        "verification",
        "password",
        "account",
        "signin",
        "bank",
        "payment",
        "claim",
        "update"

    ];

    const foundWords =
        suspiciousWords.filter(
            word => lower.includes(word)
        );

    if (foundWords.length > 0) {

        score +=
            Math.min(
                foundWords.length * 10,
                40
            );

        reasons.push(
            "Suspicious keywords detected"
        );

    }


    /* URL shortening */

    const shorteners = [

        "bit.ly",
        "tinyurl.com",
        "t.co",
        "shorturl.at"

    ];

    if (
        shorteners.some(
            domain => lower.includes(domain)
        )
    ) {

        score += 25;

        reasons.push(
            "URL shortening service detected"
        );

    }


    score =
        Math.min(score, 100);


    if (score >= 70) {

        status = "HIGH RISK";

    }
    else if (score >= 35) {

        status = "SUSPICIOUS";

    }
    else {

        status = "SAFE";

    }


    if (reasons.length === 0) {

        reasons.push(
            "No obvious suspicious patterns detected"
        );

    }


    return {

        status: status,

        risk_score: score,

        reasons: reasons,

        url: data

    };

}


/* =========================================================
   DISPLAY RESULT
========================================================= */

function displayResult(data, result) {

    let score =
        Number(
            result.risk_score ??
            result.riskScore ??
            result.score ??
            0
        );

    let status =
        String(
            result.status ??
            result.result ??
            result.prediction ??
            ""
        ).toUpperCase();


    if (!status) {

        if (score >= 70) {

            status = "HIGH RISK";

        }
        else if (score >= 35) {

            status = "SUSPICIOUS";

        }
        else {

            status = "SAFE";

        }

    }


    let type = "safe";

    if (
        status.includes("HIGH") ||
        status.includes("FRAUD") ||
        status.includes("MALICIOUS")
    ) {

        type = "danger";

    }
    else if (
        status.includes("SUSPICIOUS")
    ) {

        type = "suspicious";

    }


    const box =
        document.getElementById("resultBox");

    box.className =
        "result-box " + type;


    const icon =
        box.querySelector(".result-icon i");


    if (type === "safe") {

        icon.className =
            "fa-solid fa-shield-halved";

    }
    else if (type === "suspicious") {

        icon.className =
            "fa-solid fa-triangle-exclamation";

    }
    else {

        icon.className =
            "fa-solid fa-skull-crossbones";

    }


    document.getElementById("resultTitle")
        .textContent =
        status;


   let googleStatus = result.google_result || "Unknown";

document.getElementById("resultSubtitle").innerHTML =
`
AI : ${status}<br>
Google Safe Browsing : ${googleStatus}
`;

    document.getElementById("riskScore")
        .textContent =
        score + "/100";


    document.getElementById("riskFill")
        .style.width =
        score + "%";


    if (type === "safe") {

        document.getElementById("riskFill")
            .style.background =
            "var(--green)";

    }
    else if (type === "suspicious") {

        document.getElementById("riskFill")
            .style.background =
            "var(--orange)";

    }
    else {

        document.getElementById("riskFill")
            .style.background =
            "var(--red)";

    }


    document.getElementById("scanTime")
        .textContent =
        "Scanned just now";


    updateChecks(
        data,
        type,
        result
    );


    addHistory(
        data,
        status,
        score
    );

}


/* =========================================================
   SECURITY CHECKS
========================================================= */

function updateChecks(data, type, result) {

    const checks =
        document.getElementById("checks");

    const reasons =
        result.reasons || [];


    let urlStatus =
        data.startsWith("https://")
            ? "HTTPS detected"
            : "HTTPS not detected";


    let analysisStatus =
        type === "safe"
            ? "No obvious threats"
            : type === "suspicious"
                ? "Suspicious indicators found"
                : "Fraud indicators detected";


    checks.innerHTML = `

        <div class="check">

            <i class="fa-solid fa-brain"></i>

            <div>

                <strong>AI Analysis</strong>

                <span>
                    ${analysisStatus}
                </span>

            </div>

        </div>


        <div class="check">

            <i class="fa-solid fa-link"></i>

            <div>

                <strong>URL Security</strong>

                <span>
                    ${urlStatus}
                </span>

            </div>

        </div>


        <div class="check">

            <i class="fa-solid fa-shield-halved"></i>

            <div>

                <strong>Risk Indicators</strong>

                <span>
                    ${reasons.length} indicator(s)
                </span>

            </div>

        </div>

    `;

}


/* =========================================================
   HISTORY
========================================================= */

function addHistory(data, status, score) {

    const now =
        new Date().toLocaleTimeString(
            [],
            {
                hour: "2-digit",
                minute: "2-digit"
            }
        );


    const item = {

        data: data,

        status: status,

        score: score,

        time: now

    };


    historyData.unshift(item);


    if (historyData.length > 50) {

        historyData.pop();

    }


    updateHistoryTable();

}


function updateHistoryTable() {

    const table =
        document.getElementById("historyTable");

    if (!table) return;


    table.innerHTML = "";


    historyData.slice(0, 5)
        .forEach(item => {

            let badge = "safe";
            let dot = "green-dot";

            if (
                item.status.includes("HIGH") ||
                item.status.includes("FRAUD")
            ) {

                badge = "danger";
                dot = "red-dot";

            }
            else if (
                item.status.includes("SUSPICIOUS")
            ) {

                badge = "warning";
                dot = "orange-dot";

            }


            table.innerHTML += `

                <tr>

                    <td>
                        <span class="dot ${dot}"></span>
                    </td>

                    <td>
                        ${escapeHTML(
                            shorten(item.data, 45)
                        )}
                    </td>

                    <td>
                        <span class="badge ${badge}">
                            ${escapeHTML(item.status)}
                        </span>
                    </td>

                    <td>
                        ${item.score}/100
                    </td>

                    <td>
                        ${item.time}
                    </td>

                </tr>

            `;

        });


    updateFullHistory();

}


function updateFullHistory() {

    const table =
        document.getElementById("fullHistory");

    if (!table) return;


    table.innerHTML = "";


    historyData.forEach(item => {

        let badge = "safe";

        if (
            item.status.includes("HIGH") ||
            item.status.includes("FRAUD")
        ) {

            badge = "danger";

        }
        else if (
            item.status.includes("SUSPICIOUS")
        ) {

            badge = "warning";

        }


        table.innerHTML += `

            <tr>

                <td>
                    ${escapeHTML(item.data)}
                </td>

                <td>
                    <span class="badge ${badge}">
                        ${escapeHTML(item.status)}
                    </span>
                </td>

                <td>
                    ${item.score}/100
                </td>

                <td>
                    ${item.time}
                </td>

            </tr>

        `;

    });

}


/* =========================================================
   DETAILED ANALYSIS
========================================================= */

function detailedAnalysis() {

    const input =
        document.getElementById("analysisURL");

    const url =
        input.value.trim();


    if (!url) {

        showToast("Enter a URL first");

        return;

    }


    const result =
        localDemoAnalysis(url);


    const container =
        document.getElementById("analysisResult");


    container.innerHTML = `

        <h2 style="margin-bottom:20px;">
            Security Analysis
        </h2>


        <div class="checks">

            <div class="check">

                <i class="fa-solid fa-link"></i>

                <div>

                    <strong>Protocol</strong>

                    <span>
                        ${
                            url.startsWith("https://")
                            ? "HTTPS"
                            : "HTTP / Unknown"
                        }
                    </span>

                </div>

            </div>


            <div class="check">

                <i class="fa-solid fa-gauge-high"></i>

                <div>

                    <strong>Risk Score</strong>

                    <span>
                        ${result.risk_score}/100
                    </span>

                </div>

            </div>


            <div class="check">

                <i class="fa-solid fa-brain"></i>

                <div>

                    <strong>Prediction</strong>

                    <span>
                        ${result.status}
                    </span>

                </div>

            </div>

        </div>


        <div style="margin-top:25px;">

            <strong>
                Detected Indicators
            </strong>

            <ul style="
                margin-top:12px;
                padding-left:20px;
                color:#9aaabc;
                line-height:2;
            ">

                ${
                    result.reasons
                    .map(reason =>
                        `<li>${escapeHTML(reason)}</li>`
                    )
                    .join("")
                }

            </ul>

        </div>

    `;

}


/* =========================================================
   UTILITIES
========================================================= */

function shorten(text, length) {

    if (text.length <= length) {

        return text;

    }

    return text.substring(0, length) + "...";

}


function escapeHTML(text) {

    const div =
        document.createElement("div");

    div.textContent = text;

    return div.innerHTML;

}


/* =========================================================
   LOADING
========================================================= */

function showLoading() {

    document.getElementById("loading")
        .classList.remove("hidden");

}


function hideLoading() {

    document.getElementById("loading")
        .classList.add("hidden");

}


/* =========================================================
   TOAST
========================================================= */

function showToast(message) {

    const toast =
        document.getElementById("toast");

    document.getElementById("toastMessage")
        .textContent =
        message;


    toast.classList.add("show");


    setTimeout(() => {

        toast.classList.remove("show");

    }, 3000);

}


/* =========================================================
   INITIALIZATION
========================================================= */

document.addEventListener(
    "DOMContentLoaded",
    () => {

        console.log(
            "AI QR Fraud Detection Frontend Loaded"
        );

        updateFullHistory();

    }
);
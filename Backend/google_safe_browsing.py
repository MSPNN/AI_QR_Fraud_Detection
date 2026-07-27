import requests

API_KEY = "AIzaSyCLISzk0vkegdTlzVAKJEoqFBeobBSUa4E"

URL = f"https://safebrowsing.googleapis.com/v4/threatMatches:find?key={API_KEY}"


def check_url(url):

    body = {
        "client": {
            "clientId": "AI-QR-Fraud-Detection",
            "clientVersion": "1.0"
        },
        "threatInfo": {
            "threatTypes": [
                "MALWARE",
                "SOCIAL_ENGINEERING",
                "UNWANTED_SOFTWARE",
                "POTENTIALLY_HARMFUL_APPLICATION"
            ],
            "platformTypes": [
                "ANY_PLATFORM"
            ],
            "threatEntryTypes": [
                "URL"
            ],
            "threatEntries": [
                {
                    "url": url
                }
            ]
        }
    }

    response = requests.post(URL, json=body)
    print(response.status_code)
    print(response.text)

    if response.status_code != 200:
        return "Google API Error"

    data = response.json()

    if "matches" in data:
        return "🔴 Unsafe (Google Safe Browsing)"
    else:
        return "✅ Safe (Google Safe Browsing)"
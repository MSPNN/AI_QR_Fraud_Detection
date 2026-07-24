import cv2

def scan_qr(image_path):
    image = cv2.imread(image_path)

    detector = cv2.QRCodeDetector()

    data, points, _ = detector.detectAndDecode(image)

    if not data:
        return None

    return data
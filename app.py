import os
import time
import base64
import sqlite3
from datetime import datetime
import cv2
import numpy as np
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS

# Inisialisasi aplikasi Flask
app = Flask(__name__)
CORS(app)

# Path absolut database SQLite agar aman saat dijalankan melalui WSGI di PythonAnywhere
DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'wood_age.db')

# Fungsi inisialisasi tabel database SQLite jika belum ada
def init_db():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS hasil_identifikasi (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nama_file TEXT NOT NULL,
            jenis_kayu TEXT NOT NULL,
            umur_estimasi INTEGER NOT NULL,
            waktu_identifikasi TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    conn.commit()
    cursor.close()
    conn.close()

init_db()

# Fungsi menyimpan riwayat identifikasi ke database SQLite
def save_to_db(nama_file, jenis_kayu, umur_estimasi, waktu_identifikasi):
    try:
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        query = """
            INSERT INTO hasil_identifikasi (nama_file, jenis_kayu, umur_estimasi, waktu_identifikasi)
            VALUES (?, ?, ?, ?)
        """
        cursor.execute(query, (nama_file, jenis_kayu, umur_estimasi, waktu_identifikasi))
        conn.commit()
        last_id = cursor.lastrowid
        cursor.close()
        conn.close()
        print(f"[Database SQLite] Berhasil menyimpan data ke database (ID #{last_id}): {nama_file} | {jenis_kayu} | {umur_estimasi} tahun")
        return last_id
    except Exception as e:
        print(f"[Peringatan Database SQLite]: Gagal menyimpan ke database: {e}")
        return None

# Fungsi konversi citra OpenCV ke format Base64 JPEG
def cv2_to_base64(image_np):
    success, buffer = cv2.imencode('.jpg', image_np, [cv2.IMWRITE_JPEG_QUALITY, 85])
    if success:
        return 'data:image/jpeg;base64,' + base64.b64encode(buffer).decode('utf-8')
    return ''

# Fungsi pemrosesan 8 tahapan pengolahan citra digital
def process_wood_image(image_input, jenis_kayu):
    if isinstance(image_input, str):
        img = cv2.imread(image_input)
    elif isinstance(image_input, np.ndarray):
        img = image_input.copy()
    else:
        raise ValueError("Format input citra tidak valid.")

    if img is None:
        raise ValueError("File citra tidak dapat dibaca oleh sistem.")

    # Normalisasi resolusi citra
    h, w = img.shape[:2]
    max_dim = 600
    if max(h, w) > max_dim:
        scale = max_dim / max(h, w)
        img = cv2.resize(img, (int(w * scale), int(h * scale)))
    h, w = img.shape[:2]

    # Tahap 1: Konversi ke Grayscale
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

    # Tahap 2: Reduksi Derau dengan Gaussian Blur
    blurred = cv2.GaussianBlur(gray, (5, 5), 0)

    # Tahap 3: Binerisasi Citra dengan Otsu Thresholding & Morphological Opening
    _, thresh_otsu = cv2.threshold(blurred, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)

    # Deteksi Otomatis Polaritas Background (Mendukung Background Putih MAUPUN Gelap/Hitam/Batu)
    # Memeriksa rata-rata nilai piksel di 4 tepi terluar citra
    border_thickness = 5
    border_pixels = np.concatenate([
        thresh_otsu[:border_thickness, :].flatten(),
        thresh_otsu[-border_thickness:, :].flatten(),
        thresh_otsu[:, :border_thickness].flatten(),
        thresh_otsu[:, -border_thickness:].flatten()
    ])
    # Jika sebagian besar tepi citra bernilai putih (255), berarti background gelap terbalik menjadi objek
    if np.mean(border_pixels) > 127:
        thresh_otsu = cv2.bitwise_not(thresh_otsu)

    # Pembersihan derau terisolasi kecil dengan morphological opening (3x3) tanpa mengubah ukuran objek
    kernel_clean = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    thresh_otsu = cv2.morphologyEx(thresh_otsu, cv2.MORPH_OPEN, kernel_clean)

    # Tahap 4: Deteksi Kontur Batang Kayu
    contours, _ = cv2.findContours(thresh_otsu.copy(), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    img_contour = img.copy()
    if contours:
        raw_contour = max(contours, key=cv2.contourArea)
        # Menjembatani celah kontur alami pada kayu: Jika penampang memiliki karakteristik bentuk bulat/oval (solidity > 0.82),
        # terapkan convex hull untuk merapatkan lekukan batas kayu muda tanpa merembes ke latar belakang
        area_raw = cv2.contourArea(raw_contour)
        hull = cv2.convexHull(raw_contour)
        hull_area = cv2.contourArea(hull)
        solidity = float(area_raw) / hull_area if hull_area > 0 else 0
        main_contour = hull if solidity > 0.82 else raw_contour
        cv2.drawContours(img_contour, [main_contour], -1, (0, 215, 255), 2)
    else:
        main_contour = None

    # Tahap 5: Segmentasi Objek dengan Image Masking
    mask = np.zeros_like(gray)
    if main_contour is not None:
        cv2.drawContours(mask, [main_contour], -1, 255, -1)
    else:
        # Jika sama sekali tidak ada objek yang ditemukan
        raise ValueError("Citra tidak valid: Tidak ada objek yang terdeteksi pada citra.")
    
    # Menerapkan masking ke gambar
    img_masked = cv2.bitwise_and(blurred, blurred, mask=mask)

    # ========================================================
    # PENGECEKAN VALIDASI (Sesuai Flowchart Setelah Image Masking)
    # ========================================================
    area = cv2.contourArea(main_contour)
    image_area = w * h
    
    # Syarat 1: Validasi Ukuran Objek (Minimal 15%, Maksimal 92% dari luas foto)
    if area < (0.15 * image_area):
        raise ValueError("Citra tidak valid: Objek terlalu kecil. Pastikan foto fokus pada penampang kayu.")
    if area > (0.92 * image_area):
        raise ValueError("Citra tidak valid: Objek memenuhi seluruh layar/bingkai (seperti tangkapan layar/layar penuh), bukan objek kayu.")
        
    # Syarat 2: Validasi Rasio Aspek (Aspect Ratio)
    bx, by, bw, bh = cv2.boundingRect(main_contour)
    aspect_ratio = float(bw) / bh if bh > 0 else 0
    if aspect_ratio < 0.55 or aspect_ratio > 1.85:
        raise ValueError("Citra tidak valid: Bentuk objek terlalu memanjang atau pipih. Penampang kayu memiliki karakteristik bundar/oval.")

    # Syarat 3: Validasi Bentuk Kotak / Persegi Panjang (Rectangularity via minAreaRect)
    # Mencegah objek kotak seperti jendela aplikasi, kartu, buku, atau dialog tangkapan layar
    min_rect = cv2.minAreaRect(main_contour)
    min_rect_area = min_rect[1][0] * min_rect[1][1]
    if min_rect_area > 0:
        rect_fill = area / min_rect_area
        if rect_fill > 0.92:
            raise ValueError("Citra tidak valid: Objek terdeteksi berbentuk persegi/kotak (seperti dokumen, kartu, atau jendela aplikasi), bukan penampang melintang kayu.")

    # Syarat 4: Validasi Kebundaran Organik (Circularity Convex Hull)
    hull = cv2.convexHull(main_contour)
    hull_area = cv2.contourArea(hull)
    hull_perimeter = cv2.arcLength(hull, True)
    if hull_perimeter > 0:
        circularity = (4 * np.pi * hull_area) / (hull_perimeter ** 2)
        if circularity < 0.50:
            raise ValueError("Citra tidak valid: Bentuk masking tidak menyerupai karakteristik bundar penampang kayu.")

    # Syarat 5: Validasi Kepadatan Penampang Kayu (Solidity: Rasio Luas Kontur terhadap Convex Hull)
    # Penampang melintang kayu asli berbentuk lempengan padat (solidity >= 0.82).
    # Pohon utuh memiliki kanopi di atas dan batang sempit di bawah dengan rongga dahan besar,
    # sehingga nilai solidity pohon utuh rendah (< 0.75).
    solidity = area / hull_area if hull_area > 0 else 0
    if solidity < 0.82:
        raise ValueError("Citra tidak valid: Objek terdeteksi berongga atau bercabang (seperti pohon/tanaman utuh), bukan penampang melintang kayu padat.")

    # Syarat 6: Validasi Tekstur Serat Kayu (Variasi intensitas piksel di dalam masking)
    # Kayu asli memiliki variasi tekstur serat (earlywood & latewood), bukan permukaan polos atau warna solid
    masked_pixels = gray[mask == 255]
    if len(masked_pixels) > 0 and np.std(masked_pixels) < 12.0:
        raise ValueError("Citra tidak valid: Objek terlalu polos atau tidak memiliki tekstur serat penampang kayu.")

    # Syarat 7: Validasi Kerapatan Tepi Serat Kayu (Sobel Edge Density)
    sobel_chk_x = cv2.Sobel(blurred, cv2.CV_64F, 1, 0, ksize=3)
    sobel_chk_y = cv2.Sobel(blurred, cv2.CV_64F, 0, 1, ksize=3)
    sobel_chk_mag = cv2.magnitude(sobel_chk_x, sobel_chk_y)
    mean_edge = np.mean(sobel_chk_mag[mask == 255]) if np.sum(mask == 255) > 0 else 0
    if mean_edge < 16.0:
        raise ValueError("Citra tidak valid: Tidak terdeteksi pola lingkaran tahun atau tekstur serat kayu pada objek.")

    # Syarat 8: Validasi Spektrum Warna (HSV Color Space)
    # Memastikan objek memiliki warna kayu alami dan menolak dedaunan/tanaman hijau atau objek asing
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    h_chan = hsv[:, :, 0][mask == 255]
    s_chan = hsv[:, :, 1][mask == 255]
    v_chan = hsv[:, :, 2][mask == 255]
    if len(h_chan) > 0:
        # A. Penolakan Dedaunan Hijau (Green Foliage Rejection)
        # Pada penampang melintang kayu asli, tidak terdapat dedaunan hijau (Hue: 35 s.d. 85)
        green_leaf_mask = (h_chan >= 35) & (h_chan <= 85) & (s_chan >= 30) & (v_chan >= 30)
        green_ratio = np.sum(green_leaf_mask) / len(h_chan)
        if green_ratio > 0.10:
            raise ValueError("Citra tidak valid: Terdeteksi dedaunan/tanaman hijau. Mohon hanya unggah citra penampang kayu.")

        # B. Spektrum Warna Alami Kayu (Hue: 0-32 untuk cokelat/krem/oranye, atau 160-179 untuk kemerahan)
        wood_color_mask = (((h_chan <= 32) | (h_chan >= 160)) & (s_chan >= 15) & (v_chan >= 20))
        wood_color_ratio = np.sum(wood_color_mask) / len(h_chan)
        if wood_color_ratio < 0.35:
            raise ValueError("Citra tidak valid: Karakteristik spektrum warna objek tidak mencerminkan rona warna kayu alami.")
    # ========================================================

    # Tahap 6: Penentuan Titik Pusat (Centroid) Empulur Kayu
    M = cv2.moments(mask)
    if M["m00"] != 0:
        cX = int(M["m10"] / M["m00"])
        cY = int(M["m01"] / M["m00"])
    else:
        cX, cY = w // 2, h // 2

    # Validasi posisi titik pusat empulur harus berada di dalam batas masking
    if mask[cY, cX] != 255:
        raise ValueError("Citra tidak valid: Titik pusat empulur berada di luar penampang kayu.")

    img_centroid = cv2.cvtColor(img_masked.copy(), cv2.COLOR_GRAY2BGR)
    cv2.circle(img_centroid, (cX, cY), 5, (0, 0, 255), -1)
    cv2.line(img_centroid, (cX - 20, cY), (cX + 20, cY), (0, 255, 255), 1)
    cv2.line(img_centroid, (cX, cY - 20), (cX, cY + 20), (0, 255, 255), 1)

    # Tahap 7: Deteksi Tepi Lingkar Tahun dengan Sobel & Peningkatan Kontras Adaptif (CLAHE)
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    gray_clahe = clahe.apply(gray)
    blurred_clahe = cv2.GaussianBlur(gray_clahe, (3, 3), 0)

    # Deteksi gradien tepi Sobel pada citra yang ditingkatkan kontrasnya
    sobelx = cv2.Sobel(blurred_clahe, cv2.CV_64F, 1, 0, ksize=3)
    sobely = cv2.Sobel(blurred_clahe, cv2.CV_64F, 0, 1, ksize=3)
    sobel_mag = cv2.magnitude(sobelx, sobely)
    sobel_8u = np.uint8(np.clip(sobel_mag, 0, 255))

    # Erode masking halus agar garis potongan terluar kayu (kulit luar) tidak merusak ambang Otsu
    mask_inner = cv2.erode(mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    wood_sobel_pixels = sobel_8u[mask_inner == 255]

    # Menghitung ambang binerisasi Otsu khusus dari piksel di dalam penampang kayu
    if len(wood_sobel_pixels) > 0:
        otsu_th, _ = cv2.threshold(wood_sobel_pixels, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    else:
        otsu_th = 50

    _, sobel_bin = cv2.threshold(sobel_8u, otsu_th, 255, cv2.THRESH_BINARY)
    sobel_bin = cv2.bitwise_and(sobel_bin, sobel_bin, mask=mask_inner)

    # Tahap 8: Pemindaian Multi-Sudut (12-Angle Radial Multi-Scanning) & Agregasi Nilai Median
    # Memindai 12 sudut radial (tiap 30 derajat) memancar dari empulur pusat (cX, cY) ke batas kulit kayu terluar
    NUM_ANGLES = 12
    angles_deg = [i * (360 // NUM_ANGLES) for i in range(NUM_ANGLES)]  # [0, 30, 60, ..., 330]

    img_scan = cv2.cvtColor(sobel_bin.copy(), cv2.COLOR_GRAY2BGR)

    angles_rings_count = []
    min_distance = 5
    max_possible_r = int(np.hypot(w, h))

    for deg in angles_deg:
        rad = np.deg2rad(deg)
        u_x = np.cos(rad)
        u_y = np.sin(rad)

        # Cari panjang radius maksimum (end_r) di mana garis masih berada di dalam area kayu (mask == 255)
        end_r = 0
        for r in range(1, max_possible_r):
            px = int(round(cX + r * u_x))
            py = int(round(cY + r * u_y))
            if 0 <= px < w and 0 <= py < h and mask[py, px] == 255:
                end_r = r
            else:
                # Berhenti jika telah mencapai batas luar kulit kayu
                if r > 10 and (px < 0 or px >= w or py < 0 or py >= h or mask[py, px] == 0):
                    break

        # Abaikan sudut jika panjang radius terlalu pendek
        if end_r < 15:
            continue

        end_x = int(round(cX + end_r * u_x))
        end_y = int(round(cY + end_r * u_y))

        # Gambar garis sinar radial 12 sudut pada citra visualisasi (warna kuning emas)
        cv2.line(img_scan, (cX, cY), (end_x, end_y), (0, 215, 255), 1)

        # Pengambilan sampel intensitas biner di sepanjang sinar radial dengan toleransi koridor tangensial (+- 1 piksel)
        ray_samples = []
        for r in range(0, end_r + 1):
            val = 0
            for offset in [-1, 0, 1]:
                sx = int(round(cX + r * u_x + offset * (-u_y)))
                sy = int(round(cY + r * u_y + offset * (u_x)))
                if 0 <= sx < w and 0 <= sy < h:
                    if sobel_bin[sy, sx] == 255:
                        val = 255
                        break
            ray_samples.append(val)

        # Penghitungan jumlah transisi lingkar tahun pada sudut ini
        rings_in_ray = 0
        last_peak_r = -min_distance

        for k in range(1, len(ray_samples)):
            if ray_samples[k] == 255 and ray_samples[k - 1] == 0:
                if (k - last_peak_r) >= min_distance:
                    rings_in_ray += 1
                    last_peak_r = k
                    peak_x = int(round(cX + k * u_x))
                    peak_y = int(round(cY + k * u_y))
                    cv2.circle(img_scan, (peak_x, peak_y), 2, (0, 255, 0), -1)

        if rings_in_ray > 0:
            angles_rings_count.append(rings_in_ray)

    # Validasi Deteksi Lingkar: Minimal terdapat sudut yang berhasil mendeteksi lingkar tahun
    if len(angles_rings_count) == 0:
        raise ValueError("Citra tidak valid: Garis pemindaian tidak mendeteksi adanya pola transisi lingkar tahun. Pastikan foto fokus pada penampang kayu yang memiliki lingkar tahun.")

    # Agregasi hasil dari 12 sudut menggunakan nilai MEDIAN (kebal terhadap retakan dan outlier)
    estimasi_umur = int(round(float(np.median(angles_rings_count))))
    detected_rings = estimasi_umur

    # Tandai titik pusat empulur (titik merah dan garis silang penanda)
    cv2.circle(img_scan, (cX, cY), 4, (0, 0, 255), -1)
    cv2.line(img_scan, (cX - 6, cY), (cX + 6, cY), (0, 215, 255), 1)
    cv2.line(img_scan, (cX, cY - 6), (cX, cY + 6), (0, 215, 255), 1)

    print(f"[Multi-Scanning 12 Sudut] Nilai deteksi per sudut: {angles_rings_count} | Median Umur: {estimasi_umur} tahun")

    # Format visualisasi hasil ke Base64
    steps = {
        'step1': cv2_to_base64(gray),
        'step2': cv2_to_base64(blurred),
        'step3': cv2_to_base64(thresh_otsu),
        'step4': cv2_to_base64(img_contour),
        'step5': cv2_to_base64(img_masked),
        'step6': cv2_to_base64(img_centroid),
        'step7': cv2_to_base64(sobel_bin),
        'step8': cv2_to_base64(img_scan)
    }

    return estimasi_umur, detected_rings, steps

# Endpoint API untuk identifikasi citra kayu
@app.route('/api/identifikasi', methods=['POST'])
def identifikasi():
    start_time = time.time()

    if 'citra' not in request.files:
        return jsonify({'error': 'Citra penampang belum diunggah'}), 400

    file = request.files['citra']
    jenis_kayu = request.form.get('jenis_kayu', 'Jati')

    if file.filename == '':
        return jsonify({'error': 'Berkas tidak valid'}), 400

    try:
        # Pembacaan berkas citra secara in-memory
        file_bytes = np.frombuffer(file.read(), np.uint8)
        img = cv2.imdecode(file_bytes, cv2.IMREAD_COLOR)
        if img is None:
            return jsonify({'error': 'Format citra tidak didukung atau berkas rusak'}), 400

        # Eksekusi pemrosesan citra
        estimasi_umur, detected_rings, steps = process_wood_image(img, jenis_kayu)
    except ValueError as ve:
        print(f"[Validasi Citra Ditolak]: {ve}")
        return jsonify({'error': 'Sistem tidak mendeteksi penampang kayu. Mohon hanya unggah citra penampang kayu, bukan objek atau benda yang lain.'}), 400
    except Exception as e:
        return jsonify({'error': f'Gagal memproses citra: {str(e)}'}), 500

    processing_time = f"{(time.time() - start_time):.2f} Detik"
    timestamp = datetime.now().strftime('%Y-%m-%d %H:%M:%S')

    # Penyimpanan hasil ke database
    db_id = save_to_db(file.filename, jenis_kayu, estimasi_umur, timestamp)

    return jsonify({
        'status': 'success',
        'id': db_id,
        'jenis_kayu': jenis_kayu,
        'estimasi_umur': estimasi_umur,
        'lingkar_terdeteksi': f"{detected_rings} Lingkaran",
        'waktu_proses': processing_time,
        'waktu': timestamp,
        'steps': steps
    })

# Endpoint API untuk mengambil riwayat identifikasi
@app.route('/api/riwayat', methods=['GET'])
def get_riwayat():
    try:
        conn = sqlite3.connect(DB_PATH)
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM hasil_identifikasi ORDER BY id DESC LIMIT 50")
        rows = [dict(r) for r in cursor.fetchall()]
        cursor.close()
        conn.close()
        for r in rows:
            if 'waktu_identifikasi' in r and r['waktu_identifikasi']:
                r['waktu_identifikasi'] = str(r['waktu_identifikasi'])
        return jsonify(rows)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# Endpoint untuk melayani antarmuka web (index.html dan asset)
@app.route('/')
def serve_index():
    return send_from_directory('.', 'index.html')

@app.route('/<path:filename>')
def serve_static(filename):
    if filename.startswith('api/'):
        return jsonify({'error': 'Not found'}), 404
    return send_from_directory('.', filename)

# Menjalankan server aplikasi
if __name__ == '__main__':
    print("Backend Flask WOODAGE Aktif di http://127.0.0.1:5000")
    app.run(debug=False, use_reloader=False, port=5000)
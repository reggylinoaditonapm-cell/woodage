/* ============================================================ */
/* 1. NAVIGASI HALUS & MENU RESPONSIF (DRAWER MOBILE)           */
/* ============================================================ */

// Tombol navigasi gulir halus menuju konsol identifikasi
const btnScroll = document.getElementById('btnScrollToUpload');
if (btnScroll) {
    // Pendaftaran event klik untuk menggulir layar ke area konsol
    btnScroll.addEventListener('click', function () {
        const konsolSection = document.getElementById('Identifikasi');
        if (konsolSection) {
            konsolSection.scrollIntoView({ behavior: 'smooth' });
        }
    });
}

// Inisialisasi elemen toggle menu dan tautan navigasi responsif
const menuToggle = document.getElementById('menuToggle');
const navLinks = document.getElementById('navLinks');

if (menuToggle && navLinks) {
    // Penanganan interaksi klik tombol toggle menu (buka / tutup drawer)
    menuToggle.addEventListener('click', function (e) {
        e.stopPropagation();
        navLinks.classList.toggle('active');

        const icon = menuToggle.querySelector('span');
        if (icon) {
            if (navLinks.classList.contains('active')) {
                icon.textContent = 'close';
                // Sinkronisasi teks tautan navigasi typewriter pada tampilan bergerak
                navLinks.querySelectorAll('.nav-link').forEach(link => {
                    const content = link.querySelector('.typewriter-content');
                    const text = link.getAttribute('data-text');
                    if (content && text && (!content.innerHTML || content.innerHTML.trim() === '')) {
                        content.textContent = text;
                    }
                });
            } else {
                icon.textContent = 'menu';
            }
        }
    });

    // Penutupan menu drawer secara otomatis saat salah satu tautan diklik
    const links = navLinks.querySelectorAll('a');
    links.forEach(function (link) {
        link.addEventListener('click', function () {
            navLinks.classList.remove('active');
            const icon = menuToggle.querySelector('span');
            if (icon) {
                icon.textContent = 'menu';
            }
        });
    });

    // Penutupan menu drawer ketika pengguna mengeklik area di luar navigasi
    document.addEventListener('click', function (e) {
        if (!navLinks.contains(e.target) && !menuToggle.contains(e.target)) {
            if (navLinks.classList.contains('active')) {
                navLinks.classList.remove('active');
                const icon = menuToggle.querySelector('span');
                if (icon) {
                    icon.textContent = 'menu';
                }
            }
        }
    });
}

/* ============================================================ */
/* 2. MANAJEMEN PILIHAN SPESIES KAYU (WOOD PILLS)               */
/* ============================================================ */

// Inisialisasi elemen pill pilihan spesies kayu dan status identifikasi
const woodPills = document.querySelectorAll('.wood-pill');
const woodPillsContainer = document.getElementById('woodPills');
let selectedWoodType = 'Jati';
let isImageProcessed = false;

// Penguncian opsi pilihan spesies kayu setelah proses identifikasi berhasil
function lockWoodPills() {
    isImageProcessed = true;
    woodPills.forEach(pill => {
        pill.disabled = true;
    });
    if (woodPillsContainer) {
        woodPillsContainer.classList.add('disabled');
    }
}

// Pembukaan kembali kunci opsi pilihan spesies kayu saat penggantian berkas citra
function unlockWoodPills() {
    isImageProcessed = false;
    woodPills.forEach(pill => {
        pill.disabled = false;
    });
    if (woodPillsContainer) {
        woodPillsContainer.classList.remove('disabled');
    }
}

// Pendaftaran event klik pada setiap pill untuk memilih jenis spesies kayu
woodPills.forEach(function (pill) {
    pill.addEventListener('click', function () {
        if (isImageProcessed) return;

        woodPills.forEach(p => p.classList.remove('active'));
        this.classList.add('active');
        selectedWoodType = this.getAttribute('data-wood') || this.textContent.trim();
    });
});

/* ============================================================ */
/* 3. FORMATTER WAKTU & ANIMASI ANGKA HASIL ESTIMASI            */
/* ============================================================ */

// Pembentukan stempel waktu lokal sistem dengan format YYYY-MM-DD HH:mm:ss
function getFormattedTimestamp() {
    const now = new Date();
    const pad = (num) => String(num).padStart(2, '0');
    const year = now.getFullYear();
    const month = pad(now.getMonth() + 1);
    const day = pad(now.getDate());
    const hours = pad(now.getHours());
    const minutes = pad(now.getMinutes());
    const seconds = pad(now.getSeconds());
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

// Inisialisasi stempel waktu awal pada elemen tampilan hasil
const initialTimestamp = document.getElementById('resultTimestamp');
if (initialTimestamp) {
    initialTimestamp.textContent = getFormattedTimestamp();
}

// Animasi transisi angka bertambah (counter up) untuk nilai estimasi umur
function animateCounter(elementId, targetValue, duration = 800) {
    const el = document.getElementById(elementId);
    if (!el) return;

    const end = parseInt(targetValue, 10);
    if (isNaN(end)) {
        el.textContent = targetValue;
        return;
    }

    const startTime = performance.now();
    function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const current = Math.floor(progress * end);
        el.textContent = current;

        if (progress < 1) {
            requestAnimationFrame(update);
        } else {
            el.textContent = end;
        }
    }
    requestAnimationFrame(update);
}

// Pembaruan pratinjau citra hasil tahapan visualisasi pemrosesan citra
function setStepImage(stepIndex, dataUrl) {
    const imgElem = document.getElementById(`imgStep${stepIndex}`);
    if (imgElem) {
        imgElem.src = dataUrl;
        imgElem.style.display = 'block';
        imgElem.style.zIndex = '5';
        const box = imgElem.closest('.step-preview-box');
        if (box) {
            const code = box.querySelector('.step-code');
            if (code) code.style.display = 'none';
        }
    }
}

/* ============================================================ */
/* 4. MODAL DIALOG VALIDASI BERKAS & PERINGATAN SISTEM          */
/* ============================================================ */

// Inisialisasi elemen antarmuka dialog modal peringatan sistem
const modalOverlay = document.getElementById('modalFormatError');
const modalCloseBtn = document.getElementById('modalCloseBtn');
const modalActionBtn = document.getElementById('modalActionBtn');
const modalTitle = document.getElementById('modalTitle');
const modalMessage = document.getElementById('modalMessage');

// Menampilkan dialog modal pesan peringatan / kesalahan dengan parameter dinamis
function showModalError(message, title = 'Format File Tidak Sesuai', badgeText = 'Format yang didukung: JPG, JPEG, PNG (Maks 8 MB)', badgeIcon = 'info', actionBtnText = 'Mengerti & Pilih Ulang') {
    if (modalTitle) {
        if (title && title.trim() !== '') {
            modalTitle.textContent = title;
            modalTitle.style.display = '';
        } else {
            modalTitle.textContent = '';
            modalTitle.style.display = 'none';
        }
    }
    if (modalMessage) modalMessage.innerHTML = message;

    const modalInfoBadge = document.getElementById('modalInfoBadge');
    const modalInfoText = document.getElementById('modalInfoText');
    const modalInfoIcon = document.getElementById('modalInfoIcon');

    if (modalInfoBadge && modalInfoText) {
        if (badgeText) {
            modalInfoBadge.style.display = 'inline-flex';
            modalInfoText.textContent = badgeText;
            if (modalInfoIcon) modalInfoIcon.textContent = badgeIcon;
        } else {
            modalInfoBadge.style.display = 'none';
        }
    }

    if (modalActionBtn) {
        modalActionBtn.textContent = actionBtnText;
    }

    if (modalOverlay) {
        modalOverlay.classList.add('active');
        modalOverlay.setAttribute('aria-hidden', 'false');
    }
}

// Menutup dialog modal peringatan dan memperbarui status aksesibilitas
function closeModalError() {
    if (modalOverlay) {
        modalOverlay.classList.remove('active');
        modalOverlay.setAttribute('aria-hidden', 'true');
    }
}

// Pendaftaran event klik tombol tutup dan tombol aksi pada dialog modal
if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeModalError);
if (modalActionBtn) modalActionBtn.addEventListener('click', closeModalError);

// Pendaftaran event klik di luar kartu modal (backdrop) untuk menutup dialog
if (modalOverlay) {
    modalOverlay.addEventListener('click', function (e) {
        if (e.target === modalOverlay) {
            closeModalError();
        }
    });
}

// Penanganan tombol keyboard Escape untuk menutup dialog modal secara aksesibel
document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && modalOverlay && modalOverlay.classList.contains('active')) {
        closeModalError();
    }
});

/* ============================================================ */
/* 5. AREA UNGGAH CITRA (DROPZONE & DRAG-AND-DROP)              */
/* ============================================================ */

// Inisialisasi elemen area dropzone, input berkas, dan batasan validasi
const dropzone = document.getElementById('dropzone');
const inputImage = document.getElementById('inputImage');
const dropzoneTitle = document.getElementById('dropzoneTitle');
const dropzoneSubtitle = document.getElementById('dropzoneSubtitle');
const dropzoneIcon = dropzone ? dropzone.querySelector('.upload-icon-circle span') : null;

// Konfigurasi batasan format berkas dan kapasitas ukuran maksimal (8 MB)
const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png'];
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/jpg'];
const MAX_FILE_SIZE = 8 * 1024 * 1024;

let uploadedFile = null;

// Pendaftaran event klik pada area dropzone untuk memicu penjelajah berkas
if (dropzone && inputImage) {
    dropzone.addEventListener('click', function () {
        inputImage.click();
    });
}

// Validasi format ekstensi, MIME type, dan kapasitas ukuran berkas citra
function validateAndSetFile(file) {
    if (!file) return false;

    const fileName = file.name || '';
    const fileExtension = fileName.split('.').pop().toLowerCase();
    const fileType = (file.type || '').toLowerCase();

    const isExtensionValid = ALLOWED_EXTENSIONS.includes(fileExtension);
    const isMimeValid = ALLOWED_MIME_TYPES.includes(fileType) || fileType === '';

    // Validasi kesesuaian format berkas citra
    if (!isExtensionValid || !isMimeValid) {
        const extDisplay = fileExtension ? `.${fileExtension.toUpperCase()}` : 'tidak dikenal';
        showModalError(
            `File <strong>${fileName}</strong> memiliki format <strong>${extDisplay}</strong> yang tidak didukung.<br><br>` +
            `Sistem hanya menerima citra penampang kayu dengan format <strong>.JPG</strong>, <strong>.JPEG</strong>, atau <strong>.PNG</strong>.`,
            'Format File Tidak Didukung'
        );

        resetUploadState();
        return false;
    }

    // Validasi batas maksimal kapasitas ukuran berkas
    if (file.size > MAX_FILE_SIZE) {
        const fileSizeMB = (file.size / (1024 * 1024)).toFixed(2);
        showModalError(
            `Ukuran file <strong>${fileName}</strong> (${fileSizeMB} MB) melebihi batas maksimal <strong>8 MB</strong>.<br><br>` +
            `Harap pilih atau kompres file citra agar ukurannya di bawah 8 MB.`,
            'Ukuran File Terlalu Besar'
        );

        resetUploadState();
        return false;
    }

    uploadedFile = file;
    updateDropzoneSuccess(file);
    return true;
}

// Inisialisasi elemen pratinjau berkas citra dan wadah hasil estimasi
const dropzoneDefault = document.getElementById('dropzoneDefault');
const dropzonePreview = document.getElementById('dropzonePreview');
const previewImage = document.getElementById('previewImage');
const previewFileName = document.getElementById('previewFileName');
const previewFileSize = document.getElementById('previewFileSize');
const resultSection = document.getElementById('resultSection');

// Reset tampilan seksi hasil estimasi dan visualisasi 8 tahapan OpenCV
function hideResultSection() {
    if (resultSection) {
        resultSection.style.display = 'none';
        const resultTypewriters = resultSection.querySelectorAll('.typewriter-text');
        resultTypewriters.forEach(el => {
            if (typeof window.resetTypewriter === 'function') {
                window.resetTypewriter(el);
            }
        });
    }
    for (let i = 1; i <= 8; i++) {
        const imgElem = document.getElementById(`imgStep${i}`);
        if (imgElem) {
            imgElem.src = '';
            imgElem.style.display = 'none';
            const box = imgElem.closest('.step-preview-box');
            if (box) {
                const code = box.querySelector('.step-code');
                if (code) code.style.display = 'block';
            }
        }
    }
    const elTeoriLingkar = document.getElementById('teoriLingkar');
    const elTeoriSpesies = document.getElementById('teoriSpesies');
    const elTeoriUmur = document.getElementById('teoriUmur');
    if (elTeoriLingkar) elTeoriLingkar.textContent = '-';
    if (elTeoriSpesies) elTeoriSpesies.textContent = '-';
    if (elTeoriUmur) elTeoriUmur.textContent = '-';
}

// Pembaruan elemen antarmuka saat berkas citra berhasil divalidasi
function updateDropzoneSuccess(file) {
    if (dropzone) dropzone.classList.add('has-file');

    hideResultSection();
    unlockWoodPills();

    const reader = new FileReader();
    reader.onload = function (e) {
        if (previewImage) {
            previewImage.src = e.target.result;
        }
        if (previewFileName) {
            previewFileName.textContent = file.name;
        }
        if (previewFileSize) {
            const sizeFormatted = (file.size / (1024 * 1024)).toFixed(2) + ' MB';
            previewFileSize.textContent = `Ukuran: ${sizeFormatted}`;
        }

        if (dropzoneDefault) dropzoneDefault.style.display = 'none';
        if (dropzonePreview) dropzonePreview.style.display = 'flex';
    };
    reader.readAsDataURL(file);
}

// Pengembalian area dropzone dan status unggahan ke kondisi awal
function resetUploadState() {
    uploadedFile = null;
    if (inputImage) inputImage.value = '';
    if (dropzone) dropzone.classList.remove('has-file');
    if (dropzoneDefault) dropzoneDefault.style.display = 'block';
    if (dropzonePreview) dropzonePreview.style.display = 'none';
    if (previewImage) previewImage.src = '';
    if (dropzoneTitle) {
        dropzoneTitle.textContent = 'Pilih citra penampang';
        dropzoneTitle.style.color = '';
    }
    if (dropzoneSubtitle) {
        dropzoneSubtitle.textContent = 'PNG / JPG • maks 8 MB';
    }
    hideResultSection();
    unlockWoodPills();
}

// Pendaftaran event perubahan berkas pada input file dialog
if (inputImage) {
    inputImage.addEventListener('change', function (e) {
        const file = e.target.files && e.target.files[0];
        if (file) {
            validateAndSetFile(file);
        }
    });
}

// Penanganan interaksi seret dan lepas berkas citra (drag and drop)
if (dropzone) {
    // Memberikan indikator visual saat berkas diseret ke atas dropzone
    ['dragenter', 'dragover'].forEach(eventName => {
        dropzone.addEventListener(eventName, function (e) {
            e.preventDefault();
            e.stopPropagation();
            dropzone.classList.add('dragover');
        });
    });

    // Menghapus indikator visual saat kursor keluar atau berkas dilepas
    ['dragleave', 'drop'].forEach(eventName => {
        dropzone.addEventListener(eventName, function (e) {
            e.preventDefault();
            e.stopPropagation();
            dropzone.classList.remove('dragover');
        });
    });

    // Menangkap berkas citra saat dilepas (drop) ke area dropzone
    dropzone.addEventListener('drop', function (e) {
        const dt = e.dataTransfer;
        const files = dt.files;
        if (files && files.length > 0) {
            validateAndSetFile(files[0]);
        }
    });
}

/* ============================================================ */
/* 6. PEMROSESAN CITRA & KOMUNIKASI API BACKEND (FLASK)         */
/* ============================================================ */

// Inisialisasi tombol eksekusi identifikasi citra penampang kayu
const btnProcess = document.getElementById('btnProcessImage');
if (btnProcess) {
    // Pendaftaran event klik tombol identifikasi untuk mengirim citra ke API backend
    btnProcess.addEventListener('click', async function () {
        // Validasi ketersediaan berkas citra sebelum pengiriman
        if (!uploadedFile) {
            showModalError(
                'Anda belum memilih citra penampang kayu.<br><br>Harap unggah file citra dengan format <strong>.JPG</strong>, <strong>.JPEG</strong>, atau <strong>.PNG</strong> terlebih dahulu.',
                'Citra Belum Dipilih',
                'Format yang didukung: JPG, JPEG, PNG (Maks 8 MB)',
                'info',
                'Pilih Citra'
            );
            return;
        }

        // Mengubah status tampilan tombol menjadi indikator pemrosesan (loading)
        const originalBtnText = btnProcess.innerHTML;
        btnProcess.innerHTML = '<span class="material-icons-round" style="vertical-align: middle; animation: spin 1s linear infinite; font-size: 18px; margin-right: 6px;">sync</span> Memproses...';
        btnProcess.disabled = true;

        const startTime = performance.now();

        // Nilai bawaan (default fallback) hasil identifikasi
        let estimasiUmur = 12;
        let lingkarTerdeteksi = '12 Lingkaran';
        let waktuProses = '0.42 Detik';
        let waktuTimestamp = getFormattedTimestamp();
        let dbId = null;

        try {
            // Pengemasan data berkas citra dan pilihan spesies kayu ke objek FormData
            const formData = new FormData();
            formData.append('citra', uploadedFile);
            formData.append('jenis_kayu', selectedWoodType);

            // Permintaan HTTP POST menuju endpoint API Flask backend
            const response = await fetch('/api/identifikasi', {
                method: 'POST',
                body: formData
            });

            // Parsing respon JSON dari backend (baik sukses maupun peringatan)
            const data = await response.json();

            if (response.ok) {
                // Penanganan respon sukses: ekstraksi metrik estimasi dan tahapan citra
                if (data.id !== undefined && data.id !== null) dbId = data.id;
                if (data.estimasi_umur !== undefined) estimasiUmur = data.estimasi_umur;
                if (data.lingkar_terdeteksi) lingkarTerdeteksi = data.lingkar_terdeteksi;
                if (data.waktu_proses) waktuProses = data.waktu_proses;
                if (data.waktu) waktuTimestamp = data.waktu;

                // Penugasan citra hasil 8 tahapan visualisasi pemrosesan OpenCV
                if (data.steps) {
                    if (data.steps.step1) setStepImage(1, data.steps.step1);
                    if (data.steps.step2) setStepImage(2, data.steps.step2);
                    if (data.steps.step3) setStepImage(3, data.steps.step3);
                    if (data.steps.step4) setStepImage(4, data.steps.step4);
                    if (data.steps.step5) setStepImage(5, data.steps.step5);
                    if (data.steps.step6) setStepImage(6, data.steps.step6);
                    if (data.steps.step7) setStepImage(7, data.steps.step7);
                    if (data.steps.step8) setStepImage(8, data.steps.step8);
                }
            } else {
                // Penanganan respon galat dari backend (misal: citra bukan penampang kayu)
                showModalError(
                    'Sistem tidak mendeteksi penampang kayu.<br><br>Mohon hanya unggah citra penampang kayu, bukan objek atau benda yang lain.',
                    '',
                    'Tips: Pastikan citra jelas & fokus pada penampang kayu',
                    'lightbulb',
                    'Pilih Ulang Citra'
                );

                // Mengembalikan tombol proses ke kondisi semula dan menghentikan alur
                btnProcess.innerHTML = originalBtnText;
                btnProcess.disabled = false;
                return;
            }
        } catch (err) {
            // Penanganan galat jika server Flask tidak aktif atau koneksi terputus
            showModalError(
                'Sistem gagal merespons permintaan Anda. Server mungkin sedang dalam masa pemeliharaan (maintenance) atau terjadi kendala jaringan.',
                'Koneksi Server Terputus',
                'Hubungi admin kami',
                'support_agent',
                'Tutup & Coba Lagi'
            );
            btnProcess.innerHTML = originalBtnText;
            btnProcess.disabled = false;
            return;
        }

        // Menampilkan seksi hasil dan menggulir tampilan ke tengah layar
        if (resultSection) {
            resultSection.style.display = 'flex';
            setTimeout(() => {
                resultSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }, 100);
        }

        // Pembaruan nilai estimasi umur dan aktivasi animasi hitung naik (counter up)
        const elAge = document.getElementById('resultAgeValue');
        if (elAge) {
            elAge.textContent = '0';
        }
        // Durasi serempak: semua teks dan angka selesai serentak dalam 1100ms
        const SYNC_DURATION = 1100;
        animateCounter('resultAgeValue', estimasiUmur, SYNC_DURATION);

        // Menyiapkan teks kesimpulan dendrokronologi
        const ringNumber = (typeof lingkarTerdeteksi === 'string')
            ? (lingkarTerdeteksi.replace(/[^0-9]/g, '') || estimasiUmur)
            : estimasiUmur;

        const summaryHtml = `Berdasarkan metode dendrokronologi, formasi satu lingkaran tahun mencerminkan satu siklus pertumbuhan pohon. Terdeteksinya <strong id="teoriLingkar">${ringNumber}</strong> garis lingkar tahun pada penampang kayu <strong id="teoriSpesies">${selectedWoodType}</strong> ini menghasilkan estimasi umur pertumbuhan pohon mencapai <strong id="teoriUmur">${estimasiUmur}</strong> tahun.`;

        // Memicu animasi pengetikan serempak (teks pendek lambat, teks panjang cepat, selesai bersamaan pada 1100ms)
        if (typeof window.triggerTypewriter === 'function') {
            const elCardTitle = document.getElementById('resultCardTitle');
            const elPillText = document.getElementById('resultStatusPillText');
            const elMainBadge = document.getElementById('resultMainBadge');
            const elMainStatus = document.getElementById('resultMainStatus');
            const elSummaryTag = document.getElementById('summaryBannerTag');

            if (elCardTitle) window.triggerTypewriter(elCardTitle, 'Estimasi Hasil Identifikasi Umur Kayu', SYNC_DURATION);
            if (elPillText) window.triggerTypewriter(elPillText, 'ANALISIS SELESAI', SYNC_DURATION);
            if (elMainBadge) window.triggerTypewriter(elMainBadge, 'ESTIMASI HASIL UTAMA', SYNC_DURATION);
            if (elMainStatus) window.triggerTypewriter(elMainStatus, 'Umur Kayu Teridentifikasi', SYNC_DURATION);
            if (elSummaryTag) window.triggerTypewriter(elSummaryTag, 'KESIMPULAN ANALISIS DENDROKRONOLOGI', SYNC_DURATION);

            const elDbId = document.getElementById('resultDbId');
            const elWood = document.getElementById('resultWoodSpecies');
            const elRings = document.getElementById('resultRingCount');
            const elTime = document.getElementById('resultProcessingTime');
            const elTimestamp = document.getElementById('resultTimestamp');

            if (elDbId) window.triggerTypewriter(elDbId, dbId ? `#${dbId}` : '-', SYNC_DURATION);
            if (elWood) window.triggerTypewriter(elWood, selectedWoodType, SYNC_DURATION);
            if (elRings) window.triggerTypewriter(elRings, lingkarTerdeteksi, SYNC_DURATION);
            if (elTime) window.triggerTypewriter(elTime, waktuProses, SYNC_DURATION);
            if (elTimestamp) window.triggerTypewriter(elTimestamp, waktuTimestamp, SYNC_DURATION);

            const elSummaryText = document.getElementById('summaryBannerText');
            if (elSummaryText) window.triggerTypewriter(elSummaryText, summaryHtml, SYNC_DURATION);
        } else {
            const elDbId = document.getElementById('resultDbId');
            const elWood = document.getElementById('resultWoodSpecies');
            const elRings = document.getElementById('resultRingCount');
            const elTime = document.getElementById('resultProcessingTime');
            const elTimestamp = document.getElementById('resultTimestamp');

            if (elDbId) elDbId.textContent = dbId ? `#${dbId}` : '-';
            if (elWood) elWood.textContent = selectedWoodType;
            if (elRings) elRings.textContent = lingkarTerdeteksi;
            if (elTime) elTime.textContent = waktuProses;
            if (elTimestamp) elTimestamp.textContent = waktuTimestamp;

            const elSummaryText = document.getElementById('summaryBannerText');
            if (elSummaryText) elSummaryText.innerHTML = summaryHtml;
        }

        // Mengunci opsi spesies kayu dan mengembalikan tombol proses ke status siap
        lockWoodPills();

        btnProcess.innerHTML = originalBtnText;
        btnProcess.disabled = false;
    });
}

/* ============================================================ */
/* 7. PENGAMAT ELEMEN GULIR (SCROLL REVEAL OBSERVER)            */
/* ============================================================ */

// Inisialisasi pengamatan transisi kemunculan elemen antarmuka saat digulir
(function initScrollReveal() {
    // Konfigurasi IntersectionObserver untuk elemen dengan kelas .scroll-reveal
    function setupScrollObserver() {
        const revealElements = document.querySelectorAll('.scroll-reveal');
        if (!revealElements.length) return;

        if ('IntersectionObserver' in window) {
            const observerOptions = {
                root: null,
                threshold: 0.2
            };

            // Callback aktivasi kelas active saat elemen memasuki area pandang (viewport)
            const revealObserver = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('active');
                    } else {
                        entry.target.classList.remove('active');
                    }
                });
            }, observerOptions);

            revealElements.forEach(el => {
                revealObserver.observe(el);
            });
        } else {
            // Fallback aktivasi langsung jika browser tidak mendukung IntersectionObserver
            revealElements.forEach(el => el.classList.add('active'));
        }
    }

    // Pendaftaran inisialisasi pengamat gulir berdasarkan kesiapan dokumen DOM
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', setupScrollObserver);
    } else {
        setupScrollObserver();
    }
})();

/* ============================================================ */
/* 8. EFEK PENGETIKAN TEKS OTOMATIS (TYPEWRITER ENGINE)         */
/* ============================================================ */

// Inisialisasi mesin efek pengetikan teks dinamis dengan dukungan parsing HTML
(function initTypewriterEffect() {
    // Penyiapan elemen target pengetikan dan inisialisasi struktur kursor
    function setupTypewriter() {
        const typewriterElements = document.querySelectorAll('.typewriter-text');
        if (!typewriterElements.length) return;

        typewriterElements.forEach(el => {
            const rawText = el.getAttribute('data-text') || el.innerHTML.trim();
            el.setAttribute('data-text', rawText);

            // Jika elemen merupakan deskripsi kartu kayu di carousel, siapkan kartu aktif untuk diketik,
            // sedangkan kartu non-aktif tetap menampilkan teks lengkap di latar belakang
            if (el.classList.contains('wood-card-desc')) {
                const cardParent = el.closest('.wood-carousel-card');
                const isFirstActive = cardParent && (cardParent.getAttribute('data-index') === '0' || cardParent.classList.contains('is-active'));
                if (isFirstActive) {
                    el.innerHTML = '<span class="typewriter-content"></span><span class="typewriter-cursor">_</span>';
                } else {
                    el.innerHTML = `<span class="typewriter-content">${rawText}</span><span class="typewriter-cursor finished" style="display:none">_</span>`;
                }
            } else {
                el.innerHTML = '<span class="typewriter-content"></span><span class="typewriter-cursor">_</span>';
            }
            el._isTyping = false;
            el._typeTimeout = null;
        });

        // Pemecahan teks mentah menjadi token kata, tag HTML, dan entitas karakter
        function tokenizeText(rawText) {
            const tokens = [];
            let i = 0;
            while (i < rawText.length) {
                // Mempertahankan keutuhan seluruh tag HTML pembuka/penutup
                if (rawText[i] === '<') {
                    const closingIndex = rawText.indexOf('>', i);
                    if (closingIndex !== -1) {
                        tokens.push(rawText.substring(i, closingIndex + 1));
                        i = closingIndex + 1;
                        continue;
                    }
                }
                // Mempertahankan keutuhan entitas karakter HTML (misal &amp;, &nbsp;)
                if (rawText[i] === '&') {
                    const semicolonIndex = rawText.indexOf(';', i);
                    if (semicolonIndex !== -1 && semicolonIndex - i < 10) {
                        tokens.push(rawText.substring(i, semicolonIndex + 1));
                        i = semicolonIndex + 1;
                        continue;
                    }
                }
                // Tangkap 1 kata utuh beserta spasi setelahnya
                if (rawText[i] === ' ' || rawText[i] === '\n' || rawText[i] === '\t') {
                    tokens.push(rawText[i]);
                    i++;
                } else {
                    let word = '';
                    while (i < rawText.length && rawText[i] !== ' ' && rawText[i] !== '\n' && rawText[i] !== '\t' && rawText[i] !== '<' && rawText[i] !== '&') {
                        word += rawText[i];
                        i++;
                    }
                    while (i < rawText.length && (rawText[i] === ' ' || rawText[i] === '\t')) {
                        word += rawText[i];
                        i++;
                    }
                    if (word) tokens.push(word);
                }
            }
            return tokens;
        }

        // Memulai proses animasi pengetikan yang tersinkronisasi serentak
        // Teks pendek diketik perlahan, teks panjang diketik cepat,
        // sehingga SEMUA teks selesai mengetik bersamaan pada durasi target yang sama (targetDuration).
        function startTyping(el, customText, targetDuration = 1100, callback) {
            if (!el) return;
            if (el._typeRaf) {
                cancelAnimationFrame(el._typeRaf);
                el._typeRaf = null;
            }
            if (el._typeTimeout) {
                clearTimeout(el._typeTimeout);
                el._typeTimeout = null;
            }

            const rawText = (customText !== undefined && customText !== null)
                ? customText
                : (el.getAttribute('data-text') || el.textContent.trim() || '');

            if (customText !== undefined && customText !== null) {
                el.setAttribute('data-text', customText);
            }

            const tokens = tokenizeText(rawText);
            if (!tokens.length) {
                el.innerHTML = '';
                return;
            }

            let contentEl = el.querySelector('.typewriter-content');
            let cursorEl = el.querySelector('.typewriter-cursor');

            if (!contentEl || !cursorEl) {
                el.innerHTML = '<span class="typewriter-content"></span><span class="typewriter-cursor">_</span>';
                contentEl = el.querySelector('.typewriter-content');
                cursorEl = el.querySelector('.typewriter-cursor');
            }

            contentEl.innerHTML = '';
            cursorEl.style.display = 'none';

            el._isTyping = true;
            const totalDuration = (typeof targetDuration === 'number' && targetDuration > 0) ? targetDuration : 1600;
            // Hitung jumlah kata asli (bukan tag HTML atau spasi kosong)
            const wordTokensCount = tokens.filter(t => !t.startsWith('<') && t.trim() !== '').length;
            const delayStep = wordTokensCount > 1 ? Math.min(130, Math.floor((totalDuration * 0.75) / wordTokensCount)) : 0;

            let wordIdx = 0;
            const htmlParts = tokens.map(token => {
                // Tag HTML atau spasi/baris baru dibiarkan apa adanya
                if (token.startsWith('<') || token.trim() === '') {
                    return token;
                }
                const delay = wordIdx * delayStep;
                wordIdx++;
                // Pertahankan spasi di akhir kata di luar span agar spasi antar kata tetap alami
                const match = token.match(/^(\S+)(\s*)$/);
                if (match) {
                    const wordOnly = match[1];
                    const trailingSpace = match[2];
                    return `<span class="word-reveal" style="animation-delay: ${delay}ms">${wordOnly}</span>${trailingSpace}`;
                }
                return `<span class="word-reveal" style="animation-delay: ${delay}ms">${token}</span>`;
            });

            contentEl.innerHTML = htmlParts.join('');

            const finishTime = (wordIdx * delayStep) + 450;
            el._typeTimeout = setTimeout(() => {
                el._isTyping = false;
                el._typeTimeout = null;
                if (typeof callback === 'function') {
                    callback();
                }
            }, finishTime);
        }

        // Pengosongan dan reset status pengetikan saat elemen keluar dari viewport
        function resetTyping(el) {
            if (!el) return;
            el._isTyping = false;
            if (el._typeRaf) {
                cancelAnimationFrame(el._typeRaf);
                el._typeRaf = null;
            }
            if (el._typeTimeout) {
                clearTimeout(el._typeTimeout);
                el._typeTimeout = null;
            }
            const contentEl = el.querySelector('.typewriter-content');
            const cursorEl = el.querySelector('.typewriter-cursor');
            if (contentEl) contentEl.innerHTML = '';
            if (cursorEl) {
                cursorEl.style.display = 'inline-block';
                cursorEl.classList.remove('finished');
            }
        }

        // Ekspos ke lingkup global agar dapat dipanggil dari luar (seperti konsol identifikasi)
        window.triggerTypewriter = startTyping;
        window.resetTypewriter = resetTyping;

        // IntersectionObserver untuk memicu pengetikan saat elemen terlihat
        if ('IntersectionObserver' in window) {
            const typewriterObserver = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    const el = entry.target;
                    if (entry.isIntersecting) {
                        startTyping(el);
                    } else {
                        resetTyping(el);
                    }
                });
            }, {
                root: null,
                threshold: 0.15
            });

            typewriterElements.forEach(el => {
                // Deskripsi kartu carousel dikendalikan langsung oleh controller spesifik initWoodCarousel
                if (el.classList.contains('wood-card-desc')) return;
                typewriterObserver.observe(el);
            });
        } else {
            // Fallback teks statis tanpa animasi jika IntersectionObserver tidak tersedia
            typewriterElements.forEach(el => {
                el.innerHTML = el.getAttribute('data-text') || '';
            });
        }
    }

    // Pendaftaran penyiapan mesin typewriter sesuai siklus muat dokumen
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', setupTypewriter);
    } else {
        setupTypewriter();
    }
})();

/* ============================================================ */
/* 9. VIDEO LATAR BELAKANG AMBIEN & TRANSISI SEAMLESS           */
/* ============================================================ */

// Inisialisasi pemutaran video latar belakang ganda dengan transisi melarut tanpa jeda
(function initAmbientVideo() {
    const videoA = document.getElementById('scrollVideoA');
    const videoB = document.getElementById('scrollVideoB');
    if (!videoA) return;

    // Konfigurasi kecepatan pemutaran diperlambat (0.35x) dan durasi crossfade (2 detik)
    const SLOW_SPEED = 0.35;
    const CROSSFADE_SEC = 2.0;

    // Konfigurasi atribut awal pemutaran video (bisu, loop false, playbackRate)
    function setupVideo(v) {
        if (!v) return;
        v.muted = true;
        v.defaultMuted = true;
        v.playsInline = true;
        v.loop = false;
        try {
            v.playbackRate = SLOW_SPEED;
        } catch (e) { }
    }

    setupVideo(videoA);
    setupVideo(videoB);

    // Penanganan kondisi jika hanya terdapat satu elemen video tunggal
    if (!videoB) {
        videoA.playbackRate = SLOW_SPEED;
        videoA.play().catch(() => { });
        videoA.addEventListener('ended', () => {
            videoA.currentTime = 0;
            videoA.play();
        });
        return;
    }

    // Variabel penampung giliran video aktif dan target transisi melarut
    let currentVideo = videoA;
    let nextVideo = videoB;
    let isCrossfading = false;

    // Penerapan konsisten laju pemutaran diperlambat pada elemen video
    function applySpeed(v) {
        try {
            v.playbackRate = SLOW_SPEED;
        } catch (e) { }
    }

    // Memulai pemutaran video pertama dengan penanganan kebijakan autoplay peramban
    function startInitialPlayback() {
        applySpeed(currentVideo);
        const playPromise = currentVideo.play();
        if (playPromise !== undefined) {
            playPromise
                .then(() => applySpeed(currentVideo))
                .catch(() => {
                    // Fallback memulai pemutaran saat pengguna berinteraksi pertama kali
                    const onInteraction = function () {
                        applySpeed(currentVideo);
                        currentVideo.play();
                        window.removeEventListener('click', onInteraction);
                        window.removeEventListener('scroll', onInteraction);
                        window.removeEventListener('touchstart', onInteraction);
                    };
                    window.addEventListener('click', onInteraction, { once: true });
                    window.addEventListener('scroll', onInteraction, { once: true });
                    window.addEventListener('touchstart', onInteraction, { once: true });
                });
        }
    }

    // Eksekusi transisi melarut halus (seamless crossfade) antara kedua video
    function executeSeamlessCrossfade() {
        if (isCrossfading) return;
        isCrossfading = true;

        try {
            nextVideo.currentTime = 0;
        } catch (e) { }
        applySpeed(nextVideo);

        const playPromise = nextVideo.play();

        const performFade = () => {
            applySpeed(nextVideo);
            nextVideo.classList.add('active');
            currentVideo.classList.remove('active');

            setTimeout(() => {
                try {
                    currentVideo.pause();
                } catch (e) { }

                const temp = currentVideo;
                currentVideo = nextVideo;
                nextVideo = temp;

                setTimeout(() => {
                    isCrossfading = false;
                }, 1000);
            }, CROSSFADE_SEC * 1000);
        };

        if (playPromise !== undefined) {
            playPromise.then(performFade).catch(performFade);
        } else {
            performFade();
        }
    }

    // Pendaftaran event listener waktu pemutaran untuk mendeteksi ambang transisi
    function registerListeners(v) {
        v.addEventListener('timeupdate', function () {
            if (v !== currentVideo || !v.duration || isCrossfading) return;
            const remainingVideoSec = v.duration - v.currentTime;
            const triggerThreshold = Math.max(CROSSFADE_SEC * SLOW_SPEED, 0.45);
            if (remainingVideoSec <= triggerThreshold && remainingVideoSec > 0) {
                executeSeamlessCrossfade();
            }
        });

        // Fallback pemicu transisi jika event timeupdate terlewat hingga akhir video
        v.addEventListener('ended', function () {
            if (v === currentVideo) {
                executeSeamlessCrossfade();
            }
        });

        v.addEventListener('loadedmetadata', () => applySpeed(v));
        v.addEventListener('play', () => applySpeed(v));
    }

    registerListeners(videoA);
    registerListeners(videoB);

    startInitialPlayback();
})();

/* ============================================================ */
/* 10. CAROUSEL 3D COVERFLOW SPESIES KAYU INTERAKTIF            */
/* ============================================================ */

// Inisialisasi komponen carousel 3D coverflow interaktif spesies kayu
(function initWoodCarousel() {
    const stage = document.getElementById('woodCarouselStage');
    const cards = Array.from(document.querySelectorAll('.wood-carousel-card'));
    const dots = Array.from(document.querySelectorAll('.carousel-dot-item'));
    const prevBtn = document.getElementById('woodCarouselPrev');
    const nextBtn = document.getElementById('woodCarouselNext');

    if (!stage || cards.length === 0) return;

    // Variabel status indeks kartu, gestur seret, dan koordinat sentuh
    let currentIndex = 0;
    const totalCards = cards.length;
    let isDragging = false;
    let startX = 0;
    let startY = 0;
    let currentX = 0;
    let dragOffset = 0;
    let hasMoved = false;
    let isHorizontalGesture = false;
    let lastTypedIndex = -1;
    let isCarouselInView = false;

    // Deteksi ukuran layar perangkat bergerak (mobile breakpoint <= 768px)
    const isMobile = () => window.innerWidth <= 768;

    // Perhitungan jarak melingkar terpendek (circular distance) antar indeks kartu
    function getCircularDiff(targetIndex, activeIdx) {
        let diff = (targetIndex - activeIdx) % totalCards;
        if (diff > totalCards / 2) diff -= totalCards;
        if (diff < -totalCards / 2) diff += totalCards;
        return diff;
    }

    // Pembaruan transformasi visual 3D (posisi, rotasi, skala, opasitas) seluruh kartu
    function updateCarousel(liveProgress = 0) {
        const mobile = isMobile();
        const isTablet = window.innerWidth <= 1024 && !mobile;

        // Parameter offset horizontal, rotasi, kedalaman Z, dan offset vertikal responsif
        const sideOffsetTier1 = mobile ? 42 : (isTablet ? 48 : 54);
        const sideOffsetTier2 = mobile ? 82 : (isTablet ? 94 : 105);

        const rotateTier1 = mobile ? 12 : 16;
        const rotateTier2 = mobile ? 18 : 25;

        const depthTier1 = mobile ? -25 : -35;
        const depthTier2 = mobile ? -65 : -105;

        const yOffsetTier1 = mobile ? 8 : 14;
        const yOffsetTier2 = mobile ? 16 : 28;

        // Perhitungan matriks transformasi 3D untuk setiap kartu dalam panggung
        cards.forEach((card, i) => {
            const rawDiff = getCircularDiff(i, currentIndex);
            const effectiveDiff = rawDiff + liveProgress;
            const absDiff = Math.abs(effectiveDiff);
            const sign = effectiveDiff >= 0 ? 1 : -1;

            let translateX = 0;
            let translateY = 0;
            let translateZ = 0;
            let rotateY = 0;
            let scale = 1;
            let opacity = 1;
            let brightness = 1;
            let zIndex = 1;

            if (absDiff < 0.35) {
                // Posisi kartu pusat yang sedang aktif (tingkat fokus utama)
                translateX = effectiveDiff * sideOffsetTier1;
                translateY = absDiff * yOffsetTier1;
                translateZ = (mobile ? 35 : 70) - (absDiff * 35);
                rotateY = -effectiveDiff * rotateTier1;
                scale = (mobile ? 1.02 : 1.06) - (absDiff * 0.1);
                opacity = 1;
                brightness = 1;
                zIndex = 10;
                card.classList.add('is-active');
            } else if (absDiff <= 1.45) {
                // Posisi kartu sayap kiri dan kanan tingkat pertama
                const offset = sideOffsetTier1 + (absDiff - 1) * (sideOffsetTier2 - sideOffsetTier1);
                translateX = sign * offset;
                translateY = yOffsetTier1 + (absDiff - 1) * (yOffsetTier2 - yOffsetTier1);
                translateZ = depthTier1;
                rotateY = -sign * rotateTier1;
                scale = (mobile ? 0.84 : 0.86);
                opacity = mobile ? 0.80 : 0.86;
                brightness = 0.76;
                zIndex = 7;
                card.classList.remove('is-active');
            } else {
                // Posisi kartu sayap luar tingkat kedua di latar belakang
                const offset = sideOffsetTier2 + (absDiff - 2) * 15;
                translateX = sign * offset;
                translateY = yOffsetTier2;
                translateZ = depthTier2;
                rotateY = -sign * rotateTier2;
                scale = mobile ? 0.70 : 0.72;
                opacity = mobile ? 0.52 : 0.68;
                brightness = 0.58;
                zIndex = 4;
                card.classList.remove('is-active');
            }

            card.style.transform = `translate3d(${translateX}%, ${translateY}px, ${translateZ}px) scale(${scale}) rotateY(${rotateY}deg)`;
            card.style.opacity = opacity;
            card.style.filter = `brightness(${brightness})`;
            card.style.zIndex = zIndex;
            card.style.pointerEvents = 'auto';
        });

        // Pembaruan indikator dot aktif sesuai kartu terpilih
        dots.forEach((dot, idx) => {
            if (idx === currentIndex) {
                dot.classList.add('active');
                dot.setAttribute('aria-selected', 'true');
            } else {
                dot.classList.remove('active');
                dot.setAttribute('aria-selected', 'false');
            }
        });

        // Memicu animasi pengetikan deskripsi pada kartu aktif saat berpindah
        if (liveProgress === 0 && currentIndex !== lastTypedIndex && isCarouselInView) {
            lastTypedIndex = currentIndex;
            typeActiveCardDesc();
        }
    }

    // Fungsi animasi pengetikan deskripsi pada kartu yang aktif di tengah
    function typeActiveCardDesc() {
        const activeCard = cards[currentIndex];
        if (!activeCard) return;

        const activeDesc = activeCard.querySelector('.wood-card-desc');
        if (!activeDesc) return;

        // Pastikan seluruh kartu lain mempertahankan teks lengkap tanpa kursor aktif
        cards.forEach((card, idx) => {
            if (idx !== currentIndex) {
                const otherDesc = card.querySelector('.wood-card-desc');
                if (otherDesc) {
                    if (otherDesc._typeRaf) {
                        cancelAnimationFrame(otherDesc._typeRaf);
                        otherDesc._typeRaf = null;
                    }
                    otherDesc._isTyping = false;
                    const fullText = otherDesc.getAttribute('data-text') || otherDesc.textContent.trim();
                    const cEl = otherDesc.querySelector('.typewriter-content');
                    const curEl = otherDesc.querySelector('.typewriter-cursor');
                    if (cEl) {
                        cEl.textContent = fullText;
                    }
                    if (curEl) {
                        curEl.classList.add('finished');
                        curEl.style.display = 'none';
                    }
                }
            }
        });

        // Jalankan pengetikan pada kartu aktif dengan durasi tersinkronisasi (1100ms)
        if (typeof window.triggerTypewriter === 'function') {
            window.triggerTypewriter(activeDesc, null, 1100);
        }
    }

    // Fungsi perpindahan menuju kartu berikutnya secara sirkular
    function nextCard() {
        currentIndex = (currentIndex + 1) % totalCards;
        updateCarousel();
    }

    // Fungsi perpindahan menuju kartu sebelumnya secara sirkular
    function prevCard() {
        currentIndex = (currentIndex - 1 + totalCards) % totalCards;
        updateCarousel();
    }

    // Fungsi navigasi langsung menuju indeks kartu tertentu
    function goToIndex(targetIdx) {
        if (targetIdx === currentIndex) return;
        currentIndex = targetIdx;
        updateCarousel();
    }

    // Pendaftaran event klik tombol navigasi panah kiri dan kanan
    if (prevBtn) prevBtn.addEventListener('click', prevCard);
    if (nextBtn) nextBtn.addEventListener('click', nextCard);

    // Pendaftaran event klik pada setiap indikator dot navigasi
    dots.forEach(dot => {
        dot.addEventListener('click', function () {
            const idx = parseInt(this.getAttribute('data-index'), 10);
            if (!isNaN(idx)) goToIndex(idx);
        });
    });

    // Pendaftaran event klik langsung pada kartu carousel untuk memusatkan kartu
    cards.forEach((card, idx) => {
        card.addEventListener('click', function (e) {
            if (hasMoved) return;
            const diff = getCircularDiff(idx, currentIndex);
            if (diff === -1) {
                prevCard();
            } else if (diff === 1) {
                nextCard();
            } else if (diff !== 0) {
                goToIndex(idx);
            }
        });
    });

    // Penanganan inisiasi gestur seret (drag / swipe start)
    function handleDragStart(x, y) {
        isDragging = true;
        hasMoved = false;
        isHorizontalGesture = false;
        startX = x;
        startY = y;
        currentX = x;
        dragOffset = 0;
        stage.classList.add('is-dragging');
    }

    // Penanganan pergerakan gestur seret dengan deteksi arah horizontal vs vertikal
    function handleDragMove(x, y, e) {
        if (!isDragging) return;
        currentX = x;
        dragOffset = currentX - startX;
        const deltaY = y - startY;

        // Membedakan gestur geser carousel dengan gestur gulir vertikal halaman
        if (!isHorizontalGesture) {
            if (Math.abs(dragOffset) > 8 || Math.abs(deltaY) > 8) {
                if (Math.abs(dragOffset) > Math.abs(deltaY)) {
                    isHorizontalGesture = true;
                } else {
                    isDragging = false;
                    stage.classList.remove('is-dragging');
                    return;
                }
            }
        }

        // Menerapkan perpindahan visual secara langsung saat gestur horizontal aktif
        if (isHorizontalGesture) {
            if (e && e.cancelable) {
                e.preventDefault();
            }
            if (Math.abs(dragOffset) > 5) {
                hasMoved = true;
            }
            const stageWidth = stage.offsetWidth || 400;
            const progress = Math.max(Math.min(dragOffset / (stageWidth * 0.75), 1), -1);
            updateCarousel(progress);
        }
    }

    // Penanganan akhir gestur seret dengan ambang batas pergantian kartu
    function handleDragEnd() {
        if (!isDragging) return;
        isDragging = false;
        stage.classList.remove('is-dragging');

        const threshold = 45;
        if (dragOffset < -threshold) {
            nextCard();
        } else if (dragOffset > threshold) {
            prevCard();
        } else {
            updateCarousel(0);
        }

        setTimeout(() => {
            hasMoved = false;
        }, 50);
    }

    // Pendaftaran event gestur sentuh (touch events) untuk perangkat mobile / tablet
    stage.addEventListener('touchstart', (e) => {
        if (e.touches.length === 1) {
            handleDragStart(e.touches[0].clientX, e.touches[0].clientY);
        }
    }, { passive: true });

    window.addEventListener('touchmove', (e) => {
        if (!isDragging) return;
        if (e.touches.length === 1) {
            handleDragMove(e.touches[0].clientX, e.touches[0].clientY, e);
        }
    }, { passive: false });

    window.addEventListener('touchend', () => {
        if (isDragging) handleDragEnd();
    });

    window.addEventListener('touchcancel', () => {
        if (isDragging) handleDragEnd();
    });

    // Pendaftaran event interaksi mouse untuk navigasi seret di desktop
    stage.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        handleDragStart(e.clientX, e.clientY);
    });

    window.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        handleDragMove(e.clientX, e.clientY, e);
    });

    window.addEventListener('mouseup', () => {
        if (isDragging) handleDragEnd();
    });

    // Pendaftaran navigasi keyboard menggunakan tombol panah kiri dan panah kanan
    window.addEventListener('keydown', (e) => {
        if (document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
        const rect = stage.getBoundingClientRect();
        const isInViewport = rect.top < window.innerHeight && rect.bottom > 0;
        if (isInViewport) {
            if (e.key === 'ArrowLeft') {
                prevCard();
            } else if (e.key === 'ArrowRight') {
                nextCard();
            }
        }
    });

    // Kalkulasi ulang tata letak 3D saat ukuran jendela peramban berubah
    window.addEventListener('resize', () => {
        updateCarousel(0);
    });

    // Inisialisasi posisi awal 3D coverflow saat halaman dimuat
    updateCarousel(0);

    // Observer untuk mendeteksi saat panggung carousel masuk ke dalam viewport layar
    if ('IntersectionObserver' in window) {
        const stageObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    isCarouselInView = true;
                    if (lastTypedIndex !== currentIndex) {
                        lastTypedIndex = currentIndex;
                        typeActiveCardDesc();
                    }
                } else {
                    isCarouselInView = false;
                    // Reset indeks saat pengguna menggulir menjauhi carousel
                    lastTypedIndex = -1;
                }
            });
        }, {
            root: null,
            threshold: 0.2
        });

        stageObserver.observe(stage);
    } else {
        isCarouselInView = true;
        lastTypedIndex = currentIndex;
        typeActiveCardDesc();
    }
})();

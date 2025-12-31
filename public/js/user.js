// public/js/user.js

// A. Load Data Home (Packages)
async function loadHomeData() {
    const container = document.getElementById('packagesContainer');
    if (!container) return;

    try {
        const res = await fetch('/api/user/home-data');
        const json = await res.json();
        
        if (json.success) {
            let html = '';
            json.data.packages.forEach(pkg => {
                html += `
                    <div class="feature-card">
                        <div class="mb-3 text-primary"><i class="fas fa-tag fa-3x"></i></div>
                        <h4>${pkg.name}</h4>
                        <h2 class="fw-bold my-3 text-dark">$${pkg.price}</h2>
                        <span class="badge bg-secondary mb-3 align-self-center">${pkg.type}</span>
                        <p class="text-muted mb-4 flex-grow-1">${pkg.description || 'Access to gym facilities and basic equipment.'}</p>
                        <a href="/reserve" class="btn btn-outline-primary w-100">Reserve Now</a>
                    </div>
                `;
            });
            container.innerHTML = html || '<div class="col-12 text-center"><p class="text-muted">No packages available at the moment.</p></div>';
        }
    } catch (error) {
        container.innerHTML = '<div class="col-12 text-center"><p class="text-danger">Failed to load packages. Please try refreshing.</p></div>';
    }
}

// B. Load Schedules (Reserve Page)
async function loadSchedules() {
    const dateInput = document.getElementById('bookingDate');
    const container = document.getElementById('scheduleContainer');
    if (!dateInput || !container) return;

    const date = dateInput.value;
    if (!date) {
        showToast('Please select a date first.', 'error');
        return;
    }

    // Show Loading
    container.innerHTML = `
        <div class="text-center mt-5">
            <div class="spinner-border text-primary mb-2" role="status"></div>
            <p class="text-muted">Checking availability for ${new Date(date).toDateString()}...</p>
        </div>`;

    try {
        const res = await fetch(`/api/user/schedules?date=${date}`);
        const json = await res.json();

        if (json.success) {
            if (json.data.length === 0) {
                container.innerHTML = `
                    <div class="text-center text-muted mt-5 animate-up">
                        <i class="fas fa-coffee fa-3x mb-3 text-secondary" style="opacity: 0.5;"></i>
                        <h5>No classes scheduled for this day.</h5>
                        <p>Try selecting another date (e.g., Weekdays).</p>
                    </div>`;
                return;
            }

            let html = '';
            json.data.forEach((sch, index) => {
                const isFull = sch.booked_count >= sch.capacity;
                const badgeClass = isFull ? 'full' : 'available';
                const badgeText = isFull ? 'Full Booked' : 'Available';
                
                // Animasi delay bertingkat
                const delay = index * 0.1; 

                html += `
                    <div class="schedule-item animate-up" style="animation-delay: ${delay}s">
                        <div class="schedule-info">
                            <h5 class="mb-1">${sch.activity_name}</h5>
                            <p class="mb-1 fw-bold text-dark">
                                <i class="far fa-clock me-2 text-primary"></i> 
                                ${sch.start_time.substring(0,5)} - ${sch.end_time.substring(0,5)}
                            </p>
                            <p class="small text-muted">
                                <i class="fas fa-user-tie me-2"></i> Trainer: ${sch.trainer_name || 'Silver Gym Staff'}
                            </p>
                        </div>
                        <div class="text-end" style="min-width: 140px;">
                            <div class="mb-2">
                                <span class="capacity-badge ${badgeClass}">
                                    ${sch.booked_count} / ${sch.capacity} slots
                                </span>
                            </div>
                            <button 
                                onclick="openBookingModal(${sch.id}, '${date}', '${sch.activity_name}', '${sch.start_time}', '${sch.end_time}')" 
                                class="btn ${isFull ? 'btn-secondary' : 'btn-silver'} w-100" 
                                ${isFull ? 'disabled' : ''}>
                                ${isFull ? '<i class="fas fa-lock"></i> Full' : 'Book Now'}
                            </button>
                        </div>
                    </div>
                `;
            });
            container.innerHTML = html;
        }
    } catch (error) {
        container.innerHTML = '<p class="text-danger text-center mt-5">Error loading schedules. Please check your connection.</p>';
        console.error(error);
    }
}

// STATE VARIABLE UNTUK MODAL
let selectedBooking = {
    scheduleId: null,
    date: null
};

// 1. GANTI FUNGSI HANDLEBOOK LAMA DENGAN INI
function openBookingModal(scheduleId, date, activityName, startTime, endTime) {
    // Simpan data ke state
    selectedBooking = { scheduleId, date };

    // Populate data ke Modal UI
    document.getElementById('modalActivityName').innerText = activityName;
    document.getElementById('modalDate').innerText = new Date(date).toDateString();
    document.getElementById('modalTime').innerText = `${startTime.substring(0,5)} - ${endTime.substring(0,5)}`;

    // Reset tombol jika sebelumnya loading
    const btn = document.getElementById('btnPayConfirm');
    btn.innerHTML = 'Pay & Book Now';
    btn.disabled = false;

    // Buka Modal (Helper function from auth.js/admin.js logic)
    document.getElementById('bookingModal').classList.add('active');
}

// 2. LOGIKA PROSES PEMBAYARAN & API CALL
async function processPayment() {
    const btn = document.getElementById('btnPayConfirm');
    
    // A. Simulasi Loading Pembayaran
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Processing Payment...';

    // Delay 1.5 detik agar terlihat seperti memproses pembayaran sungguhan
    await new Promise(r => setTimeout(r, 1500));

    // B. Kirim Data ke Backend
    try {
        const res = await fetch('/api/user/book', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                schedule_id: selectedBooking.scheduleId, 
                booking_date: selectedBooking.date 
            })
        });

        const json = await res.json();

        if (json.success) {
            // Tutup modal
            document.getElementById('bookingModal').classList.remove('active');
            
            // Tampilkan Sukses
            showToast('✅ Payment Successful! Booking Confirmed.', 'success');
            
            // Refresh jadwal
            loadSchedules();
        } else {
            showToast(json.message, 'error');
            btn.innerHTML = 'Try Again';
            btn.disabled = false;
        }
    } catch (error) {
        showToast('Connection Error', 'error');
        btn.innerHTML = 'Try Again';
        btn.disabled = false;
    }
}

// Helper untuk menutup modal
function closeModal(id) {
    document.getElementById(id).classList.remove('active');
}
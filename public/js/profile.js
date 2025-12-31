document.addEventListener('DOMContentLoaded', async () => {
    try {
        const response = await fetch('/api/profile');
        if (!response.ok) throw new Error('Failed to fetch');
        const data = await response.json();

        if (data.success) {
            const user = data.data;
            const contentWrapper = document.getElementById('profileContentWrapper');
            const badge = document.getElementById('roleBadge');

            // 1. TENTUKAN LAYOUT BERDASARKAN ROLE
            if (user.role_id === 1) {
                // === ROLE: ADMIN ===
                badge.innerHTML = '<span class="badge bg-primary">ADMINISTRATOR</span>';
                
                // Hapus padding container bootstrap agar pas di layout admin
                contentWrapper.classList.remove('container', 'pb-5');
                contentWrapper.classList.add('admin-mode-active');

                // Build Admin Layout Structure
                const adminLayout = document.createElement('div');
                adminLayout.className = 'admin-container'; // Grid System Admin
                
                adminLayout.innerHTML = `
                    <aside class="sidebar">
                        <div class="sidebar-brand">
                            <i class="fas fa-dumbbell text-info"></i>
                            <span class="brand-text">Silver <span style="color:var(--accent-color)">Gym</span></span>
                        </div>
                        <nav class="sidebar-menu">
                            <a href="/admin/dashboard"><i class="fas fa-chart-line"></i> <span>Dashboard</span></a>
                            <a href="/admin/dashboard"><i class="fas fa-users"></i> <span>Users</span></a>
                            <a href="/admin/dashboard"><i class="fas fa-box-open"></i> <span>Packages</span></a>
                            <a href="/admin/dashboard"><i class="fas fa-calendar-alt"></i> <span>Schedules</span></a>
                            <a href="/admin/dashboard"><i class="fas fa-check-double"></i> <span>Approval</span></a>
                            <a href="/admin/dashboard" id="nav-monitoring" onclick="switchView('monitoring')"><i class="fas fa-desktop"></i> <span>Logs</span></a>
                            <hr style="border-color: rgba(255,255,255,0.1); width:100%">
                            <a href="/profile/settings" class="active"><i class="fas fa-cog"></i> <span>Settings</span></a>
                            <a href="/auth/logout" style="color:#ef4444"><i class="fas fa-sign-out-alt"></i> <span>Logout</span></a>
                        </nav>
                    </aside>

                    <main class="main-content">
                        <header class="d-flex justify-content-between align-items-center mb-5">
                            <div class="d-flex align-items-center gap-3">
                                <button id="sidebarToggle" class="toggle-btn"><i class="fas fa-bars"></i></button>
                                <div>
                                    <h5 class="text-muted m-0">Account Settings</h5>
                                    <small>Manage Admin Profile</small>
                                </div>
                            </div>
                            <div class="d-flex align-items-center gap-3">
                                <div style="width:40px; height:40px; background:var(--accent-color); border-radius:50%; display:flex; align-items:center; justify-content:center; color:white; font-weight:bold;">A</div>
                            </div>
                        </header>
                        
                        <div id="adminFormSlot"></div>
                    </main>
                `;

                document.body.prepend(adminLayout);
                
                // Pindahkan Form Asli ke dalam slot Admin Layout
                document.getElementById('adminFormSlot').appendChild(contentWrapper);
                
                // Fix Padding di header asli karena sudah ada header admin
                document.getElementById('pageHeader').style.display = 'none';

                // Setup Sidebar Toggle Logic (Copy dari admin.js agar jalan)
                const toggleBtn = document.getElementById('sidebarToggle');
                if(toggleBtn) {
                    toggleBtn.addEventListener('click', () => {
                        document.body.classList.toggle('collapsed');
                    });
                }

            } else {
                // === ROLE: USER (MEMBER) ===
                badge.innerHTML = '<span class="badge bg-secondary">MEMBER</span>';
                
                // Inject Navbar User di atas
                const navbar = `
                    <nav class="navbar-silver d-flex justify-content-between align-items-center mb-5">
                        <a href="/home" class="navbar-brand"><i class="fas fa-dumbbell text-info"></i> <span class="brand-text">Silver <span style="color:var(--accent-color)">Gym</span></span>
                        <div class="nav-links">
                            <a href="/home">Home</a>
                            <a href="/about">About</a>
                            <a href="/reserve">Reserve</a>
                            <a href="/profile/settings" class="active">Profile</a>
                            <a href="/auth/logout" class="text-danger">Logout</a>
                        </div>
                    </nav>
                `;
                document.body.insertAdjacentHTML('afterbegin', navbar);
            }

            // 2. Populate Form
            const setText = (id, val) => {
                const el = document.getElementById(id);
                if (el) el.value = val || '';
            };
            setText('fullName', user.full_name);
            setText('email', user.email);
            setText('phone', user.phone_number);
            setText('address', user.address);
            if(user.gender) setText('gender', user.gender);

            // Tampilkan halaman
            document.body.classList.add('loaded');

        } else {
            window.location.href = '/login';
        }
    } catch (error) {
        console.error(error);
        showToast('Gagal memuat profil.', 'error');
        document.body.classList.add('loaded');
    }

    // --- FORM SUBMIT HANDLERS (Sama seperti sebelumnya) ---
    setupFormHandlers();
});

function setupFormHandlers() {
    // Logic Update Profile
    document.getElementById('profileForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = e.submitter;
        const originalText = btn.innerHTML;
        btn.innerHTML = 'Saving...'; btn.disabled = true;

        const payload = {
            full_name: document.getElementById('fullName').value,
            email: document.getElementById('email').value,
            phone_number: document.getElementById('phone').value,
            address: document.getElementById('address').value,
            gender: document.getElementById('gender').value
        };

        try {
            const res = await fetch('/api/profile', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            showToast(data.message, data.success ? 'success' : 'error');
        } catch (err) {
            showToast('Connection error', 'error');
        } finally {
            btn.innerHTML = originalText; btn.disabled = false;
        }
    });

    // Logic Change Password
    document.getElementById('passwordForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const currentPassword = document.getElementById('currentPassword').value;
        const newPassword = document.getElementById('newPassword').value;
        const confirmPassword = document.getElementById('confirmPassword').value;

        if (newPassword !== confirmPassword) return showToast('Passwords do not match', 'error');

        const btn = e.submitter;
        const originalText = btn.innerHTML;
        btn.innerHTML = 'Updating...'; btn.disabled = true;

        try {
            const res = await fetch('/api/profile/password', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ currentPassword, newPassword, confirmPassword })
            });
            const data = await res.json();
            if (data.success) document.getElementById('passwordForm').reset();
            showToast(data.message, data.success ? 'success' : 'error');
        } catch (err) {
            showToast('Connection error', 'error');
        } finally {
            btn.innerHTML = originalText; btn.disabled = false;
        }
    });
}
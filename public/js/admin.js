/**
 * ADMIN DASHBOARD LOGIC
 * Handles: SPA Navigation, CRUD Operations, Modals, and API Interactions.
 */

// --- STATE MANAGEMENT ---
const state = {
    currentView: 'dashboard',
    usersData: [] // Menyimpan data user lokal untuk keperluan edit
};

// State khusus untuk fitur Delete dengan Modal
let deleteTarget = {
    url: null,
    callback: null
};

// --- API HELPERS ---
async function fetchAPI(endpoint, options = {}) {
    try {
        const res = await fetch(endpoint, options);
        const data = await res.json();
        if (!data.success) throw new Error(data.message);
        return data.data || data.message;
    } catch (err) {
        showToast(err.message, 'error');
        return null;
    }
}

// --- UTILITY FUNCTIONS ---
const formatDate = (dateString) => new Date(dateString).toLocaleDateString();
const formatTime = (timeString) => timeString ? timeString.substring(0, 5) : '-';

const getStatusBadge = (status) => {
    // Styling Badge Status Pembayaran & Booking
    if (status === 'Paid') return '<span class="badge bg-success"><i class="fas fa-check-circle"></i> PAID</span>';
    if (status === 'Unpaid') return '<span class="badge bg-danger"><i class="fas fa-times-circle"></i> UNPAID</span>';
    
    const colors = {
        'Pending': 'bg-warning text-dark',
        'Confirmed': 'bg-primary',
        'Cancelled': 'bg-danger',
        'Completed': 'bg-secondary'
    };
    return `<span class="badge ${colors[status] || 'bg-secondary'}">${status}</span>`;
};

// --- SEARCH FUNCTION (Universal) ---
function searchTable(inputId, tableId) {
    const input = document.getElementById(inputId);
    const filter = input.value.toLowerCase();
    const table = document.getElementById(tableId);
    const tr = table.getElementsByTagName("tr");

    for (let i = 0; i < tr.length; i++) {
        // Skip header row
        if (tr[i].getElementsByTagName("th").length > 0) continue;
        
        let rowText = tr[i].textContent || tr[i].innerText;
        if (rowText.toLowerCase().indexOf(filter) > -1) {
            tr[i].style.display = "";
        } else {
            tr[i].style.display = "none";
        }
    }
}

// --- VIEWS RENDERING ---

/* 1. DASHBOARD */
async function renderDashboard() {
    const stats = await fetchAPI('/api/admin/stats');
    if (!stats) return;

    const content = `
        <h2 class="mb-4">Dashboard Overview</h2>
        <div class="stats-grid">
            <div class="stat-card"><p>Total Users</p><h3>${stats.totalUsers}</h3></div>
            <div class="stat-card"><p>Active Bookings</p><h3>${stats.activeBookings}</h3></div>
            <div class="stat-card"><p>Total Revenue</p><h3>$${stats.totalIncome}</h3></div>
            <div class="stat-card"><p>Gym Schedules</p><h3>${stats.activeSchedules}</h3></div>
        </div>
        <div class="table-container mt-4">
            <div class="d-flex justify-content-between align-items-center mb-3">
                <h4>Recent System Activity</h4>
            </div>
            <div id="recentLogsTable">Loading logs...</div>
        </div>
    `;
    document.getElementById('mainContent').innerHTML = content;
    renderLogs('recentLogsTable', false);
}

/* 2. USERS (FIXED BUTTONS WITH ICONS) */
async function renderUsers() {
    const users = await fetchAPI('/api/admin/users');
    state.usersData = users || [];

    let rows = users.map(user => `
        <tr>
            <td>#${user.id}</td>
            <td><strong>${user.full_name || '-'}</strong></td>
            <td>${user.email}</td>
            <td>${user.phone_number || '-'}</td>
            <td><span class="badge ${user.role_name === 'Admin' ? 'bg-primary' : 'bg-secondary'}">${user.role_name}</span></td>
            <td>
                <button class="btn btn-sm btn-outline-primary me-1" onclick="openEditUserModal(${user.id})" title="Edit User">
                    <i class="fas fa-pen"></i>
                </button>
                <button class="btn btn-sm btn-outline-danger" onclick="deleteItem('/api/admin/users/${user.id}', renderUsers)" title="Delete User">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');

    document.getElementById('mainContent').innerHTML = `
        <div class="d-flex justify-content-between align-items-center mb-4">
            <h2>User Management</h2>
            <button class="btn btn-silver" style="width:auto" onclick="openCreateUserModal()">
                <i class="fas fa-plus me-2"></i>Add User
            </button>
        </div>
        
        <div class="table-container">
            <div class="mb-3">
                <input type="text" id="userSearch" onkeyup="searchTable('userSearch', 'userTable')" class="form-control" placeholder="Search users...">
            </div>
            <table class="custom-table" id="userTable">
                <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Phone</th><th>Role</th><th>Actions</th></tr></thead>
                <tbody>${rows}</tbody>
            </table>
        </div>

        <div id="createUserModal" class="modal-overlay">
            <div class="modal-box">
                <h4>Add New User</h4>
                <form onsubmit="handleCreateUser(event)">
                    <div class="mb-3"><label>Full Name</label><input type="text" id="newFullname" class="form-control" required></div>
                    <div class="mb-3"><label>Email</label><input type="email" id="newEmail" class="form-control" required></div>
                    <div class="mb-3"><label>Phone</label><input type="text" id="newPhone" class="form-control" required></div>
                    <div class="mb-3"><label>Password</label><input type="password" id="newPassword" class="form-control" required></div>
                    <div class="mb-3"><label>Role</label>
                        <select id="newRole" class="form-control">
                            <option value="2">Member</option>
                            <option value="1">Admin</option>
                        </select>
                    </div>
                    <div class="modal-actions">
                        <button type="button" class="btn btn-secondary" onclick="closeModal('createUserModal')">Cancel</button>
                        <button type="submit" class="btn btn-silver">Create User</button>
                    </div>
                </form>
            </div>
        </div>

        <div id="editUserModal" class="modal-overlay">
            <div class="modal-box">
                <h4>Edit User</h4>
                <form onsubmit="handleUpdateUser(event)">
                    <input type="hidden" id="editUserId">
                    <div class="mb-3"><label>Full Name</label><input type="text" id="editFullname" class="form-control" required></div>
                    <div class="mb-3"><label>Email</label><input type="email" id="editEmail" class="form-control" required></div>
                    <div class="mb-3"><label>Phone</label><input type="text" id="editPhone" class="form-control" required></div>
                    <div class="mb-3"><label>Role</label>
                        <select id="editRole" class="form-control">
                            <option value="2">Member</option>
                            <option value="1">Admin</option>
                        </select>
                    </div>
                    <div class="modal-actions">
                        <button type="button" class="btn btn-secondary" onclick="closeModal('editUserModal')">Cancel</button>
                        <button type="submit" class="btn btn-silver">Save Changes</button>
                    </div>
                </form>
            </div>
        </div>
    `;
}

/* 3. PACKAGES */
async function renderPackages() {
    const packages = await fetchAPI('/api/admin/packages');
    let rows = packages.map(pkg => `
        <tr>
            <td>${pkg.name}</td>
            <td>${pkg.type}</td>
            <td>$${pkg.price}</td>
            <td>
                <button class="btn btn-sm btn-outline-danger" onclick="deleteItem('/api/admin/packages/${pkg.id}', renderPackages)" title="Delete Package">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');

    document.getElementById('mainContent').innerHTML = `
        <div class="d-flex justify-content-between align-items-center mb-4">
            <h2>Gym Packages</h2>
            <button class="btn btn-silver" style="width:auto" onclick="openModal('packageModal')">
                <i class="fas fa-plus me-2"></i>Add Package
            </button>
        </div>
        <div class="table-container">
            <table class="custom-table"><thead><tr><th>Name</th><th>Type</th><th>Price</th><th>Action</th></tr></thead><tbody>${rows}</tbody></table>
        </div>
        
        <div id="packageModal" class="modal-overlay">
            <div class="modal-box">
                <h4>Add Package</h4>
                <form onsubmit="handleCreatePackage(event)">
                    <div class="mb-3"><label>Name</label><input type="text" id="pkgName" class="form-control" required></div>
                    <div class="mb-3"><label>Type</label><select id="pkgType" class="form-control"><option>Daily</option><option>Monthly</option></select></div>
                    <div class="mb-3"><label>Price</label><input type="number" id="pkgPrice" class="form-control" required></div>
                    <div class="modal-actions">
                        <button type="button" class="btn btn-secondary" onclick="closeModal('packageModal')">Cancel</button>
                        <button type="submit" class="btn btn-silver">Save Package</button>
                    </div>
                </form>
            </div>
        </div>
    `;
}

/* 4. SCHEDULES */
async function renderSchedules() {
    const schedules = await fetchAPI('/api/admin/schedules');
    let rows = schedules.map(sch => `
        <tr>
            <td>${sch.day_of_week}</td>
            <td>${formatTime(sch.start_time)} - ${formatTime(sch.end_time)}</td>
            <td>${sch.activity_name}</td>
            <td>${sch.trainer_name || '-'}</td>
            <td>${sch.capacity}</td>
            <td>
                <button class="btn btn-sm btn-outline-danger" onclick="deleteItem('/api/admin/schedules/${sch.id}', renderSchedules)" title="Remove Schedule">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');

    document.getElementById('mainContent').innerHTML = `
        <div class="d-flex justify-content-between align-items-center mb-4">
            <h2>Class Schedules</h2>
            <button class="btn btn-silver" style="width:auto" onclick="openModal('scheduleModal')">
                <i class="fas fa-plus me-2"></i>Add Schedule
            </button>
        </div>
        <div class="table-container"><table class="custom-table"><thead><tr><th>Day</th><th>Time</th><th>Class</th><th>Trainer</th><th>Cap</th><th>Action</th></tr></thead><tbody>${rows}</tbody></table></div>
        
        <div id="scheduleModal" class="modal-overlay">
            <div class="modal-box">
                <h4>Add Schedule</h4>
                <form onsubmit="handleCreateSchedule(event)">
                    <div class="mb-3"><label>Day</label><select id="schDay" class="form-control"><option>Monday</option><option>Tuesday</option><option>Wednesday</option><option>Thursday</option><option>Friday</option><option>Saturday</option><option>Sunday</option></select></div>
                    <div class="row"><div class="col-6 mb-3"><label>Start</label><input type="time" id="schStart" class="form-control" required></div><div class="col-6 mb-3"><label>End</label><input type="time" id="schEnd" class="form-control" required></div></div>
                    <div class="mb-3"><label>Activity</label><input type="text" id="schActivity" class="form-control" required></div>
                    <div class="mb-3"><label>Trainer</label><input type="text" id="schTrainer" class="form-control"></div>
                    <div class="mb-3"><label>Capacity</label><input type="number" id="schCap" class="form-control" value="20"></div>
                    <div class="modal-actions">
                        <button type="button" class="btn btn-secondary" onclick="closeModal('scheduleModal')">Cancel</button>
                        <button type="submit" class="btn btn-silver">Add Schedule</button>
                    </div>
                </form>
            </div>
        </div>
    `;
}

/* 5. RESERVATIONS (PAYMENT & STATUS) */
async function renderReservations() {
    const reservations = await fetchAPI('/api/admin/reservations');
    
    let rows = reservations.map(res => {
        const payBadge = res.payment_status === 'Paid' 
            ? '<span class="badge bg-success"><i class="fas fa-check"></i> PAID</span>' 
            : '<span class="badge bg-danger"><i class="fas fa-times"></i> UNPAID</span>';

        return `
        <tr>
            <td>#${res.id}</td>
            <td>
                <strong>${res.full_name || 'User'}</strong><br>
                <small class="text-muted">${res.email}</small>
            </td>
            <td>
                ${res.activity_name}<br>
                <small>${res.day_of_week} ${formatTime(res.start_time)}</small>
            </td>
            <td>${payBadge} <small>($${res.amount || 0})</small></td>
            <td>${getStatusBadge(res.status)}</td>
            <td>
                ${res.status === 'Pending' ? `
                    <button class="btn btn-sm btn-success" onclick="updateStatus(${res.id}, 'Confirmed')" title="Approve"><i class="fas fa-check"></i></button>
                    <button class="btn btn-sm btn-danger" onclick="updateStatus(${res.id}, 'Cancelled')" title="Reject"><i class="fas fa-times"></i></button>
                ` : ''}
                ${res.status === 'Confirmed' ? `<button class="btn btn-sm btn-primary" onclick="updateStatus(${res.id}, 'Completed')" title="Mark Completed"><i class="fas fa-flag-checkered"></i></button>` : ''}
            </td>
        </tr>
        `;
    }).join('');

    document.getElementById('mainContent').innerHTML = `
        <h2 class="mb-4">Booking Approval</h2>
        <div class="table-container">
            <div class="mb-3">
                <input type="text" id="resSearch" onkeyup="searchTable('resSearch', 'resTable')" class="form-control" placeholder="Search bookings...">
            </div>
            <table class="custom-table" id="resTable">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>User</th>
                        <th>Class Info</th>
                        <th>Payment</th>
                        <th>Booking Status</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>
        </div>
    `;
}

/* 6. LOGS (WITH SEARCH) */
async function renderLogs(targetId = 'mainContent', withSearch = true) {
    const logs = await fetchAPI('/api/admin/logs');
    let rows = logs.map(log => `<tr><td>${new Date(log.created_at).toLocaleString()}</td><td>${log.email || 'System'}</td><td>${log.action}</td><td><small>${log.details}</small></td></tr>`).join('');
    
    let html = `
        <div class="table-container">
            ${withSearch ? `<div class="mb-3"><input type="text" id="logSearch" onkeyup="searchTable('logSearch', 'logTable')" class="form-control" placeholder="Search logs..."></div>` : ''}
            <table class="custom-table" id="logTable"><thead><tr><th>Time</th><th>User</th><th>Action</th><th>Details</th></tr></thead><tbody>${rows}</tbody></table>
        </div>`;
    
    const target = document.getElementById(targetId);
    if(target) target.innerHTML = targetId === 'mainContent' ? `<h2 class="mb-4">System Logs</h2>${html}` : html;
}

// --- HANDLERS (CRUD & MODAL LOGIC) ---

// Create User
function openCreateUserModal() { openModal('createUserModal'); }
async function handleCreateUser(e) {
    e.preventDefault();
    const payload = {
        full_name: document.getElementById('newFullname').value,
        email: document.getElementById('newEmail').value,
        phone: document.getElementById('newPhone').value,
        password: document.getElementById('newPassword').value,
        role_id: document.getElementById('newRole').value
    };
    const res = await fetchAPI('/api/admin/users', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(payload) });
    if(res) { showToast(res, 'success'); closeModal('createUserModal'); renderUsers(); }
}

// Edit User
function openEditUserModal(id) {
    const user = state.usersData.find(u => u.id === id);
    if(!user) return;
    
    document.getElementById('editUserId').value = user.id;
    document.getElementById('editFullname').value = user.full_name;
    document.getElementById('editEmail').value = user.email;
    document.getElementById('editPhone').value = user.phone_number;
    document.getElementById('editRole').value = user.role_id;
    
    openModal('editUserModal');
}
async function handleUpdateUser(e) {
    e.preventDefault();
    const id = document.getElementById('editUserId').value;
    const payload = {
        full_name: document.getElementById('editFullname').value,
        email: document.getElementById('editEmail').value,
        phone: document.getElementById('editPhone').value,
        role_id: document.getElementById('editRole').value
    };
    const res = await fetchAPI(`/api/admin/users/${id}`, { method: 'PUT', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(payload) });
    if(res) { showToast(res, 'success'); closeModal('editUserModal'); renderUsers(); }
}

// Delete Logic (Trigger Modal)
function deleteItem(url, refreshCallbackName) {
    // 1. Simpan target URL dan fungsi refresh yang akan dipanggil setelah delete sukses
    deleteTarget.url = url;
    deleteTarget.callback = refreshCallbackName; // Passing function reference

    // 2. Buka Modal
    document.getElementById('deleteModal').classList.add('active');
}

// Package & Schedule Handlers
async function handleCreatePackage(e) {
    e.preventDefault();
    const payload = {
        name: document.getElementById('pkgName').value, type: document.getElementById('pkgType').value,
        price: document.getElementById('pkgPrice').value, description: ''
    };
    const res = await fetchAPI('/api/admin/packages', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(payload) });
    if(res) { showToast('Package added', 'success'); closeModal('packageModal'); renderPackages(); }
}

async function handleCreateSchedule(e) {
    e.preventDefault();
    const payload = {
        day_of_week: document.getElementById('schDay').value, start_time: document.getElementById('schStart').value,
        end_time: document.getElementById('schEnd').value, activity_name: document.getElementById('schActivity').value,
        trainer_name: document.getElementById('schTrainer').value, capacity: document.getElementById('schCap').value
    };
    const res = await fetchAPI('/api/admin/schedules', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(payload) });
    if(res) { showToast('Schedule added', 'success'); closeModal('scheduleModal'); renderSchedules(); }
}

async function updateStatus(id, newStatus) {
    const res = await fetchAPI(`/api/admin/reservations/${id}`, { method: 'PATCH', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({ status: newStatus }) });
    if(res) { showToast(res, 'success'); renderReservations(); }
}

// --- COMMON UTILS ---
function openModal(id) { document.getElementById(id).classList.add('active'); }
function closeModal(id) { document.getElementById(id).classList.remove('active'); }

// SIDEBAR TOGGLE & NAVIGATION
function switchView(view) {
    document.querySelectorAll('.sidebar-menu a').forEach(el => el.classList.remove('active'));
    document.getElementById(`nav-${view}`).classList.add('active');
    
    if (view === 'dashboard') renderDashboard();
    if (view === 'users') renderUsers();
    if (view === 'packages') renderPackages();
    if (view === 'schedules') renderSchedules();
    if (view === 'reservations') renderReservations();
    if (view === 'monitoring') renderLogs();
}

// --- INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
    switchView('dashboard');
    
    // Sidebar Toggle Logic
    const toggleBtn = document.getElementById('sidebarToggle');
    const body = document.body;
    const isCollapsed = localStorage.getItem('sidebar-collapsed') === 'true';
    if (isCollapsed) body.classList.add('collapsed');

    if (toggleBtn) {
        toggleBtn.addEventListener('click', () => {
            body.classList.toggle('collapsed');
            localStorage.setItem('sidebar-collapsed', body.classList.contains('collapsed'));
        });
    }

    // Delete Confirmation Logic
    const btnConfirmDelete = document.getElementById('btnConfirmDelete');
    if (btnConfirmDelete) {
        btnConfirmDelete.addEventListener('click', async () => {
            if (!deleteTarget.url) return;

            // Efek Loading
            const originalText = btnConfirmDelete.innerHTML;
            btnConfirmDelete.innerHTML = 'Deleting...';
            btnConfirmDelete.disabled = true;

            try {
                const res = await fetchAPI(deleteTarget.url, { method: 'DELETE' });
                
                if (res) {
                    showToast('Item deleted successfully', 'success');
                    closeModal('deleteModal');
                    
                    // Panggil fungsi refresh yang disimpan
                    if (typeof deleteTarget.callback === 'function') {
                        deleteTarget.callback();
                    }
                }
            } catch (error) {
                showToast('Failed to delete item', 'error');
            } finally {
                // Reset Tombol
                btnConfirmDelete.innerHTML = originalText;
                btnConfirmDelete.disabled = false;
                deleteTarget.url = null;
            }
        });
    }
});
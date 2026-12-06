/* =========================================================
   AUTOCARE PRO - MASTER JAVASCRIPT FILE
   Handles: Workshop Hours, Auth, Cars, Services, Navigation
   (handleLogin is now handled by login.html inline script)
   ========================================================= */

// ============ GLOBAL STATE ============
let currentUser = null;
let activeCarId = null;


// ============ DEMO DATA (used by customer login) ============
const demoCars = [
    {
        id: 'car1',
        plate: 'ABC-1234',
        make: 'Toyota',
        model: 'Corolla',
        year: 2022,
        color: 'White',
        vin: '1HGBH41JXMN109186',
        engine: 'Petrol',
        trans: 'Automatic',
        km: 45230,
        nickname: 'My Daily Driver',
        services: [
            { id: 's1', type: 'Engine Oil Change', date: '2026-11-15', km: 45230, cost: 85, tech: 'Ahmed Khan', parts: 'Mobil 1 5W-30 Full Synthetic (4.5L) + OEM Filter', warranty: 6, next: 55230, notes: 'Regular maintenance' },
            { id: 's2', type: 'Brake Pad Replacement', date: '2026-10-28', km: 42100, cost: 220, tech: 'Ahmed Khan', parts: 'Bosch Ceramic Premium (Front Axle)', warranty: 12, next: 62100, notes: 'Front pads only' },
            { id: 's3', type: 'Air Filter Replacement', date: '2026-09-10', km: 38500, cost: 45, tech: 'Sara Riaz', parts: 'K&N High-Flow Performance Filter', warranty: 0, next: 48500, notes: '' },
            { id: 's4', type: 'General Tuning', date: '2026-08-05', km: 35000, cost: 150, tech: 'Ahmed Khan', parts: 'NGK Iridium Spark Plugs (4 pcs)', warranty: 6, next: 55000, notes: 'Throttle body cleaned' },
            { id: 's5', type: 'AC Service & Gas Refill', date: '2026-06-20', km: 30200, cost: 120, tech: 'Sara Riaz', parts: 'R134a Refrigerant (600g) + Cabin Filter', warranty: 3, next: 40200, notes: 'Compressor checked OK' }
        ]
    },
    {
        id: 'car2',
        plate: 'XYZ-5678',
        make: 'Honda',
        model: 'Civic',
        year: 2020,
        color: 'Black',
        vin: '',
        engine: 'Petrol',
        trans: 'CVT',
        km: 62500,
        nickname: 'Family Car',
        services: [
            { id: 's6', type: 'Engine Oil Change', date: '2026-10-05', km: 62500, cost: 75, tech: 'Ahmed Khan', parts: 'Castrol EDGE 5W-30', warranty: 6, next: 72500, notes: '' },
            { id: 's7', type: 'Tire Replacement', date: '2026-07-15', km: 58000, cost: 480, tech: 'Ahmed Khan', parts: 'Bridgestone Turanza (4 tires)', warranty: 24, next: 108000, notes: 'All 4 tires replaced' }
        ]
    }
];

// ============ WORKSHOP HOURS LOGIC ============
function checkWorkshopHours() {
    const now = new Date();
    const day = now.getDay();
    const hour = now.getHours();
    const isFriday = (day === 5);
    const isOpenHours = (hour >= 10 && hour < 21);
    const isOpen = !isFriday && isOpenHours;

    const statusBadge = document.getElementById('workshop-status');
    if (statusBadge) {
        if (isOpen) {
            statusBadge.innerHTML = '✅ Workshop is OPEN';
            statusBadge.className = 'hidden md:block px-4 py-2 rounded-full text-sm font-semibold bg-green-100 text-green-700';
        } else {
            statusBadge.innerHTML = '⚠️ Workshop is CLOSED';
            statusBadge.className = 'hidden md:block px-4 py-2 rounded-full text-sm font-semibold bg-red-100 text-red-700';
        }
    }

    const contactBtns = document.querySelectorAll('.contact-btn');
    contactBtns.forEach(btn => {
        if (isOpen) {
            btn.classList.remove('btn-disabled');
        } else {
            btn.classList.add('btn-disabled');
            btn.setAttribute('title', 'Workshop is closed. Open 10AM-9PM, Closed Fridays.');
        }
    });

    return isOpen;
}

// ============ AUTHENTICATION ============
// ⚠️ handleLogin() has been REMOVED from here.
// It's now defined in login.html's inline script to support both customer & admin tabs.

function logout() {
    if (!confirm('Are you sure you want to logout?')) return;
    localStorage.removeItem('autoCareAuth');
    localStorage.removeItem('autoCareData');
    window.location.href = 'index.html';
}

function requireAuth() {
    const isAuth = localStorage.getItem('autoCareAuth');
    if (!isAuth) {
        window.location.href = 'login.html';
        return false;
    }
    const saved = localStorage.getItem('autoCareData');
    currentUser = saved ? JSON.parse(saved) : { name: 'John', cars: [] };
    activeCarId = currentUser.cars[0]?.id || null;
    return true;
}

// ============ CAR MANAGEMENT ============
function saveData() {
    localStorage.setItem('autoCareData', JSON.stringify(currentUser));
}

function renderCarSwitcher() {
    const select = document.getElementById('car-select');
    const switcher = document.getElementById('car-switcher');
    if (!select || !switcher) return;

    if (currentUser.cars.length === 0) {
        switcher.classList.add('hidden');
        return;
    }
    switcher.classList.remove('hidden');
    switcher.classList.add('flex');
    select.innerHTML = currentUser.cars.map(car =>
        `<option value="${car.id}" ${car.id === activeCarId ? 'selected' : ''}>${car.plate} - ${car.make} ${car.model}</option>`
    ).join('');
}

function renderGarage() {
    const grid = document.getElementById('garage-grid');
    if (!grid) return;

    // If no cars exist
    if (currentUser.cars.length === 0) {
        grid.innerHTML = '<p class="text-center col-span-3 text-slate-500">No cars added yet.</p>';
        return;
    }

    grid.innerHTML = currentUser.cars.map(car => {
        // ✅ CHECK IF SELECTED: Apply blue border if activeCarId matches
        const isSelected = activeCarId === car.id;
        const borderClass = isSelected 
            ? 'border-blue-600 ring-2 ring-blue-100 bg-blue-50' 
            : 'border-slate-200 bg-white';

        return `
            <div onclick="selectCar('${car.id}')" class="cursor-pointer p-5 rounded-2xl border-2 ${borderClass} transition hover:shadow-md relative">
                <!-- Edit Button (Keep your existing edit button code here) -->
                <button onclick="event.stopPropagation(); openEditCarModal('${car.id}')" class="absolute top-3 right-3 bg-blue-600 text-white p-2 rounded-lg hover:bg-blue-700">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
                </button>

                <h3 class="font-bold text-lg text-slate-900">${car.make} ${car.model}</h3>
                <p class="text-blue-600 font-mono font-bold text-sm mt-1">${car.plate}</p>
                <p class="text-sm text-slate-500 mt-2">${car.year} • ${car.color} • ${car.km} km</p>
                <p class="text-xs text-slate-400 mt-2">${car.services.length} service records</p>
            </div>
        `;
    }).join('');
}

function renderServices() {
    const list = document.getElementById('history-list');
    const label = document.getElementById('current-car-label');
    if (!list) return;
    const car = currentUser.cars.find(c => c.id === activeCarId);

    if (!car) {
        if (label) label.textContent = 'No car selected';
        list.innerHTML = `<div class="bg-white border-2 border-dashed border-slate-200 rounded-2xl p-12 text-center"><p class="text-slate-500">Add a car to see service history</p></div>`;
        return;
    }
    if (label) label.textContent = `Showing records for: ${car.make} ${car.model} (${car.plate})`;

    if (car.services.length === 0) {
        list.innerHTML = `
            <div class="bg-white border-2 border-dashed border-slate-200 rounded-2xl p-12 text-center">
                <h3 class="text-lg font-bold text-slate-900 mb-2">No service records yet</h3>
                <p class="text-slate-500 mb-4">Add your first service record for this car</p>
                <button onclick="showAddServiceModal()" class="bg-blue-600 text-white px-5 py-2.5 rounded-full font-semibold hover:bg-blue-700 transition">Add Service Record</button>
            </div>`;
        return;
    }

    const sorted = [...car.services].sort((a, b) => new Date(b.date) - new Date(a.date));
    const colorMap = {
        'Engine Oil Change': 'border-blue-600 bg-blue-50',
        'Brake Pad Replacement': 'border-orange-500 bg-orange-50',
        'Air Filter Replacement': 'border-purple-500 bg-purple-50',
        'Oil Filter Replacement': 'border-indigo-500 bg-indigo-50',
        'General Tuning': 'border-cyan-500 bg-cyan-50',
        'AC Service & Gas Refill': 'border-green-500 bg-green-50',
        'Radiator Service': 'border-teal-500 bg-teal-50',
        'Tire Replacement': 'border-slate-500 bg-slate-50',
        'Wheel Alignment': 'border-gray-500 bg-gray-50',
        'Battery Replacement': 'border-yellow-500 bg-yellow-50',
        'Spark Plug Replacement': 'border-red-500 bg-red-50',
        'Timing Belt Replacement': 'border-pink-500 bg-pink-50',
        'Transmission Service': 'border-amber-500 bg-amber-50',
        'Body & Paint Work': 'border-rose-500 bg-rose-50',
        'Electrical Repair': 'border-lime-500 bg-lime-50',
        'Other': 'border-slate-500 bg-slate-50'
    };

    list.innerHTML = sorted.map(svc => {
        const colorClass = colorMap[svc.type] || 'border-slate-500 bg-slate-50';
        const dateFormatted = new Date(svc.date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
        return `
            <div class="history-card border-l-4 ${colorClass} p-5 rounded-r-xl relative">
              <!-- ✅ ADD THIS EDIT BUTTON RIGHT ABOVE THE DELETE BUTTON -->
<button onclick="showEditServiceModal('${car.id}', '${svc.id}')" class="absolute top-3 right-12 w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center hover:bg-blue-600 transition shadow-sm" title="Edit record">
    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
</button>
            <button onclick="deleteService('${svc.id}')" class="delete-btn absolute top-3 right-3 w-8 h-8 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 transition shadow-sm" title="Delete record">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6M1 7h22M9 7V4a1 1 0 011-1h4a1 1 0 011 1v3"></path></svg>
                </button>
                <div class="flex flex-col md:flex-row md:items-center md:justify-between mb-3 pr-10">
                    <div>
                        <h3 class="text-lg font-bold text-slate-900">${svc.type}</h3>
                        <p class="text-sm text-slate-500">${dateFormatted} • ${svc.km.toLocaleString()} km</p>
                    </div>
                    <span class="text-2xl font-bold text-slate-900 mt-2 md:mt-0">$${svc.cost}</span>
                </div>
                <div class="grid md:grid-cols-2 gap-2 text-sm">
                    ${svc.parts ? `<div class="flex items-start space-x-2"><span class="text-slate-700"><strong>Parts:</strong> ${svc.parts}</span></div>` : ''}
                    ${svc.tech ? `<div class="flex items-start space-x-2"><span class="text-slate-700"><strong>Technician:</strong> ${svc.tech}</span></div>` : ''}
                    ${svc.warranty ? `<div class="flex items-start space-x-2"><span class="text-slate-700"><strong>Warranty:</strong> ${svc.warranty} months</span></div>` : ''}
                    ${svc.next ? `<div class="flex items-start space-x-2"><span class="text-slate-700"><strong>Next Service:</strong> ${svc.next.toLocaleString()} km</span></div>` : ''}
                    ${svc.notes ? `<div class="flex items-start space-x-2 md:col-span-2"><span class="text-slate-700"><strong>Notes:</strong> ${svc.notes}</span></div>` : ''}
                </div>
            </div>`;
    }).join('');
}

function renderStats() {
    const car = currentUser.cars.find(c => c.id === activeCarId);
    const statServices = document.getElementById('stat-services');
    if (!statServices) return;
    if (!car) {
        document.getElementById('stat-services').textContent = '0';
        document.getElementById('stat-km').textContent = '0';
        document.getElementById('stat-spent').textContent = '$0';
        document.getElementById('stat-last').textContent = '---';
        return;
    }
    const totalSpent = car.services.reduce((sum, s) => sum + s.cost, 0);
    const lastService = car.services.length > 0
        ? new Date(Math.max(...car.services.map(s => new Date(s.date)))).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
        : '---';
    document.getElementById('stat-services').textContent = car.services.length;
    document.getElementById('stat-km').textContent = car.km.toLocaleString();
    document.getElementById('stat-spent').textContent = '$' + totalSpent.toLocaleString();
    document.getElementById('stat-last').textContent = lastService;
}

function selectCar(carId) {
    activeCarId = carId;
    renderCarSwitcher();
    renderGarage();
    renderServices();
    renderStats();
}

function switchCar() {
    activeCarId = document.getElementById('car-select').value;
    renderGarage();
    renderServices();
    renderStats();
}

function showAddCarModal() { document.getElementById('addCarModal').style.display = 'block'; }
// ✅ SHOW ADD SERVICE MODAL WITH CAR DROPDOWN
async function showAddServiceModal() {
    try {
        const user = await api.getMyCustomerData();
        const select = document.getElementById('add-svc-car');
        
        // Clear existing options
        select.innerHTML = '<option value="">-- Select a car --</option>';
        
        if (user.cars.length === 0) {
            alert('Please add a car to your garage first!');
            return;
        }

        // Populate dropdown with user's cars
        user.cars.forEach(car => {
            const option = document.createElement('option');
            option.value = car.id;
            option.textContent = `${car.make} ${car.model} (${car.plate})`;
            select.appendChild(option);
        });

        // Set default date to today
        document.getElementById('add-svc-date').value = new Date().toISOString().split('T')[0];
        
        // Show the modal
        document.getElementById('addServiceModal').classList.remove('hidden');
    } catch (err) {
        alert('Error loading cars: ' + err.message);
    }
}

// ✅ HANDLE ADD SERVICE FORM SUBMIT
async function handleAddServiceSubmit(e) {
    e.preventDefault();
    
    const carId = document.getElementById('add-svc-car').value;
    const type = document.getElementById('add-svc-type').value;
    
    if (!carId) {
        alert('Please select a car!');
        return;
    }

    const data = {
        type: type,
        date: document.getElementById('add-svc-date').value,
        km: parseInt(document.getElementById('add-svc-km').value),
        cost: parseFloat(document.getElementById('add-svc-cost').value),
        tech: document.getElementById('add-svc-tech').value,
        parts: document.getElementById('add-svc-parts').value,
        warranty: parseInt(document.getElementById('add-svc-warranty').value) || 0,
        next: parseInt(document.getElementById('add-svc-next').value) || 0,
        notes: document.getElementById('add-svc-notes').value
    };

    try {
        await api.addService(api.getCurrentUser().customerId, carId, data);
        alert('✅ Record added successfully!');
        document.getElementById('addServiceModal').classList.add('hidden');
        location.reload(); // Refresh to show new record
    } catch (err) {
        alert('❌ Error: ' + err.message);
    }
}
function closeModal(id) { document.getElementById(id).style.display = 'none'; }

function handleAddCar(e) {
    e.preventDefault();
    const newCar = {
        id: 'car' + Date.now(),
        plate: document.getElementById('car-plate').value.toUpperCase(),
        make: document.getElementById('car-make').value,
        model: document.getElementById('car-model').value,
        year: parseInt(document.getElementById('car-year').value),
        color: document.getElementById('car-color').value,
        vin: document.getElementById('car-vin').value.toUpperCase(),
        engine: document.getElementById('car-engine').value,
        trans: document.getElementById('car-trans').value,
        km: parseInt(document.getElementById('car-km').value) || 0,
        nickname: document.getElementById('car-nickname').value,
        services: []
    };
    currentUser.cars.push(newCar);
    activeCarId = newCar.id;
    saveData();
    renderCarSwitcher();
    renderGarage();
    renderServices();
    renderStats();
    closeModal('addCarModal');
    e.target.reset();
    alert('✅ Vehicle added successfully!');
}

function handleAddService(e) {
    e.preventDefault();
    const car = currentUser.cars.find(c => c.id === activeCarId);
    if (!car) return alert('Please select a car first');
    const newService = {
        id: 's' + Date.now(),
        type: document.getElementById('svc-type').value,
        date: document.getElementById('svc-date').value,
        km: parseInt(document.getElementById('svc-km').value),
        cost: parseFloat(document.getElementById('svc-cost').value),
        tech: document.getElementById('svc-tech').value,
        parts: document.getElementById('svc-parts').value,
        warranty: parseInt(document.getElementById('svc-warranty').value) || 0,
        next: parseInt(document.getElementById('svc-next').value) || 0,
        notes: document.getElementById('svc-notes').value
    };
    car.services.push(newService);
    car.km = newService.km;
    saveData();
    renderGarage();
    renderServices();
    renderStats();
    closeModal('addServiceModal');
    e.target.reset();
    alert('✅ Service record added!');
}

function deleteCar(carId) {
    const car = currentUser.cars.find(c => c.id === carId);
    if (!car) return;
    if (!confirm(`Remove ${car.make} ${car.model} (${car.plate})?\n\nThis deletes ALL service history. Cannot be undone.`)) return;
    currentUser.cars = currentUser.cars.filter(c => c.id !== carId);
    if (activeCarId === carId) activeCarId = currentUser.cars[0]?.id || null;
    saveData();
    renderCarSwitcher();
    renderGarage();
    renderServices();
    renderStats();
}

function deleteService(svcId) {
    if (!confirm('Delete this service record? Cannot be undone.')) return;
    const car = currentUser.cars.find(c => c.id === activeCarId);
    if (!car) return;
    car.services = car.services.filter(s => s.id !== svcId);
    saveData();
    renderGarage();
    renderServices();
    renderStats();
}

function filterHistory() {
    const query = document.getElementById('history-search').value.toLowerCase();
    document.querySelectorAll('.history-card').forEach(card => {
        card.style.display = card.innerText.toLowerCase().includes(query) ? 'block' : 'none';
    });
}

function filterTechnicians() {
    const query = document.getElementById('tech-search').value.toLowerCase();
    document.querySelectorAll('.tech-card').forEach(card => {
        card.style.display = card.innerText.toLowerCase().includes(query) ? 'flex' : 'none';
    });
}

// ============ HELPERS ============
function hashCode(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = ((hash << 5) - hash) + str.charCodeAt(i);
        hash |= 0;
    }
    return hash;
}

// ============ INIT ON PAGE LOAD ============
document.addEventListener('DOMContentLoaded', () => {
    checkWorkshopHours();
    setInterval(checkWorkshopHours, 60000);
});
// ✅ ADD THIS FUNCTION if you don't have it
function openEditCarModal(carId) {
    // 1. Find the car data
    const car = currentUser.cars.find(c => c.id === carId);
    if (!car) {
        alert('Car not found!');
        return;
    }

    // 2. Fill the form fields (Make sure IDs match your HTML modal inputs)
    document.getElementById('edit-car-id').value = car.id;
    document.getElementById('edit-car-plate').value = car.plate;
    document.getElementById('edit-car-make').value = car.make;
    document.getElementById('edit-car-model').value = car.model;
    document.getElementById('edit-car-year').value = car.year;
    document.getElementById('edit-car-color').value = car.color;
    document.getElementById('edit-car-km').value = car.km;

    // 3. Show the modal
    // Note: Use .classList.remove('hidden') if your modal uses Tailwind 'hidden' class
    // Note: Use .style.display = 'block' if your modal uses inline styles
    const modal = document.getElementById('editCarModal');
    if (modal) {
        modal.style.display = 'flex'; // or 'block' depending on your CSS
        modal.classList.remove('hidden');
    } else {
        alert('Edit Modal not found in HTML!');
    }
}
//   6 december updated code
function selectCar(carId) {
    activeCarId = carId; // Remember which car was clicked
    renderAll(); // Refresh the screen to show blue border and history
}
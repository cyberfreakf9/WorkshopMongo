require('dotenv').config();
// ✅ DEBUG: Print whether env vars are loaded
console.log('🔍 DEBUG - MONGODB_URI exists:', !!process.env.MONGODB_URI);
console.log('🔍 DEBUG - JWT_SECRET exists:', !!process.env.JWT_SECRET);
console.log('🔍 DEBUG - MONGODB_URI length:', process.env.MONGODB_URI ? process.env.MONGODB_URI.length : 0);
const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'mehran_autos_secret_key_2026';

// ============ MIDDLEWARE ============
app.use(express.json({ limit: '50mb' }));
// app.use(express.static('public'));
const path = require('path'); // Make sure this is at the top of your file
app.use(express.static(path.join(__dirname, 'public')));
// ============ MONGODB SCHEMAS ============
const ServiceSchema = new mongoose.Schema({
    id: String, type: String, otherType: String, date: String, km: Number,
    cost: Number, tech: String, parts: String, warranty: Number, next: Number, notes: String
}, { _id: false });

const CarSchema = new mongoose.Schema({
    id: String, plate: String, make: String, model: String, year: Number,
    color: String, engine: String, km: Number, services: [ServiceSchema]
}, { _id: false });

const UserSchema = new mongoose.Schema({
    id: String, username: String, password: String, role: String, name: String, 
    customerId: String, technicianId: String
});

const CustomerSchema = new mongoose.Schema({
    id: String, name: String, phone: String, whatsapp: String, email: String,
    address: String, registeredAt: String, cars: [CarSchema]
});

const TechnicianSchema = new mongoose.Schema({
    id: String, name: String, role: String, specialty: String, phone: String, email: String, username: String
});

const AppointmentSchema = new mongoose.Schema({
    id: String, name: String, phone: String, email: String, plate: String,
    date: String, time: String, service: String, description: String, 
    status: String, notifyMethods: [String], cost: Number, createdAt: String
});

const JobSchema = new mongoose.Schema({
    id: String, appointmentId: String, customer: String, plate: String, phone: String,
    service: String, techId: String, tech: String, status: String, cost: Number, 
    actualCost: Number, notes: String, partsUsed: String, createdAt: String, completedAt: String
});

const InventorySchema = new mongoose.Schema({
    id: String, name: String, category: String, stock: Number, price: Number, alert: Number
});

// ============ MONGODB MODELS ============
const User = mongoose.model('User', UserSchema);
const Customer = mongoose.model('Customer', CustomerSchema);
const Technician = mongoose.model('Technician', TechnicianSchema);
const Appointment = mongoose.model('Appointment', AppointmentSchema);
const Job = mongoose.model('Job', JobSchema);
const Inventory = mongoose.model('Inventory', InventorySchema);

// ============ AUTH MIDDLEWARE ============
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Access token required' });
    
    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ error: 'Invalid token' });
        req.user = user;
        next();
    });
}

function requireRole(...roles) {
    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ error: 'Insufficient permissions' });
        }
        next();
    };
}

// ============ SEED DATA (Runs on first deploy) ============
async function seedDatabase() {
    const userCount = await User.countDocuments();
    if (userCount === 0) {
        console.log('🌱 Seeding database with default users...');
        await User.create([
            { id: 'u1', username: 'admin', password: bcrypt.hashSync('admin', 10), role: 'admin', name: 'Administrator' },
            { id: 'u2', username: 'user', password: bcrypt.hashSync('user', 10), role: 'customer', name: 'John Smith', customerId: 'c1' },
            { id: 'u3', username: 'tech1', password: bcrypt.hashSync('tech1', 10), role: 'technician', name: 'Ahmed Khan', technicianId: 't1' }
        ]);
        await Customer.create({
            id: 'c1', name: 'John Smith', phone: '+923001234567', email: 'john@email.com',
            cars: [{ id: 'car1', plate: 'ABC-1234', make: 'Toyota', model: 'Corolla', year: 2022, km: 45230, services: [] }]
        });
        await Technician.create([
            { id: 't1', name: 'Ahmed Khan', role: 'Senior Mechanic', specialty: 'Engine & Mechanical', phone: '+923001234567', username: 'tech1' },
            { id: 't2', name: 'Sara Riaz', role: 'Lead Technician', specialty: 'AC & Radiator', phone: '+923009876543', username: 'tech2' }
        ]);
    }
}

// ============ AUTH ROUTES ============
app.post('/api/auth/login', async (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ error: 'Username and password required' });

    const user = await User.findOne({ username: username.toLowerCase() });
    if (!user || !bcrypt.compareSync(password, user.password)) {
        return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
        { id: user.id, username: user.username, role: user.role, name: user.name, customerId: user.customerId || null, technicianId: user.technicianId || null },
        JWT_SECRET, { expiresIn: '24h' }
    );

    res.json({ token, user: { id: user.id, username: user.username, role: user.role, name: user.name, customerId: user.customerId, technicianId: user.technicianId } });
});

app.post('/api/auth/register', async (req, res) => {
    const { username, password, name, phone, whatsapp, email, address, cars } = req.body;
    if (!username || !password || !name || !phone) return res.status(400).json({ error: 'Name, Phone, Username, and Password are required' });
    if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });

    const existingUser = await User.findOne({ username: username.toLowerCase() });
    if (existingUser) return res.status(400).json({ error: 'Username already taken' });

    const newUserId = 'u' + Date.now();
    const newCustId = 'c' + Date.now();

    await User.create({
        id: newUserId, username: username.toLowerCase(), password: bcrypt.hashSync(password, 10),
        role: 'customer', name: name, customerId: newCustId
    });

    await Customer.create({
        id: newCustId, name: name, phone: phone, whatsapp: whatsapp || phone, email: email || '',
        address: address || '', registeredAt: new Date().toISOString(),
        cars: (cars || []).map((plate, index) => ({
            id: 'car' + Date.now() + index, plate: plate.toUpperCase().trim(), make: 'Unknown', model: 'Unknown',
            year: new Date().getFullYear(), color: 'N/A', engine: 'Petrol', km: 0, services: []
        }))
    });

    res.json({ success: true, message: 'Registration successful!' });
});

app.put('/api/auth/change-password', authenticateToken, async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) return res.status(400).json({ error: 'Both passwords required' });
    if (newPassword.length < 4) return res.status(400).json({ error: 'Password must be at least 4 characters' });
    
    const user = await User.findById(req.user.id); // Using MongoDB _id via JWT if we stored it, but we stored custom id. Let's find by custom id.
    const dbUser = await User.findOne({ id: req.user.id });
    if (!dbUser) return res.status(404).json({ error: 'User not found' });
    if (!bcrypt.compareSync(currentPassword, dbUser.password)) return res.status(401).json({ error: 'Current password is incorrect' });
    
    dbUser.password = bcrypt.hashSync(newPassword, 10);
    await dbUser.save();
    res.json({ success: true, message: 'Password changed successfully' });
});

// ============ APPOINTMENTS ============
app.get('/api/appointments', authenticateToken, requireRole('admin', 'technician'), async (req, res) => {
    res.json(await Appointment.find());
});

app.post('/api/appointments', async (req, res) => {
    const newAppt = new Appointment({
        id: 'b' + Date.now(), ...req.body, status: 'pending', createdAt: new Date().toISOString()
    });
    await newAppt.save();
    res.status(201).json(newAppt);
});

app.put('/api/appointments/:id', authenticateToken, requireRole('admin', 'technician'), async (req, res) => {
    const appt = await Appointment.findOne({ id: req.params.id });
    if (!appt) return res.status(404).json({ error: 'Not found' });
    
    const oldStatus = appt.status;
    Object.assign(appt, req.body);
    
    if (req.body.status === 'completed' && oldStatus !== 'completed') {
        const jobs = await Job.find();
        const technicians = await Technician.find();
        const existingJob = jobs.find(j => j.appointmentId === req.params.id);
        
        if (!existingJob) {
            let techName = 'Admin', techId = null;
            if (req.user.role === 'technician') {
                const tech = technicians.find(t => t.id === req.user.technicianId);
                if (tech) { techName = tech.name; techId = tech.id; }
            }
            await Job.create({
                id: 'j' + Date.now(), appointmentId: req.params.id, customer: appt.name, plate: appt.plate,
                phone: appt.phone, service: appt.service, techId: techId, tech: techName, status: 'completed',
                cost: appt.cost || 0, notes: appt.description, completedAt: new Date().toISOString(), createdAt: new Date().toISOString()
            });
        }
        await Appointment.deleteOne({ id: req.params.id });
        return res.json({ success: true, message: 'Moved to Job History' });
    }

    if (req.body.status === 'confirmed' && oldStatus !== 'confirmed') {
        const jobs = await Job.find();
        const exists = jobs.find(j => j.appointmentId === req.params.id);
        if (!exists) {
            const technicians = await Technician.find();
            const tech = technicians.find(t => t.id === req.user.technicianId);
            await Job.create({
                id: 'j' + Date.now(), appointmentId: req.params.id, customer: appt.name, plate: appt.plate,
                phone: appt.phone, service: appt.service, techId: req.user.technicianId, tech: tech ? tech.name : 'Unknown',
                status: 'pending', cost: appt.cost || 0, notes: appt.description, createdAt: new Date().toISOString()
            });
        }
    }
    await appt.save();
    res.json(appt);
});

app.delete('/api/appointments/:id', authenticateToken, requireRole('admin'), async (req, res) => {
    await Appointment.deleteOne({ id: req.params.id });
    res.json({ success: true });
});

// ============ CUSTOMERS ============
app.get('/api/customers', authenticateToken, requireRole('admin'), async (req, res) => {
    res.json(await Customer.find());
});

app.get('/api/customers/plate/:plate', authenticateToken, requireRole('admin'), async (req, res) => {
    const plate = req.params.plate.toUpperCase();
    const customer = await Customer.findOne({ 'cars.plate': plate });
    if (!customer) return res.status(404).json({ error: 'Not found' });
    const car = customer.cars.find(c => c.plate.toUpperCase() === plate);
    res.json({ customer, car });
});

app.get('/api/customers/me', authenticateToken, requireRole('customer'), async (req, res) => {
    const customer = await Customer.findOne({ id: req.user.customerId });
    if (!customer) return res.status(404).json({ error: 'Not found' });
    res.json(customer);
});

app.post('/api/customers', authenticateToken, requireRole('admin'), async (req, res) => {
    const newCustomer = new Customer({ id: 'c' + Date.now(), ...req.body });
    await newCustomer.save();
    res.status(201).json(newCustomer);
});

app.put('/api/customers/:id', authenticateToken, requireRole('admin'), async (req, res) => {
    const customer = await Customer.findOneAndUpdate({ id: req.params.id }, req.body, { new: true });
    if (!customer) return res.status(404).json({ error: 'Not found' });
    res.json(customer);
});

app.delete('/api/customers/:id', authenticateToken, requireRole('admin'), async (req, res) => {
    await Customer.deleteOne({ id: req.params.id });
    await User.deleteOne({ customerId: req.params.id });
    res.json({ success: true });
});

// ============ CARS & SERVICES (Nested in Customer) ============
app.post('/api/customers/:customerId/cars', authenticateToken, async (req, res) => {
    const customer = await Customer.findOne({ id: req.params.customerId });
    if (!customer) return res.status(404).json({ error: 'Customer not found' });
    const newCar = { id: 'car' + Date.now(), ...req.body, services: [] };
    customer.cars.push(newCar);
    await customer.save();
    res.status(201).json(newCar);
});

app.put('/api/customers/:customerId/cars/:carId', authenticateToken, async (req, res) => {
    const customer = await Customer.findOne({ id: req.params.customerId });
    if (!customer) return res.status(404).json({ error: 'Customer not found' });
    const carIndex = customer.cars.findIndex(c => c.id === req.params.carId);
    if (carIndex === -1) return res.status(404).json({ error: 'Car not found' });
    const services = customer.cars[carIndex].services;
    customer.cars[carIndex] = { ...customer.cars[carIndex], ...req.body, services };
    await customer.save();
    res.json(customer.cars[carIndex]);
});

app.delete('/api/customers/:customerId/cars/:carId', authenticateToken, async (req, res) => {
    const customer = await Customer.findOne({ id: req.params.customerId });
    if (!customer) return res.status(404).json({ error: 'Not found' });
    customer.cars = customer.cars.filter(c => c.id !== req.params.carId);
    await customer.save();
    res.json({ success: true });
});

app.post('/api/customers/:customerId/cars/:carId/services', authenticateToken, async (req, res) => {
    const customer = await Customer.findOne({ id: req.params.customerId });
    if (!customer) return res.status(404).json({ error: 'Not found' });
    const car = customer.cars.find(c => c.id === req.params.carId);
    if (!car) return res.status(404).json({ error: 'Car not found' });
    const newService = { id: 's' + Date.now(), ...req.body };
    car.services.push(newService);
    car.km = req.body.km || car.km;
    await customer.save();
    res.status(201).json(newService);
});

app.put('/api/customers/:customerId/cars/:carId/services/:serviceId', authenticateToken, async (req, res) => {
    const customer = await Customer.findOne({ id: req.params.customerId });
    if (!customer) return res.status(404).json({ error: 'Not found' });
    const car = customer.cars.find(c => c.id === req.params.carId);
    if (!car) return res.status(404).json({ error: 'Car not found' });
    const serviceIndex = car.services.findIndex(s => s.id === req.params.serviceId);
    if (serviceIndex === -1) return res.status(404).json({ error: 'Service not found' });
    car.services[serviceIndex] = { ...car.services[serviceIndex], ...req.body };
    await customer.save();
    res.json(car.services[serviceIndex]);
});

app.delete('/api/customers/:customerId/cars/:carId/services/:serviceId', authenticateToken, async (req, res) => {
    const customer = await Customer.findOne({ id: req.params.customerId });
    if (!customer) return res.status(404).json({ error: 'Not found' });
    const car = customer.cars.find(c => c.id === req.params.carId);
    if (!car) return res.status(404).json({ error: 'Car not found' });
    car.services = car.services.filter(s => s.id !== req.params.serviceId);
    await customer.save();
    res.json({ success: true });
});

// ============ JOBS ============
app.get('/api/jobs', authenticateToken, requireRole('admin'), async (req, res) => {
    res.json(await Job.find());
});

app.get('/api/jobs/my', authenticateToken, requireRole('technician'), async (req, res) => {
    res.json(await Job.find({ techId: req.user.technicianId }));
});

app.post('/api/jobs', authenticateToken, requireRole('admin'), async (req, res) => {
    const technicians = await Technician.find();
    const tech = technicians.find(t => t.id === req.body.techId);
    const newJob = new Job({
        id: 'j' + Date.now(), ...req.body, tech: tech ? tech.name : 'Unassigned', status: 'pending', createdAt: new Date().toISOString()
    });
    await newJob.save();
    res.status(201).json(newJob);
});

app.put('/api/jobs/:id', authenticateToken, async (req, res) => {
    const job = await Job.findOne({ id: req.params.id });
    if (!job) return res.status(404).json({ error: 'Not found' });
    if (req.user.role === 'technician' && job.techId !== req.user.technicianId) return res.status(403).json({ error: 'Not authorized' });
    
    const oldStatus = job.status;
    Object.assign(job, req.body, { updatedAt: new Date().toISOString() });
    
    if (req.body.status === 'completed' && oldStatus !== 'completed') {
        job.completedAt = new Date().toISOString();
        job.actualCost = req.body.actualCost || job.cost;
        if (job.appointmentId) {
            await Appointment.deleteOne({ id: job.appointmentId });
        }
        
        // Add to customer history
        const customers = await Customer.find();
        let customer = customers.find(c => c.name.toLowerCase() === job.customer.toLowerCase());
        if (!customer) {
            customer = new Customer({ id: 'c' + Date.now(), name: job.customer, phone: job.phone || '', cars: [] });
            await customer.save();
        }
        let car = customer.cars.find(c => c.plate.toUpperCase() === job.plate.toUpperCase());
        if (!car) {
            car = { id: 'car' + Date.now(), plate: job.plate.toUpperCase(), make: 'Unknown', model: 'Unknown', year: new Date().getFullYear(), km: 0, services: [] };
            customer.cars.push(car);
        }
        car.services.push({
            id: 's' + Date.now(), type: job.service, date: job.completedAt.split('T')[0], km: job.km || car.km || 0,
            cost: job.actualCost || job.cost || 0, tech: job.tech, parts: job.partsUsed || '', warranty: 0, next: 0, notes: job.notes || 'Completed via appointment'
        });
        await customer.save();
    }
    await job.save();
    res.json(job);
});

app.delete('/api/jobs/:id', authenticateToken, async (req, res) => {
    const job = await Job.findOne({ id: req.params.id });
    if (!job) return res.status(404).json({ error: 'Not found' });
    if (req.user.role !== 'admin' && job.techId !== req.user.technicianId) return res.status(403).json({ error: 'Not authorized' });
    if (job.appointmentId) await Appointment.deleteOne({ id: job.appointmentId });
    await Job.deleteOne({ id: req.params.id });
    res.json({ success: true });
});

// ============ TECHNICIANS ============
app.get('/api/technicians', authenticateToken, requireRole('admin'), async (req, res) => {
    res.json(await Technician.find());
});

app.get('/api/technicians/public', async (req, res) => {
    const techs = await Technician.find();
    res.json(techs.map(t => ({ id: t.id, name: t.name, role: t.role, specialty: t.specialty, phone: t.phone })));
});

app.get('/api/technicians/me', authenticateToken, requireRole('technician'), async (req, res) => {
    const tech = await Technician.findOne({ id: req.user.technicianId });
    if (!tech) return res.status(404).json({ error: 'Not found' });
    res.json(tech);
});

app.post('/api/technicians', authenticateToken, requireRole('admin'), async (req, res) => {
    const users = await User.find();
    if (users.some(u => u.username === req.body.username)) return res.status(400).json({ error: 'Username already exists' });
    const newTech = new Technician({ id: 't' + Date.now(), ...req.body });
    await newTech.save();
    await User.create({
        id: 'u' + Date.now(), username: req.body.username, password: bcrypt.hashSync(req.body.password, 10),
        role: 'technician', name: req.body.name, technicianId: newTech.id
    });
    res.status(201).json(newTech);
});

app.put('/api/technicians/:id', authenticateToken, requireRole('admin'), async (req, res) => {
    const tech = await Technician.findOneAndUpdate({ id: req.params.id }, req.body, { new: true });
    if (!tech) return res.status(404).json({ error: 'Not found' });
    if (req.body.name) {
        await User.updateOne({ technicianId: req.params.id }, { name: req.body.name });
    }
    res.json(tech);
});

app.delete('/api/technicians/:id', authenticateToken, requireRole('admin'), async (req, res) => {
    await Technician.deleteOne({ id: req.params.id });
    await User.deleteOne({ technicianId: req.params.id });
    res.json({ success: true });
});

// ============ INVENTORY ============
app.get('/api/inventory', authenticateToken, requireRole('admin'), async (req, res) => {
    res.json(await Inventory.find());
});

app.post('/api/inventory', authenticateToken, requireRole('admin'), async (req, res) => {
    const newItem = new Inventory({ id: 'i' + Date.now(), ...req.body });
    await newItem.save();
    res.status(201).json(newItem);
});

app.put('/api/inventory/:id', authenticateToken, requireRole('admin'), async (req, res) => {
    const item = await Inventory.findOneAndUpdate({ id: req.params.id }, req.body, { new: true });
    if (!item) return res.status(404).json({ error: 'Not found' });
    res.json(item);
});

app.delete('/api/inventory/:id', authenticateToken, requireRole('admin'), async (req, res) => {
    await Inventory.deleteOne({ id: req.params.id });
    res.json({ success: true });
});

// ============ BACKUP (Simple JSON Export) ============
app.get('/api/backup', authenticateToken, requireRole('admin'), async (req, res) => {
    res.json({
        users: await User.find(), customers: await Customer.find(), appointments: await Appointment.find(),
        jobs: await Job.find(), technicians: await Technician.find(), inventory: await Inventory.find(),
        backupDate: new Date().toISOString()
    });
});

// ============ FALLBACK & START ============
// app.get('*', (req, res) => {
//     res.sendFile(require('path').join(__dirname, 'public', 'index.html'));
// });

mongoose.connect(process.env.MONGODB_URI)
    .then(async () => {
        console.log('✅ Connected to MongoDB Atlas');
        await seedDatabase();
        // ✅ Only listen locally — Vercel handles the server itself
        if (!process.env.VERCEL) {
            app.listen(PORT, () => {
                console.log('');
                console.log('╔════════════════════════════════════════════════════╗');
                console.log('║   🚗 Mehran Autos Server (MongoDB) - LOCAL         ║');
                console.log('║   ✅ http://localhost:' + PORT + '                        ║');
                console.log('║   🔑 admin/admin, user/user, tech1/tech1          ║');
                console.log('╚════════════════════════════════════════════════════╝');
                console.log('');
            });
        }
    })
    .catch(err => {
        console.error('❌ MongoDB Connection Error:', err.message);
    });

// ✅ Export the app so Vercel's serverless function can use it
module.exports = app;
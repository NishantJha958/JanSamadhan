const crypto = require('crypto');
const Official = require('../models/Official');
const Complaint = require('../models/Complaint');
const Citizen = require('../models/Citizen');

function hashPassword(password) {
    return crypto.createHash('sha256').update(password).digest('hex');
}

const OFFICIALS_DATA = [
    { username: 'admin@gov.in', password: 'Admin@123', govt_id: 'ADMIN001', name: 'System Administrator', department: 'General_Admin_Dept', email: 'admin@gov.in' },
    { username: 'water.official', password: 'Water@123', govt_id: 'WAT001', name: 'Water Supply Manager', department: 'Water_Supply_Dept', email: 'water@gov.in' },
    { username: 'roads.official', password: 'Roads@123', govt_id: 'RDS001', name: 'Public Works Manager', department: 'Public_Works_Dept', email: 'roads@gov.in' },
    { username: 'sanitation.official', password: 'Sanit@123', govt_id: 'SAN001', name: 'Sanitation Manager', department: 'Sanitation_Dept', email: 'sanitation@gov.in' },
    { username: 'power.official', password: 'Power@123', govt_id: 'PWR001', name: 'Power Dept Manager', department: 'Power_Dept', email: 'power@gov.in' },
    { username: 'health.official', password: 'Health@123', govt_id: 'HLT001', name: 'Health Dept Manager', department: 'Health_Dept', email: 'health@gov.in' },
];

const SAMPLE_CITIZENS = [
    { phone: '9876543210', name: 'Aarav Sharma', email: 'aarav.sharma@example.in', address: 'Connaught Place, New Delhi', govt_id_verified: true, govt_id_type: 'aadhaar', govt_id_masked: 'XXXX-XXXX-4812' },
    { phone: '9812345678', name: 'Priya Patel', email: 'priya.patel@example.in', address: 'Bandra West, Mumbai', govt_id_verified: true, govt_id_type: 'pan', govt_id_masked: 'XXXXX9234K' },
    { phone: '9823456789', name: 'Rajesh Kumar', email: 'rajesh.kumar@example.in', address: 'Indiranagar, Bengaluru', govt_id_verified: false },
];

const SAMPLE_COMPLAINTS = [
    {
        _id: 'GRV-20250225-1001',
        citizen_name: 'Aarav Sharma',
        citizen_email: 'aarav.sharma@example.in',
        citizen_phone: '9876543210',
        citizen_address: 'Barakhamba Road, Connaught Place, New Delhi',
        category: 'Power_Emergency',
        description: 'High voltage electrical wire snapped and fallen near School gate! Sparks flying on the road, high risk of electrocution.',
        description_original: 'High voltage electrical wire snapped and fallen near School gate! Sparks flying on the road, high risk of electrocution.',
        description_translated: 'High voltage electrical wire snapped and fallen near School gate! Sparks flying on the road, high risk of electrocution.',
        citizen_language: 'en',
        latitude: 28.6315,
        longitude: 77.2167,
        location_address: 'Barakhamba Road, Connaught Place, Central Delhi',
        priority: 1,
        department: 'Power_Dept',
        assigned_to: 'Power_Dept_Manager',
        status: 'In Progress',
        sla_hours: 2,
        sla_deadline: new Date(Date.now() + 1 * 3600 * 1000), // 1 hour left - URGENT
        upvotes: 14,
        ai_analysis: {
            priority: 1,
            sentiment: 'negative',
            detected_department: 'Power_Dept',
            suggested_action: 'Emergency grid isolation required immediately. Deploy rapid electrical response team.'
        }
    },
    {
        _id: 'GRV-20250225-1002',
        citizen_name: 'Priya Patel',
        citizen_email: 'priya.patel@example.in',
        citizen_phone: '9812345678',
        citizen_address: 'Hill Road, Bandra West, Mumbai',
        category: 'Water_Supply',
        description: 'Main potable water supply pipe ruptured near market crossing. Clean drinking water gushing onto road for 6 hours.',
        description_original: 'मार्केट क्रॉसिंग के पास मुख्य पेयजल पाइप फट गया है। 6 घंटे से साफ पानी सड़क पर बह रहा है।',
        description_translated: 'Main potable water supply pipe ruptured near market crossing. Clean drinking water gushing onto road for 6 hours.',
        citizen_language: 'hi',
        latitude: 19.0596,
        longitude: 72.8295,
        location_address: 'Hill Road, Bandra West, Mumbai, Maharashtra',
        priority: 2,
        department: 'Water_Supply_Dept',
        assigned_to: 'Water_Supply_Dept_Manager',
        status: 'Pending',
        sla_hours: 4,
        sla_deadline: new Date(Date.now() + 3 * 3600 * 1000),
        upvotes: 8,
        ai_analysis: {
            priority: 2,
            sentiment: 'negative',
            detected_department: 'Water_Supply_Dept',
            suggested_action: 'Close isolation valve #4B and dispatch pipeline welding repair team with excavator.'
        }
    },
    {
        _id: 'GRV-20250225-1003',
        citizen_name: 'Rajesh Kumar',
        citizen_email: 'rajesh.kumar@example.in',
        citizen_phone: '9823456789',
        citizen_address: '100 Feet Road, Indiranagar, Bengaluru',
        category: 'Roads_Infrastructure',
        description: 'Dangerous 3-foot wide pothole right at the curve of 100 Feet Road. Two motorcyclists slipped this morning.',
        description_original: 'Dangerous 3-foot wide pothole right at the curve of 100 Feet Road. Two motorcyclists slipped this morning.',
        description_translated: 'Dangerous 3-foot wide pothole right at the curve of 100 Feet Road. Two motorcyclists slipped this morning.',
        citizen_language: 'en',
        latitude: 12.9784,
        longitude: 77.6408,
        location_address: '100 Feet Road, HAL 2nd Stage, Indiranagar, Bengaluru',
        priority: 3,
        department: 'Public_Works_Dept',
        assigned_to: 'Public_Works_Dept_Manager',
        status: 'In Progress',
        sla_hours: 8,
        sla_deadline: new Date(Date.now() + 6 * 3600 * 1000),
        upvotes: 22,
        ai_analysis: {
            priority: 3,
            sentiment: 'negative',
            detected_department: 'Public_Works_Dept',
            suggested_action: 'Cold mix asphalt patch repair within 8 hours. Install temporary warning barricades immediately.'
        }
    },
    {
        _id: 'GRV-20250225-1004',
        citizen_name: 'Aarav Sharma',
        citizen_email: 'aarav.sharma@example.in',
        citizen_phone: '9876543210',
        citizen_address: 'Sector 14, Gurugram',
        category: 'Sanitation',
        description: 'Municipal garbage dump overflowing for 4 consecutive days. Stray dogs scattering waste, severe foul stench.',
        description_original: 'कचरा डिपो पिछले 4 दिनों से ओवरफ्लो हो रहा है। आवारा कुत्ते कचरा फैला रहे हैं और भारी बदबू आ रही है।',
        description_translated: 'Municipal garbage dump overflowing for 4 consecutive days. Stray dogs scattering waste, severe foul stench.',
        citizen_language: 'hi',
        latitude: 28.4732,
        longitude: 77.0425,
        location_address: 'Sector 14 Market Road, Gurugram, Haryana',
        priority: 4,
        department: 'Sanitation_Dept',
        assigned_to: 'Sanitation_Dept_Manager',
        status: 'Pending',
        sla_hours: 12,
        sla_deadline: new Date(Date.now() + 9 * 3600 * 1000),
        upvotes: 5,
        ai_analysis: {
            priority: 4,
            sentiment: 'negative',
            detected_department: 'Sanitation_Dept',
            suggested_action: 'Dispatch compactor truck for clearance and schedule disinfectant spray.'
        }
    },
    {
        _id: 'GRV-20250225-1005',
        citizen_name: 'Priya Patel',
        citizen_email: 'priya.patel@example.in',
        citizen_phone: '9812345678',
        citizen_address: 'Andheri East, Mumbai',
        category: 'Street_Lights',
        description: 'Street lights not functional along 500m stretch of MIDC Central Road. Complete darkness at night.',
        description_original: 'Street lights not functional along 500m stretch of MIDC Central Road. Complete darkness at night.',
        description_translated: 'Street lights not functional along 500m stretch of MIDC Central Road. Complete darkness at night.',
        citizen_language: 'en',
        latitude: 19.1136,
        longitude: 72.8697,
        location_address: 'MIDC Central Road, Andheri East, Mumbai',
        priority: 5,
        department: 'Power_Dept',
        assigned_to: 'Power_Dept_Manager',
        status: 'Resolved',
        sla_hours: 24,
        sla_deadline: new Date(Date.now() - 2 * 3600 * 1000),
        resolved_at: new Date(Date.now() - 1 * 3600 * 1000),
        resolution_summary: 'Replaced faulty 100A main switch and 4 damaged LED fixtures. Entire stretch tested and fully illuminated.',
        citizen_feedback_rating: 5,
        citizen_feedback_comments: 'Excellent quick response by the municipal electrical squad! Area is bright again.',
        upvotes: 11,
        ai_analysis: {
            priority: 5,
            sentiment: 'neutral',
            detected_department: 'Power_Dept',
            suggested_action: 'Inspect phase line junction box and replace blown fuses or LED drivers.'
        }
    }
];

async function seedDatabase() {
    try {
        console.log('🌱 Seeding initial officials and sample data...');

        // 1. Seed Officials
        for (const off of OFFICIALS_DATA) {
            const exists = await Official.findOne({ username: off.username });
            if (!exists) {
                await Official.create({
                    username: off.username,
                    password_hash: hashPassword(off.password),
                    govt_id: off.govt_id,
                    name: off.name,
                    department: off.department,
                    email: off.email,
                });
                console.log(`  ✅ Created Official: ${off.username} (${off.department})`);
            }
        }

        // 2. Seed Citizens
        for (const cit of SAMPLE_CITIZENS) {
            const exists = await Citizen.findOne({ phone: cit.phone });
            if (!exists) {
                await Citizen.create(cit);
                console.log(`  ✅ Created Citizen: ${cit.name} (${cit.phone})`);
            }
        }

        // 3. Seed Complaints
        const complaintCount = await Complaint.countDocuments();
        if (complaintCount === 0) {
            for (const cmp of SAMPLE_COMPLAINTS) {
                await Complaint.create(cmp);
                console.log(`  ✅ Created Grievance: ${cmp._id} - ${cmp.category} (P${cmp.priority})`);
            }
        }

        console.log('✨ Database seeding complete! Ready for demo & production.');
    } catch (err) {
        console.error('❌ Database seeding error:', err.message);
    }
}

module.exports = seedDatabase;

// Run directly if executed as script
if (require.main === module) {
    const mongoose = require('mongoose');
    const path = require('path');
    require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
    
    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/jan-samadhaan';
    console.log('Connecting to:', uri.split('@').pop() || uri);
    mongoose.connect(uri)
        .then(async () => {
            await seedDatabase();
            console.log('✅ Seeding to MongoDB Atlas complete!');
            await mongoose.disconnect();
            process.exit(0);
        })
        .catch(err => {
            console.error('❌ Connection error:', err.message);
            process.exit(1);
        });
}

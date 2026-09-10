const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Complaint = require('../models/Complaint');
const ComplaintTransfer = require('../models/ComplaintTransfer');
const Official = require('../models/Official');
const { analyzeWithAI, routeComplaint, getSlaHours, getSlaDeadline } = require('../services/ai.service');
const { sendEmailAsync, getComplaintSubmittedTemplate, getStatusUpdateTemplate } = require('../services/email.service');
const { checkSlaStatus } = require('../services/sla.service');
const { checkDuplicateComplaints } = require('../services/location.service');

// Multer storage setup
const uploadsDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadsDir),
    filename: (req, file, cb) => {
        const cleanName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
        cb(null, `${Date.now()}_${cleanName}`);
    },
});
const upload = multer({
    storage,
    limits: { fileSize: 50 * 1024 * 1024 } // 50 MB
});

function generateTrackingId() {
    const now = new Date();
    const date = now.toISOString().slice(0, 10).replace(/-/g, '');
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `GRV-${date}-${rand}`;
}

// ── Check Duplicates ─────────────────────────────────────────────────────────
router.post('/check_duplicates', async (req, res) => {
    try {
        const { latitude, longitude, category, radius = 50 } = req.body;
        if (!latitude || !longitude) {
            return res.status(400).json({ success: false, message: 'Coordinates (latitude, longitude) required' });
        }
        const nearby = await checkDuplicateComplaints(parseFloat(latitude), parseFloat(longitude), category, parseInt(radius));
        res.json({
            success: true,
            duplicates_found: nearby.length > 0,
            count: nearby.length,
            nearby_complaints: nearby.slice(0, 6),
            radius_checked_meters: radius,
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// ── Upvote Existing Grievance ────────────────────────────────────────────────
router.post('/complaint/:id/upvote', async (req, res) => {
    try {
        const complaint = await Complaint.findById(req.params.id);
        if (!complaint) return res.status(404).json({ success: false, message: 'Complaint not found' });

        complaint.upvotes = (complaint.upvotes || 0) + 1;
        await complaint.save();

        res.json({ success: true, message: 'Grievance endorsed!', upvotes: complaint.upvotes });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// ── Submit Grievance ─────────────────────────────────────────────────────────
router.post('/submit_complaint', upload.single('media_upload'), async (req, res) => {
    try {
        const d = req.body;
        const category = d.category || '';
        const description = d.description || '';
        const citizenLang = d.citizen_language || 'en';

        if (!description.trim()) {
            return res.status(400).json({ success: false, message: 'Please provide a description of the grievance' });
        }

        const lat = d.latitude ? parseFloat(d.latitude) : null;
        const lon = d.longitude ? parseFloat(d.longitude) : null;
        const loc_addr = d.location_address || d.citizen_address || '';

        // Run AI Analysis (Gemini AI + Local NLP Fallback)
        const ai = await analyzeWithAI(description, category);
        const priority = ai.priority || 5;

        let department = category ? routeComplaint(category) : (ai.detected_department || 'General_Admin_Dept');
        if (ai.detected_department && (!category || category === 'Auto-Detected')) {
            department = ai.detected_department;
        }

        const sla_hours = getSlaHours(priority);
        const sla_deadline = getSlaDeadline(priority);
        const tracking_id = generateTrackingId();

        let media_path = null;
        if (req.file) {
            media_path = req.file.filename;
        }

        const complaint = await Complaint.create({
            _id: tracking_id,
            citizen_name: d.citizen_name || 'Anonymous Citizen',
            citizen_email: d.citizen_email || '',
            citizen_phone: d.citizen_phone || '',
            citizen_address: d.citizen_address || '',
            latitude: lat,
            longitude: lon,
            location_address: loc_addr,
            category: category || 'General Civic Issue',
            description,
            description_original: description,
            description_translated: description,
            citizen_language: citizenLang,
            media_path,
            priority,
            department,
            assigned_to: `${department}_Manager`,
            sla_hours,
            sla_deadline,
            ai_analysis: ai,
            upvotes: 1,
        });

        // Email Citizen
        if (d.citizen_email) {
            const emailData = {
                citizen_name: d.citizen_name || 'Citizen',
                tracking_id,
                category: category || 'Auto-Detected',
                priority,
                department,
                sla_deadline: sla_deadline.toLocaleString('en-IN'),
                latitude: lat,
                longitude: lon,
            };
            sendEmailAsync(
                d.citizen_email,
                `🇮🇳 Grievance Registered - ${tracking_id}`,
                getComplaintSubmittedTemplate(emailData)
            );
        }

        // Notify Department Head
        const deptOfficial = await Official.findOne({ department });
        if (deptOfficial?.email) {
            sendEmailAsync(
                deptOfficial.email,
                `🔔 [P-${priority}] New Grievance: ${tracking_id} - ${category}`,
                getComplaintSubmittedTemplate({
                    citizen_name: d.citizen_name || 'Citizen',
                    tracking_id,
                    category,
                    priority,
                    department,
                    sla_deadline: sla_deadline.toLocaleString('en-IN'),
                    latitude: lat,
                    longitude: lon,
                })
            );
        }

        res.json({
            success: true,
            tracking_id,
            priority,
            department,
            sla_hours,
            sla_deadline: sla_deadline.toLocaleString('en-IN'),
            ai_sentiment: ai.sentiment || 'Neutral',
            ai_action_plan: ai.suggested_action || '',
            ai_engine: ai.engine || 'Jan Samadhaan AI',
            translation_done: citizenLang !== 'en',
            detected_language: citizenLang,
        });
    } catch (err) {
        console.error('Submit complaint error:', err);
        res.status(500).json({ success: false, message: err.message });
    }
});

// ── Public Civic Map Feed ────────────────────────────────────────────────────
router.get('/public/map-complaints', async (req, res) => {
    try {
        const complaints = await Complaint.find({
            latitude: { $exists: true, $ne: null },
            longitude: { $exists: true, $ne: null },
        })
            .select('_id category description latitude longitude priority status department location_address upvotes created_at')
            .sort({ created_at: -1 })
            .limit(100)
            .lean();

        const results = complaints.map(c => ({
            ...c,
            escalation_level: checkSlaStatus(c),
        }));

        res.json({ success: true, count: results.length, complaints: results });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// ── Get All Complaints (Official & Filtering) ─────────────────────────────────
router.get('/complaints', async (req, res) => {
    try {
        const { department, status, priority } = req.query;
        const query = {};
        if (department && department !== 'All') query.department = department;
        if (status && status !== 'All') query.status = status;
        if (priority && priority !== 'All') query.priority = Number(priority);

        const complaints = await Complaint.find(query).sort({ created_at: -1 }).lean();
        const results = complaints.map(c => ({
            ...c,
            escalation_level: checkSlaStatus(c),
            description_display: c.description_translated || c.description || '',
            description_original: c.description_original || c.description || '',
        }));

        res.json({ success: true, count: results.length, complaints: results });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// ── Export Complaints to CSV ─────────────────────────────────────────────────
router.get('/complaints/export/csv', async (req, res) => {
    try {
        const { department } = req.query;
        const query = (department && department !== 'All') ? { department } : {};
        const complaints = await Complaint.find(query).sort({ created_at: -1 }).lean();

        const headers = ['Tracking ID', 'Citizen Name', 'Phone', 'Category', 'Department', 'Priority', 'Status', 'SLA Deadline', 'Created At', 'Resolved At', 'Rating'];
        const rows = complaints.map(c => [
            c._id,
            `"${(c.citizen_name || '').replace(/"/g, '""')}"`,
            c.citizen_phone || '',
            `"${(c.category || '').replace(/"/g, '""')}"`,
            c.department || '',
            `P${c.priority}`,
            c.status,
            c.sla_deadline ? new Date(c.sla_deadline).toISOString() : '',
            c.created_at ? new Date(c.created_at).toISOString() : '',
            c.resolved_at ? new Date(c.resolved_at).toISOString() : '',
            c.citizen_feedback_rating || 'N/A'
        ]);

        const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="jan_samadhaan_export_${Date.now()}.csv"`);
        res.status(200).send(csvContent);
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// ── Single Complaint Details ─────────────────────────────────────────────────
router.get('/complaint/:id', async (req, res) => {
    try {
        const complaint = await Complaint.findById(req.params.id).lean();
        if (!complaint) return res.status(404).json({ success: false, message: 'Grievance not found' });

        const transfers = await ComplaintTransfer.find({ complaint_id: req.params.id }).sort({ transferred_at: -1 });

        res.json({
            success: true,
            complaint: {
                ...complaint,
                escalation_level: checkSlaStatus(complaint),
                transfers,
            }
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// ── Update Grievance Status (Official) ───────────────────────────────────────
router.post('/complaint/:id/update', upload.single('resolution_proof'), async (req, res) => {
    try {
        const { id } = req.params;
        const { status, resolution_summary, forward_dept, rejection_reason, transferred_by = 'Official', transfer_reason = '' } = req.body;

        const complaint = await Complaint.findById(id);
        if (!complaint) return res.status(404).json({ success: false, message: 'Grievance not found' });

        const oldStatus = complaint.status;
        complaint.status = status;

        if (resolution_summary) {
            complaint.resolution_summary = resolution_summary;
        }

        if (req.file) {
            complaint.resolution_proof = req.file.filename;
        }

        // Handle Department Forwarding
        if (status === 'Forwarded' && forward_dept) {
            const old_dept = complaint.department;
            complaint.department = forward_dept;
            complaint.assigned_to = `${forward_dept}_Manager`;
            complaint.transfer_count = (complaint.transfer_count || 0) + 1;

            await ComplaintTransfer.create({
                complaint_id: id,
                from_department: old_dept,
                to_department: forward_dept,
                transferred_by,
                transfer_reason: transfer_reason || 'Rerouted based on jurisdictional review',
                transferred_at: new Date(),
            });
        }

        if (status === 'Rejected' && rejection_reason) {
            complaint.rejection_reason = rejection_reason;
        }

        if (status === 'Resolved') {
            complaint.resolved_at = new Date();
        }

        await complaint.save();

        // Notify Citizen on Status Change
        if (complaint.citizen_email && oldStatus !== status) {
            sendEmailAsync(
                complaint.citizen_email,
                `🔔 Update on Grievance ${id} — Status: ${status}`,
                getStatusUpdateTemplate(complaint, status)
            );
        }

        res.json({ success: true, message: `Grievance updated to "${status}" successfully` });
    } catch (err) {
        console.error('Update complaint error:', err);
        res.status(500).json({ success: false, message: err.message });
    }
});

// ── Citizen Feedback ─────────────────────────────────────────────────────────
router.post('/complaint/:id/feedback', async (req, res) => {
    try {
        const { rating, comment } = req.body;
        if (!rating || rating < 1 || rating > 5) {
            return res.status(400).json({ success: false, message: 'Rating must be between 1 and 5' });
        }

        await Complaint.findByIdAndUpdate(req.params.id, {
            citizen_feedback_rating: rating,
            citizen_feedback_comments: comment || '',
        });

        res.json({ success: true, message: 'Thank you for your rating and feedback!' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// ── Transfer History ─────────────────────────────────────────────────────────
router.get('/complaint/:id/transfers', async (req, res) => {
    try {
        const transfers = await ComplaintTransfer.find({ complaint_id: req.params.id }).sort({ transferred_at: -1 });
        res.json({ success: true, transfers });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// ── Serve Uploaded Proof / Media ─────────────────────────────────────────────
router.get('/uploads/:filename', (req, res) => {
    const filePath = path.join(uploadsDir, req.params.filename);
    if (fs.existsSync(filePath)) {
        res.sendFile(filePath);
    } else {
        res.status(404).json({ success: false, message: 'File not found' });
    }
});

module.exports = router;

const axios = require('axios');

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
// Supports Gemini 1.5 Flash and 2.0 Flash
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-1.5-flash';
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

const SLA_TIMES = { 1: 2, 2: 4, 3: 8, 4: 12, 5: 24, 6: 48, 7: 72, 8: 96, 9: 120, 10: 168 };

const DEPARTMENT_ROUTES = {
    Water_Supply: 'Water_Supply_Dept',
    Water_Emergency: 'Water_Supply_Dept',
    Roads_Infrastructure: 'Public_Works_Dept',
    Sanitation: 'Sanitation_Dept',
    Power: 'Power_Dept',
    Power_Emergency: 'Power_Dept',
    Street_Lights: 'Power_Dept',
    Health: 'Health_Dept',
    Health_Services: 'Health_Dept',
    Safety_Emergency: 'General_Admin_Dept',
    Animals: 'Sanitation_Dept',
    Drainage: 'Water_Supply_Dept',
};

function routeComplaint(category) {
    return DEPARTMENT_ROUTES[category] || 'General_Admin_Dept';
}

/**
 * Enterprise-grade Local NLP & Heuristic Classifier
 * Full bilingual support (English + Hindi Devanagari & Hinglish transliteration)
 */
function localNlpAnalysis(desc, cat) {
    const text = (desc || '').toLowerCase();
    let detected_dept = null;
    let priority = 5;
    let sentiment = 'neutral';
    let suggested_action = 'Review grievance details and assign inspection team.';

    // 1. Department Detection
    if (/electricity|power|transformer|current|voltage|wire|sparks|blackout|shock|pole|bijli|vidyut|tarein|बिजली|विद्युत|तार|ट्रांसफार्मर|करंट/.test(text)) {
        detected_dept = 'Power_Dept';
        suggested_action = 'Deploy electrical lineman crew with diagnostic meters and insulated safety gear.';
    } else if (/water|pipe|rupture|leak|sewage|drainage|gutter|overflow|potable|drinking|paani|ganda paani|naali|पानी|नाली|गंदा पानी|सीवेज|पाइप|जल/.test(text)) {
        detected_dept = 'Water_Supply_Dept';
        suggested_action = 'Locate isolation valve, inspect pipeline joint, and deploy suction tanker if sewage overflowed.';
    } else if (/road|pothole|bridge|flyover|footpath|divider|asphalt|tar|crater|sadak|gaddha|pul|सड़क|गड्ढा|पुल|फुटपाथ/.test(text)) {
        detected_dept = 'Public_Works_Dept';
        suggested_action = 'Erect safety warning cones immediately and schedule hot/cold mix asphalt patch team.';
    } else if (/garbage|trash|waste|cleaning|sanitation|dump|smell|stench|dead animal|carcass|kachra|badboo|safai|कचरा|दुर्गंध|सफाई|कूड़ा/.test(text)) {
        detected_dept = 'Sanitation_Dept';
        suggested_action = 'Dispatch municipal waste compactor and apply lime/disinfectant powder across cleared perimeter.';
    } else if (/hospital|clinic|doctor|medical|health|dispensary|ambulance|fever|dengue|infection|dawai|ilaaj|अस्पताल|दवा|इलाज|डॉक्टर|स्वास्थ्य/.test(text)) {
        detected_dept = 'Health_Dept';
        suggested_action = 'Alert Chief Medical Officer desk and dispatch community health inspector for on-site audit.';
    }

    if (!detected_dept && cat) {
        detected_dept = routeComplaint(cat);
    }

    // 2. Priority & Emergency Scoring
    // P1 (2 hours SLA) - Immediate threat to life or major safety hazard
    if (['Power_Emergency', 'Safety_Emergency'].includes(cat) ||
        /snapped wire|live wire|electrocution|blast|explosion|gas leak|fire|building collapse|bridge collapse|sparks flying|death|killed|खतरा|जान का खतरा|आग|धमाका|तार टूटा/.test(text)) {
        priority = 1;
        sentiment = 'negative';
        suggested_action = '🚨 URGENT P1: Immediate field hazard isolation required within 2 hours. Notify ward supervisor.';
    }
    // P2 (4 hours SLA) - Critical civic disruption
    else if (['Water_Emergency'].includes(cat) ||
        /ruptured|burst|gushing|flooding homes|sewage overflow|contamination|deep crater|भारी जलभराव|पाइप फट/.test(text)) {
        priority = 2;
        sentiment = 'negative';
    }
    // P3 (8 hours SLA) - High impact
    else if (/accident|injury|slipped|hospital equipment|dark junction|stray dog bite|चोट|दुर्घटना|कुत्ता काटा/.test(text)) {
        priority = 3;
        sentiment = 'negative';
    }
    // P4 - P5 (12-24 hours SLA) - Standard operational issues
    else if (/overflowing|no collection|flickering|dim light|choked drain|जाम|बंद है/.test(text)) {
        priority = 4;
        sentiment = 'negative';
    }
    // P6 - P7 (48-72 hours SLA) - Routine maintenance
    else if (/maintenance|repair needed|speed breaker|tree trimming|झाड़ू|सफाई कराएं/.test(text)) {
        priority = 6;
        sentiment = 'neutral';
    }
    // P8 - P10 (4-7 days SLA) - Suggestions & low priority
    else if (/suggestion|planning|future|park bench|beautification|sujhav|सुझाव|सौंदर्य/.test(text)) {
        priority = 8;
        sentiment = 'positive';
        suggested_action = 'Catalog for ward development review in upcoming municipal planning cycle.';
    }

    return {
        priority,
        sentiment,
        detected_department: detected_dept || 'General_Admin_Dept',
        suggested_action,
        engine: 'Local Heuristic NLP Engine v2',
    };
}

/**
 * Intelligent Triaging Engine
 * Attempts Google Gemini API first; falls back to comprehensive Local NLP Engine
 */
async function analyzeWithAI(desc, cat) {
    // If no key or placeholder key, use Local NLP directly
    if (!GEMINI_API_KEY || GEMINI_API_KEY.includes('AIzaSyALINeVUdTjDL1pvN80dIfke2dJbVjVylM')) {
        return localNlpAnalysis(desc, cat);
    }

    try {
        const prompt = `You are the automated AI grievance triage system for Bharat E-Grievance System (Jan Samadhaan).
Analyze this citizen grievance and return a JSON object with these exact keys:
- "priority": integer between 1 and 10 (1 = highest emergency like live wire/gas leak/life danger with 2hr SLA, 10 = lowest minor query)
- "sentiment": string ("negative", "neutral", or "positive")
- "detected_department": exactly one of "Power_Dept", "Water_Supply_Dept", "Public_Works_Dept", "Sanitation_Dept", "Health_Dept", "General_Admin_Dept"
- "suggested_action": concise 1-2 sentence official operational plan for the municipal team

Citizen Grievance Description: "${desc}"
Citizen Selected Category: "${cat}"`;

        const response = await axios.post(
            `${GEMINI_API_URL}?key=${GEMINI_API_KEY}`,
            {
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: {
                    responseMimeType: 'application/json',
                    temperature: 0.1,
                    maxOutputTokens: 1000,
                },
            },
            { timeout: 8000 }
        );

        const rawContent = response.data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '{}';
        const parsed = JSON.parse(rawContent);

        let pri = parseInt(parsed.priority, 10);
        if (isNaN(pri) || pri < 1 || pri > 10) pri = 5;

        const validDepts = ['Power_Dept', 'Water_Supply_Dept', 'Public_Works_Dept', 'Sanitation_Dept', 'Health_Dept', 'General_Admin_Dept'];
        const dept = validDepts.includes(parsed.detected_department) ? parsed.detected_department : routeComplaint(cat);

        return {
            priority: pri,
            sentiment: parsed.sentiment || 'neutral',
            detected_department: dept,
            suggested_action: parsed.suggested_action || 'Inspect incident site and initiate corrective action.',
            engine: `Google Gemini (${GEMINI_MODEL})`,
        };
    } catch (err) {
        console.warn(`⚠️  Gemini AI triaging fallback: ${err.message}. Using High-Precision Local NLP.`);
        return localNlpAnalysis(desc, cat);
    }
}

function getSlaHours(priority) {
    return SLA_TIMES[priority] || 24;
}

function getSlaDeadline(priority) {
    const hours = getSlaHours(priority);
    const deadline = new Date();
    deadline.setHours(deadline.getHours() + hours);
    return deadline;
}

module.exports = {
    analyzeWithAI,
    routeComplaint,
    getSlaHours,
    getSlaDeadline,
    localNlpAnalysis,
    DEPARTMENT_ROUTES,
};

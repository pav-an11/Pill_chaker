const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const axios = require('axios');
const { body, validationResult } = require('express-validator');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Security and Middleware
// Disable strict CSP so that Tailwind CSS CDN and inline config can load
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors());
app.use(express.json());

// Simple Request Logging Middleware
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});

// Serve static frontend files
app.use(express.static(path.join(__dirname, 'public')));

// Rate Limiter
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    message: { error: 'Too many requests from this IP, please try again later.' },
    standardHeaders: true,
    legacyHeaders: false,
});

app.use('/api/', apiLimiter);

// Dosage Calculation Route
app.post('/api/calculate-dosage', [
    body('height').isFloat({ gt: 0 }).withMessage('Height must be a positive number (cm)'),
    body('weight').isFloat({ gt: 0 }).withMessage('Weight must be a positive number (kg)'),
    body('age').isInt({ gt: 0 }).withMessage('Age must be a positive integer'),
    body('medicine')
        .isString()
        .trim()
        .notEmpty().withMessage('Medicine name is required')
        .escape() // Sanitize input
], async (req, res) => {
    
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    let { height, weight, age, medicine } = req.body;

    try {
        // Fetch from OpenFDA API
        const fdaUrl = `https://api.fda.gov/drug/label.json?search=${encodeURIComponent(medicine)}`;
        const fdaResponse = await axios.get(fdaUrl);
        
        if (!fdaResponse.data || !fdaResponse.data.results || fdaResponse.data.results.length === 0) {
            return res.status(404).json({ error: 'Medicine not found in the FDA database.' });
        }

        const result = fdaResponse.data.results[0];

        // Extract required information with fallbacks
        const brand_name = result.openfda?.brand_name ? result.openfda.brand_name.join(', ') : medicine;
        const generic_name = result.openfda?.generic_name ? result.openfda.generic_name.join(', ') : 'Unknown generic';
        const purpose = result.purpose ? result.purpose[0] : 'Information not available';
        const indications_and_usage = result.indications_and_usage ? result.indications_and_usage[0] : 'Information not available';
        const warnings = result.warnings ? result.warnings[0] : 'No specific warnings listed';
        const adverse_reactions = result.adverse_reactions ? result.adverse_reactions[0] : 'No adverse reactions listed';
        const dosage_and_administration = result.dosage_and_administration ? result.dosage_and_administration[0] : 'Information not available';
        const drug_interactions = result.drug_interactions ? result.drug_interactions[0] : 'No interaction data provided';
        const precautions = result.precautions ? result.precautions[0] : 'No specific precautions listed';
        const pregnancy = result.pregnancy ? result.pregnancy[0] : 'Information not available';

        // Calculate BMI
        // BMI = weight / (height/100)^2
        const heightInMeters = height / 100;
        const bmi = (weight / (heightInMeters * heightInMeters)).toFixed(1);

        // Generate estimated dosage range
        // dose_min = weight * 10
        // dose_max = weight * 15
        const dose_min = Math.round(weight * 10);
        const dose_max = Math.round(weight * 15);
        const estimated_dose = `${dose_min}mg - ${dose_max}mg`;

        // Send response
        return res.json({
            bmi: parseFloat(bmi),
            medicine: brand_name,
            generic_name: generic_name,
            estimated_dose: estimated_dose,
            api_data: {
                purpose: purpose,
                warnings: warnings,
                adverse_reactions: adverse_reactions,
                usage: indications_and_usage,
                dosage_and_administration: dosage_and_administration,
                interactions: drug_interactions,
                precautions: precautions,
                pregnancy: pregnancy
            },
            raw_data: result // Send full FDA record for "Show More" functionality
        });

    } catch (error) {
        console.error('FDA API Error:', error.message);
        
        // Special handling for 404 from FDA API (No matches found)
        if (error.response && error.response.status === 404) {
            return res.status(404).json({ error: `No FDA records found for medicine: ${medicine}` });
        }
        
        res.status(500).json({ error: 'Failed to fetch data from the FDA API. Please try again later.' });
    }
});

// Fallback for undefined routes
app.use((req, res) => {
    res.status(404).json({ error: 'Route not found' });
});

// Start the server
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});

const crypto = require('crypto');
const Hospital = require('../models/hospitals');
const { runWithHospitalId } = require('../configs/hospitalContext');

module.exports = async function authenticateHospitalApiKey(req, res, next) {
    const apiKey = req.get('x-api-key');
    if (!apiKey) {
        return res.status(401).json({ message: 'A valid API key is required' });
    }

    try {
        const externalApiKeyHash = crypto.createHash('sha256').update(apiKey).digest('hex');
        const hospital = await Hospital.findOne({
            externalApiKeyHash,
            Status: 'approved',
            isActive: true
        }).select('_id');

        if (!hospital) {
            return res.status(401).json({ message: 'A valid API key is required' });
        }

        return runWithHospitalId(hospital._id, next);
    } catch (err) {
        return next(err);
    }
};

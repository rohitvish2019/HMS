const Tracker = require('../models/tracker');
const Hospital = require('../models/hospitals');
const { runWithHospitalId } = require('./hospitalContext');

async function incrementHospitalCounter() {
    return runWithHospitalId(null, async () => {
        try {
            return await Tracker.findOneAndUpdate(
                { HospitalCounterKey: 'hospital-registration' },
                { $inc: { HospitalIdCounter: 1 } },
                { new: true, upsert: true, setDefaultsOnInsert: true }
            );
        } catch (err) {
            if (!err || err.code !== 11000) throw err;
            return Tracker.findOneAndUpdate(
                { HospitalCounterKey: 'hospital-registration' },
                { $inc: { HospitalIdCounter: 1 } },
                { new: true }
            );
        }
    });
}

module.exports = async function generateHospitalId() {
    await Tracker.init();
    for (;;) {
        const tracker = await incrementHospitalCounter();
        if (!tracker || !Number.isSafeInteger(tracker.HospitalIdCounter)) {
            throw new Error('Unable to allocate a numeric hospital ID');
        }
        const HospitalId = String(tracker.HospitalIdCounter);
        if (!(await Hospital.exists({ HospitalId }))) return HospitalId;
    }
};

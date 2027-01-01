const Hospital = require('../models/hospitals');
const User = require('../models/users');
const Doctor = require('../models/doctors');
const { runWithHospitalId } = require('../configs/hospitalContext');
const generateHospitalId = require('../configs/hospitalIdGenerator');
const crypto = require('crypto');

function getHospitalDoctors(value) {
    let doctors = value || [];
    if (typeof doctors === 'string') doctors = doctors ? JSON.parse(doctors) : [];
    if (!Array.isArray(doctors)) throw new Error('Hospital doctors must be a list');

    return doctors
        .filter((doctor) => doctor && String(doctor.name || '').trim())
        .map((doctor, index) => {
            const key = String(doctor.key || `doctor_${index + 1}`).trim();
            const safeKey = /^[a-z][a-z0-9_]*$/i.test(key) && !['__proto__', 'constructor', 'prototype'].includes(key)
                ? key
                : `doctor_${index + 1}`;
            return {
                key: safeKey,
                name: String(doctor.name || '').trim(),
                nameHindi: String(doctor.nameHindi || '').trim(),
                qualification: String(doctor.qualification || '').trim(),
                fees: String(doctor.fees || '').trim(),
                description: Array.isArray(doctor.description)
                    ? doctor.description.map((line) => String(line).trim()).filter(Boolean)
                    : String(doctor.description || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
            };
        });
}

async function saveHospitalDoctors(hospital, doctors) {
    for (const doctor of doctors) {
        const visitFees = Number(doctor.fees);
        await runWithHospitalId(hospital._id, () => Doctor.create({
            hospitalId: hospital._id,
            ConfigKey: doctor.key,
            Name: doctor.name,
            NameHindi: doctor.nameHindi,
            Qualification: doctor.qualification,
            Description: doctor.description,
            VisitFees: Number.isFinite(visitFees) ? visitFees : undefined
        }));
    }
}

function requirePlatformAdmin(req, res) {
    if (req.user && req.user.Role === 'PlatformAdmin') return true;
    res.status(403).json({ message: 'Platform admin access required' });
    return false;
}

module.exports.home = function(req, res) {
    if (!req.user || req.user.Role !== 'PlatformAdmin') return res.render('Error_403');
    return res.render('platformAdmin', { user: req.user });
};

module.exports.list = async function(req, res) {
    if (!requirePlatformAdmin(req, res)) return;
    try {
        const hospitals = await Hospital.find({}).sort({ Name: 1 }).lean();
        const admins = await runWithHospitalId(null, () => User.find({ Role: 'Admin' }, 'Name email hospitalId isValid').lean());
        const adminsByHospital = new Map();
        admins.forEach((admin) => {
            const hospitalId = String(admin.hospitalId);
            if (!adminsByHospital.has(hospitalId)) adminsByHospital.set(hospitalId, []);
            adminsByHospital.get(hospitalId).push(admin);
        });
        return res.json({ hospitals: hospitals.map((hospital) => ({
            ...hospital,
            admins: adminsByHospital.get(String(hospital._id)) || []
        })) });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Unable to load hospitals' });
    }
};

module.exports.create = async function(req, res) {
    if (!requirePlatformAdmin(req, res)) return;
    const name = String(req.body.Name || '').trim();
    const adminName = String(req.body.AdminName || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.Password || '');

    if (!name || !adminName || !email || !password) {
        return res.status(400).json({ message: 'Hospital name and hospital admin name, email, and password are required' });
    }

    try {
        const duplicateUser = await runWithHospitalId(null, () => User.findOne({ email }));
        if (duplicateUser) return res.status(409).json({ message: 'That username is already in use' });
        const doctors = getHospitalDoctors(req.body.Doctors);
        const hospitalId = await generateHospitalId();
        const hospital = await Hospital.create({
            HospitalId: hospitalId,
            Name: name,
            NameHindi: String(req.body.NameHindi || '').trim(),
            Address: String(req.body.Address || '').trim(),
            AddressHindi: String(req.body.AddressHindi || '').trim(),
            Mobile: String(req.body.Mobile || '').trim(),
            Phone: String(req.body.Phone || '').trim(),
            RegistrationNumber: String(req.body.RegistrationNumber || '').trim(),
            LogoPath: String(req.body.LogoPath || '').trim(),
            OtherDescription: String(req.body.OtherDescription || '').trim(),
            OtherDescription1: String(req.body.OtherDescription1 || '').trim(),
            OtherDescription2: String(req.body.OtherDescription2 || '').trim(),
            ContactName: adminName,
            Email: email,
            Status: 'approved',
            isActive: true
        });
        await saveHospitalDoctors(hospital, doctors);
        const admin = await runWithHospitalId(hospital._id, () => User.create({
            hospitalId: hospital._id,
            Name: adminName,
            email,
            password,
            Role: 'Admin'
        }));

        return res.status(201).json({
            message: 'Hospital and hospital admin created',
            hospital: { HospitalId: hospitalId, Name: name },
            admin: { Name: admin.Name, email: admin.email }
        });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Unable to create hospital account' });
    }
};

module.exports.markReadyForApproval = async function(req, res) {
    if (!requirePlatformAdmin(req, res)) return;
    try {
        const hospital = await Hospital.findOne({ HospitalId: req.params.hospitalId });
        if (!hospital) return res.status(404).json({ message: 'Hospital not found' });
        if (hospital.Status !== 'under_review') {
            return res.status(409).json({ message: 'Only hospitals under review can be marked ready for approval' });
        }
        hospital.Status = 'ready_for_approval';
        await hospital.save();
        return res.json({ message: 'Hospital is ready for approval', hospitalId: hospital.HospitalId });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Unable to update hospital review status' });
    }
};

module.exports.createHospitalAdmin = async function(req, res) {
    if (!requirePlatformAdmin(req, res)) return;
    const name = String(req.body.Name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.Password || '');
    if (!name || !email || password.length < 8) {
        return res.status(400).json({ message: 'Admin name and email are required; password must be at least 8 characters' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ message: 'Enter a valid admin email address' });
    }

    try {
        const hospital = await Hospital.findOne({ HospitalId: req.params.hospitalId });
        if (!hospital) return res.status(404).json({ message: 'Hospital not found' });
        if (!['ready_for_approval', 'approved'].includes(hospital.Status)) {
            return res.status(409).json({ message: 'Mark the hospital ready for approval before adding an admin account' });
        }
        const duplicateEmail = await runWithHospitalId(null, () => User.findOne({ email }));
        if (duplicateEmail) return res.status(409).json({ message: 'That username is already in use' });

        const admin = await runWithHospitalId(hospital._id, () => User.create({
            hospitalId: hospital._id,
            Name: name,
            email,
            password,
            Role: 'Admin'
        }));
        return res.status(201).json({
            message: 'Hospital admin account created.',
            admin: { Name: admin.Name, email: admin.email }
        });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Unable to create hospital admin account' });
    }
};

module.exports.approve = async function(req, res) {
    if (!requirePlatformAdmin(req, res)) return;
    try {
        const hospital = await Hospital.findOne({ HospitalId: req.params.hospitalId });
        if (!hospital) return res.status(404).json({ message: 'Hospital not found' });
        if (hospital.Status !== 'ready_for_approval') {
            return res.status(409).json({ message: 'Hospital must be ready for approval first' });
        }
        const admin = await runWithHospitalId(hospital._id, () => User.findOne({ Role: 'Admin', isValid: true }));
        if (!admin) return res.status(409).json({ message: 'Create an active hospital admin account before approving this hospital' });
        hospital.Status = 'approved';
        hospital.isActive = true;
        await hospital.save();
        return res.json({ message: 'Hospital approved', hospitalId: hospital.HospitalId });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Unable to approve hospital' });
    }
};

module.exports.rotateExternalApiKey = async function(req, res) {
    if (!requirePlatformAdmin(req, res)) return;
    try {
        const hospital = await Hospital.findOne({ HospitalId: req.params.hospitalId });
        if (!hospital) return res.status(404).json({ message: 'Hospital not found' });

        const apiKey = crypto.randomBytes(32).toString('hex');
        hospital.externalApiKeyHash = crypto.createHash('sha256').update(apiKey).digest('hex');
        await hospital.save();

        return res.json({
            message: 'External API key rotated. Store this key securely; it will not be shown again.',
            apiKey
        });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Unable to rotate external API key' });
    }
};

module.exports.registerForm = function(req, res) {
    const hospitalId = /^\d+$/.test(String(req.query.hospitalId || '')) ? String(req.query.hospitalId) : '';
    return res.render('hospitalRegister', {
        errorMessage: '',
        formValues: {},
        submitted: req.query.submitted === '1',
        hospitalId
    });
};

module.exports.register = async function(req, res) {
    const formValues = {
        Name: String(req.body.Name || '').trim(),
        NameHindi: String(req.body.NameHindi || '').trim(),
        Address: String(req.body.Address || '').trim(),
        AddressHindi: String(req.body.AddressHindi || '').trim(),
        Mobile: String(req.body.Mobile || '').trim(),
        Phone: String(req.body.Phone || '').trim(),
        RegistrationNumber: String(req.body.RegistrationNumber || '').trim(),
        LogoPath: String(req.body.LogoPath || '').trim(),
        OtherDescription: String(req.body.OtherDescription || '').trim(),
        OtherDescription1: String(req.body.OtherDescription1 || '').trim(),
        OtherDescription2: String(req.body.OtherDescription2 || '').trim(),
        ContactName: String(req.body.ContactName || '').trim(),
        Email: String(req.body.Email || '').trim().toLowerCase(),
        Doctors: req.body.Doctors || '[]'
    };
    const renderError = (message, status = 400) => res.status(status).render('hospitalRegister', {
        errorMessage: message,
        formValues,
        submitted: false,
        hospitalId: ''
    });

    if (!formValues.Name || !formValues.ContactName || !formValues.Email) {
        return renderError('Please complete the required fields.');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formValues.Email)) {
        return renderError('Enter a valid contact email address.');
    }

    let doctors;
    try {
        doctors = getHospitalDoctors(formValues.Doctors);
    } catch (err) {
        return renderError('Doctor details are invalid. Please review the doctor list and try again.');
    }

    try {
        const hospitalId = await generateHospitalId();
        const hospital = await Hospital.create({
            ...formValues,
            HospitalId: hospitalId,
            Status: 'under_review',
            isActive: false
        });
        await saveHospitalDoctors(hospital, doctors);
        return res.redirect(`/hospital/register?submitted=1&hospitalId=${encodeURIComponent(hospitalId)}`);
    } catch (err) {
        console.error(err);
        return renderError('We could not submit the registration. Please try again.', 500);
    }
};

const mongoose = require('mongoose');

const HospitalDoctor = new mongoose.Schema({
    key: { type: String, trim: true },
    name: { type: String, trim: true, default: '' },
    nameHindi: { type: String, trim: true, default: '' },
    qualification: { type: String, trim: true, default: '' },
    fees: { type: String, trim: true, default: '' },
    description: { type: [String], default: [] }
}, { _id: false });

const Hospitals = new mongoose.Schema({
    HospitalId: { type: String, required: true, unique: true, trim: true, lowercase: true },
    Name: { type: String, required: true, trim: true },
    NameHindi: { type: String, trim: true, default: '' },
    Address: { type: String, trim: true, default: '' },
    AddressHindi: { type: String, trim: true, default: '' },
    Mobile: { type: String, trim: true, default: '' },
    Phone: { type: String, trim: true, default: '' },
    RegistrationNumber: { type: String, trim: true, default: '' },
    LogoPath: { type: String, trim: true, default: '' },
    OtherDescription: { type: String, trim: true, default: '' },
    OtherDescription1: { type: String, trim: true, default: '' },
    OtherDescription2: { type: String, trim: true, default: '' },
    Doctors: { type: [HospitalDoctor], default: [] },
    ContactName: { type: String, trim: true, default: '' },
    Email: { type: String, trim: true, lowercase: true, default: '' },
    externalApiKeyHash: { type: String, select: false },
    Status: { type: String, enum: ['under_review', 'ready_for_approval', 'approved', 'rejected'], default: 'under_review' },
    isActive: { type: Boolean, default: false }
}, { timestamps: true });

Hospitals.index({ externalApiKeyHash: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model('Hospital', Hospitals);

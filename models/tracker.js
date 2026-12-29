const mongoose = require('mongoose');
const Trackers = new mongoose.Schema({
    patientId:Number,
    ReportNo:Number,
    PathologyBillNo:Number,
    OutsourcePathologyBillNo:Number,
    AppointmentNumber:Number,
    AdmissionNo:Number,
    BirthCertificateNumber:Number,
    USGBillNumber:Number,
    OtherBillNumber:Number,
    PharmaBilNumber:Number,
    AdvancePaymentNumber:Number,
    IPDNumber:Number,
    RecieptNo:Number,
    YearlyIPDCounter:Number,
    MonthlyIPDCounter:Number,
    HospitalIdCounter: Number,
    HospitalCounterKey: { type: String, trim: true },
    hospitalId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:'Hospital'
    }
},
{
    timestamps:true
});

Trackers.index(
    { HospitalCounterKey: 1 },
    { unique: true, partialFilterExpression: { HospitalCounterKey: { $type: 'string' } } }
);

const Tracker = mongoose.model('Tracker', require('./hospitalId')(Trackers));
module.exports = Tracker;

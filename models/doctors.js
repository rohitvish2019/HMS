const mongoose = require('mongoose');
const Doctors = new mongoose.Schema({
    ConfigKey:String,
    Name:String,
    NameHindi:String,
    Qualification:String,
    Description:[String],
    Age:Number,
    Address:String,
    Mobile:String,
    Id:Number,
    VisitFees:Number,
    earlyVisitFees:Number,
    isValid:{
        type:Boolean,
        default:true
    },
    isCancelled:{
        type:Boolean,
        default:false
    },
    hospitalId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:'Hospital'
    }
},
{
    timestamps:true
});

const Doctor = mongoose.model('Doctor', require('./hospitalId')(Doctors));
module.exports = Doctor;

const mongoose = require('mongoose');
const Medicine = new mongoose.Schema({
    Name:String,
    Composition:String,
    Dosage:String,
    Duration:String,
    Type:String,
    Category:String,
    hospitalId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:'Hospital'
    }
},
{
    timestamps:true
});

const Meds = mongoose.model('Medicine', require('./hospitalId')(Medicine));
module.exports = Meds;
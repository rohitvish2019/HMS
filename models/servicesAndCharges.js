const mongoose = require('mongoose');
const Services = new mongoose.Schema({
    Name:String,
    Price:Number,
    RefRangeMin:Number,
    RefRangeMax:Number,
    RefRangeUnit:String,
    Category:String,
    Type:String,
    PaidTo:String,
    Notes:String,
    hospitalId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:'Hospital'
    }
},
{
    timestamps:true
});

const Service = mongoose.model('Service', require('./hospitalId')(Services));
module.exports = Service;
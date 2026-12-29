const mongoose = require('mongoose');
const Drugs = new mongoose.Schema({
    DrugId:Number,
    DrugName:String,
    Instructions:String,
    Duration:String,
    Notes:String,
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

const Drug = mongoose.model('Drug', require('./hospitalId')(Drugs));
module.exports = Drug;
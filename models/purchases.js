const mongoose = require('mongoose');
const Purchases = new mongoose.Schema({
    Name:String,
    Price:Number,
    Quantity:Number,
    Bought_Date:String,
    ExpiryDate:Date,
    Batch:String,
    Seller:String,
    Category:String,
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

const Purchase = mongoose.model('Purchase', require('./hospitalId')(Purchases));
module.exports = Purchase;
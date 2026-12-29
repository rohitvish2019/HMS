const mongoose = require('mongoose');
const Inventories = new mongoose.Schema({
    Name:String,
    hospitalId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:'Hospital'
    }
},
{
    timestamps:true
});

const Inventory = mongoose.model('Inventory', require('./hospitalId')(Inventories));
module.exports = Inventory;
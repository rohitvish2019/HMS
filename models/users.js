const mongoose = require('mongoose');
const Users = new mongoose.Schema({
    email:{ type:String, trim:true, lowercase:true },
    password:String,
    Role:String,
    Name:String,
    Mobile:String,
    Address:String,
    Age:Number,
    isAdmin:{
        type:String,
        default:false
    },
    isCancelled:{
        type:Boolean,
        default:false
    },
    isValid:{
        type:Boolean,
        default:true
    },
    hospitalId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:'Hospital'
    },
    doctorId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:'Doctor'
    }
},
{
    timestamps:true
});

const User = mongoose.model('User', require('./hospitalId')(Users));
module.exports = User;

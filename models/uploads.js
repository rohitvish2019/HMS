const mongoose = require('mongoose');
const Uploads = new mongoose.Schema({
    Filename:String,
    Timestamp:String,
    Patient:mongoose.Schema.Types.ObjectId,
    Visit:mongoose.Schema.Types.ObjectId,
    Date:String,
    hospitalId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:'Hospital'
    }
},
{
    timestamps:true
});

const Upload = mongoose.model('Uploads', require('./hospitalId')(Uploads));
module.exports = Upload;
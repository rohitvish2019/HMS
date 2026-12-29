const { emit } = require("../models/patients")
const Users = require("../models/users")
const Doctors = require('../models/doctors');
const appSettings = require('../configs/appSettings');
const { runWithHospitalId } = require('../configs/hospitalContext');

function getPostLoginRoute(user){
    if(user.Role == 'PlatformAdmin'){
        return '/user/Admin'
    }
    if(user.Role == 'Admin' || user.Role == 'Doctor'){
        return '/patients/getAppointments/today'
    }
    if(appSettings.isOpdRegistrationEnabled()){
        return '/patients/new'
    }
    return '/patients/getAppointments/old'
}

module.exports.loginHome = function(req, res){
    if(req.isAuthenticated()){
        return res.redirect(getPostLoginRoute(req.user))
        
    }
    else{
        console.log('Unable to authenticate')
        return res.render('login');
    }
    
}
module.exports.createSession = async function(req, res){
    try{
        return res.redirect(getPostLoginRoute(req.user));
        
    }catch(err){
        console.log(err)
        return res.render('Error_500')
    }
}

module.exports.logout = function(req, res){
    try{
        req.logout(function(err){
            if(err){
                console.log(err)
            return res.redirect('back');
            }
        });
        return res.redirect('/user/login');
    }catch(err){
        console.log(err)
        return res.redirect('back');
    }
}



module.exports.addUser = async function(req, res){
    try{
        if(req.user.Role == 'Admin'){
            if(!['Admin', 'Staff', 'Doctor'].includes(req.body.Role)){
                return res.status(400).json({ message:'Unsupported hospital user role' });
            }
            const email = String(req.body.email || '').trim().toLowerCase();
            const user = await runWithHospitalId(null, () => Users.findOne({email}));
            if(user){
                return res.status(409).json({
                    message:'User id already exists'
                })
            }else{
                if(req.body.Role == 'Doctor' && !req.user.hospitalId){
                    return res.status(400).json({ message:'This user is not linked to a hospital' });
                }
                const newUser = await Users.create({
                    Name:req.body.FullName,
                    Address:req.body.Address,
                    Mobile:req.body.Mobile,
                    email,
                    password:req.body.Password,
                    Role:req.body.Role,
                })
                if(req.body.Role == 'Doctor'){
                    let doctor;
                    try {
                        doctor = await Doctors.create({
                            hospitalId:req.user.hospitalId,
                            ConfigKey:`doctor_${newUser._id}`,
                            Name:req.body.FullName,
                            NameHindi:req.body.NameHindi,
                            Age:Number(req.body.Age) || undefined,
                            Address:req.body.Address,
                            Mobile:req.body.Mobile,
                            Qualification:req.body.Qualification,
                            VisitFees:Number(req.body.VisitFees) || 0,
                            earlyVisitFees:Number(req.body.earlyVisitFees) || 0,
                        });
                        newUser.doctorId = doctor._id;
                        await newUser.save();
                    } catch (err) {
                        if (doctor) await doctor.deleteOne();
                        await newUser.deleteOne();
                        throw err;
                    }
                }
            }
            return res.status(200).json({
                message:'User created',
            })
        }else{
            return res.status(200).json({
                message:'Unauthorized request'
            })
        }
        
    }catch(err){
        console.log(err)
        return res.status(500).json({
            message:'Internal Server Error : Unable to create user'
        })
    }
}

module.exports.adminHome = async function(req, res){
    try{
        if(req.user.Role == 'PlatformAdmin'){
            return res.render('platformAdmin',{user:req.user});
        }
        if(req.user.Role == 'Admin'){
            return res.render('Admin',{user:req.user});
        }else{
            return res.render('Error_403')
        }
        
    }catch(err){
        console.log(err)
        return res.render('Error_500')
    }
}

module.exports.getUsers = async function(req, res){
    try{
        if(req.user.Role == 'Admin'){
            let usersList = await Users.find({},'email Name Role isValid Mobile');
            return res.status(200).json({
                usersList
            })
        }else{
            return res.status(403).json({
                message:'Unauthorized request : Please check with Admin'
            })
        }
        
    }catch(err){
        console.log(err);
        return res.status(500).json({
            message:'Internal server error : Unable to fetch users list'
        })
    }
}

module.exports.changeUserData = async function(req, res){
    try{
        if(req.body.user == req.user._id){
            return res.status(400).json({
                message:'Self disbale in not allowed'
            })
        }
        if(req.user.Role == 'Admin'){
            await Users.findByIdAndUpdate(req.body.user, {isValid:req.body.status});
            return res.status(200).json({
                message:'User status changed'
            })
        }else{
            return res.status(403).json({
                message:'Unauthorized request : Please check with Admin'
            })
        }
        
    }catch(err){
        return res.status(500).json({
            message :'Unable to change status'
        })
    }
}

module.exports.getProfile = async function(req, res){
    try{
        let user = await Users.findById(req.user, 'Name Mobile email Role')
        return res.status(200).json({
            user
        })
    }catch(err){
        console.log(err)
        return res.status(500).json({
            message:'Internal server error : Unable to fetch user'
        })
    }   
}

module.exports.updateProfile = async function(req, res){
    try{
        if(req.user.Role == 'Admin'){
            const email = String(req.body.email || '').trim().toLowerCase();
            if(req.user.email != email){
                let checkDuplicateEmail = await runWithHospitalId(null, () => Users.find({email, _id:{$ne:req.user._id}}));
                if(checkDuplicateEmail.length > 0){
                    return res.status(400).json({
                        message:'Duplicate username'
                    })
                }
            }
            await Users.findByIdAndUpdate(req.user._id,{$set:{Name:req.body.Name, email,Mobile:req.body.Mobile}});
            return res.status(200).json({
                message:'Profile updated'
            })
        }else{
            return res.status(403).json({
                message:'Unauthorized request'
            })
        }
        
    }catch(err){
        console.log(err);
        return res.status(500).json({
            message:'Internal server Error : Unable to update profile'
        })
    }
}

module.exports.changePasswordHome = function(req, res){
    try{
        return res.render('changePassword',{user:req.user})
    }catch(err){    
        return res.render('Error_500')
    }
}


module.exports.updatePassword = async function(req, res){
    try{
        let user = await Users.findById(req.user)
        console.log(req.body.oldPassword.toString());
        if(user.password.toString() === req.body.oldPassword.toString()){
            await user.updateOne({password:req.body.password});
            user.save();
            return res.status(200).json({
                message:'Password updated'
            })
        }else{
            return res.status(403).json({
                message:'Incorrect old password'
            })
        }
    }catch(err){
        console.log(err)
        return res.status(500).json({
            message:'Internal server error'
        })
    }
}

module.exports.getAppSettings = function(req, res){
    try{
        if(req.user.Role != 'Admin'){
            return res.status(403).json({
                message:'Unauthorized request'
            })
        }
        return res.status(200).json({
            opdRegistrationEnabled: appSettings.isOpdRegistrationEnabled()
        })
    }catch(err){
        console.log(err)
        return res.status(500).json({
            message:'Unable to fetch settings'
        })
    }
}

module.exports.updateAppSettings = async function(req, res){
    try{
        if(req.user.Role != 'Admin'){
            return res.status(403).json({
                message:'Unauthorized request'
            })
        }
        let status = req.body.opdRegistrationEnabled;
        status = status === true || status === 'true';
        const updatedStatus = await appSettings.setOpdRegistrationEnabled(status);
        return res.status(200).json({
            message:'Settings updated',
            opdRegistrationEnabled: updatedStatus
        })
    }catch(err){
        console.log(err)
        return res.status(500).json({
            message:'Unable to update settings'
        })
    }
}

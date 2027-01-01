const express = require('express');
const Router = express.Router();
const UsersController = require('../controllers/users');
const passport = require('passport');
const passportLocal = require('passport-local').Strategy;
const LocalStrategy = require('../configs/passport-local-strategy');
const HospitalsController = require('../controllers/hospitals');
Router.get('/login', UsersController.loginHome)
Router.get('/Admin', passport.checkAuthentication, UsersController.adminHome)
Router.get('/hospitals', passport.checkAuthentication, HospitalsController.list);
Router.post('/hospitals', passport.checkAuthentication, HospitalsController.create);
Router.post('/hospitals/:hospitalId/ready-for-approval', passport.checkAuthentication, HospitalsController.markReadyForApproval);
Router.post('/hospitals/:hospitalId/admin', passport.checkAuthentication, HospitalsController.createHospitalAdmin);
Router.post('/hospitals/:hospitalId/approve', passport.checkAuthentication, HospitalsController.approve);
Router.post('/hospitals/:hospitalId/api-key', passport.checkAuthentication, HospitalsController.rotateExternalApiKey);
Router.get('/getAllUsers', passport.checkAuthentication, UsersController.getUsers);
Router.post('/changeStatus', passport.checkAuthentication, UsersController.changeUserData);
Router.get('/profile', passport.checkAuthentication, UsersController.getProfile);
Router.get('/appSettings', passport.checkAuthentication, UsersController.getAppSettings);
Router.post('/updateProfile', passport.checkAuthentication, UsersController.updateProfile);
Router.post('/updateAppSettings', passport.checkAuthentication, UsersController.updateAppSettings);
Router.get('/changePasswordHome', passport.checkAuthentication, UsersController.changePasswordHome);
Router.post('/updatePassword', passport.checkAuthentication, UsersController.updatePassword);
Router.post('/addNew', passport.checkAuthentication, UsersController.addUser)
Router.post('/authenticate', passport.authenticate(
    'local',
    {failureRedirect: '/user/login'},
), UsersController.createSession);
module.exports = Router;
Router.get('/', UsersController.loginHome)
Router.get('/logout', UsersController.logout)

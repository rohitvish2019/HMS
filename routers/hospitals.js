const express = require('express');
const Router = express.Router();
const HospitalsController = require('../controllers/hospitals');

Router.get('/register', HospitalsController.registerForm);
Router.post('/register', HospitalsController.register);

module.exports = Router;

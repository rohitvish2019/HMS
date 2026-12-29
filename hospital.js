const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors')
const app = express();
app.use(cors({ origin: '*' }));
//const expressLayouts = require('express')
const mongoose = require('mongoose');
const db = require('./configs/dbConnection');
let propertiesReader = require('properties-reader');
const session = require('express-session');
const properties = propertiesReader('./configs/database.properties')
const passport = require('passport');
const passportLocal = require('./configs/passport-local-strategy');
const ejs = require('ejs');
const MongoStore = require('connect-mongo')
const appSettings = require('./configs/appSettings');
const hospitalConfig = require('./configs/hospitalConfig');
const Hospital = require('./models/hospitals');
const Doctor = require('./models/doctors');


//const { request, urlencoded } = require('express');
const port = 4000;

//const flash = require('connect-flash');
//const customMiddleWare = require('./config/middleware');
let session_db_name = properties.get('session_db_name');
let session_seceret_key = properties.get('session_key');
let db_url = properties.get('url')
app.use(cookieParser());


app.set('view engine', 'ejs');
app.set('views','./views');

app.use(express.urlencoded({extended:true}));
app.use(express.json());
app.use(express.static('./assets'));

//app.use(cookieParser());

/*
app.use(expressLayouts);
app.set('layout extractStyles', true);
app.set('layout extractScripts', true);
*/


app.use(session({
    name: session_db_name,
    // TODO change the secret before deployment in production mode
    secret: session_seceret_key,
    saveUninitialized: false,
    resave: false,
    rolling:true,
    cookie: {
        maxAge: (1000 * 60 * 100)
    },
    store:MongoStore.create(
        {
            mongoUrl: db_url+session_db_name,
            autoRemove: 'disabled',
            rolling:true
        
        },
        function(err){
            console.log(err ||  'connect-mongodb setup ok');
        }
    )
}));

//app.use(flash());
//app.use(customMiddleWare.setFlash);


app.use(passport.initialize());
app.use(passport.session());
const hospitalContext = require('./configs/hospitalContext');
app.use(function setHospitalDataScope(req, res, next){
    if (!req.user) return next();
    return hospitalContext.runWithHospitalId(req.user.hospitalId, next);
});
app.use(passportLocal.setAuthenticatedUser);
app.use(async function(req, res, next){
    try {
        const hospital = req.user && req.user.hospitalId
            ? await Hospital.findById(req.user.hospitalId).lean()
            : null;
        const doctors = req.user && req.user.hospitalId
            ? await Doctor.find({ hospitalId: req.user.hospitalId, isValid: true, isCancelled: false }).sort({ Name: 1 }).lean()
            : [];
        res.locals.opdRegistrationEnabled = appSettings.isOpdRegistrationEnabled();
        req.hospitalConfig = hospitalConfig.getHospitalConfig(hospital, doctors);
        res.locals.hospitalConfig = req.hospitalConfig;
        next();
    } catch (err) {
        next(err);
    }
});



app.use('/', require('./routers/index'));

app.listen(port, function(err){
    if(err){
        console.log("Error starting server");
        return;
    }
    console.log("Server started on port "+port);
});

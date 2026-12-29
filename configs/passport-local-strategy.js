const passport = require('passport');
const LocalStrategy = require('passport-local').Strategy;

const User = require('../models/users');
const Hospital = require('../models/hospitals');
const { runWithHospitalId } = require('./hospitalContext');


// authentication using passport
passport.use(new LocalStrategy({
    usernameField: 'email',
    passReqToCallback: true
    },
    async function(request, email, password, done){
        
        console.log('Authenticating the user')
        try{
            const loginType = request.body.loginType === 'platform' ? 'platform' : 'hospital';
            const username = String(email || '').trim().toLowerCase();
            const role = loginType === 'platform' ? 'PlatformAdmin' : { $ne: 'PlatformAdmin' };
            const matchingUsers = await runWithHospitalId(null, () => User.find(
                { email: username, Role: role, isValid: true },
                'Name email Role hospitalId isValid password'
            ));
            if (matchingUsers.length !== 1) {
                console.log('Invalid Username/Password');
                return done(null, false);
            }

            const user = matchingUsers[0];
            if (user.password !== password) return done(null, false);
            if (user.Role !== 'PlatformAdmin' && user.hospitalId) {
                const hospital = await Hospital.findById(user.hospitalId).lean();
                if (!hospital || hospital.Status !== 'approved' || hospital.isActive !== true) {
                    return done(null, false);
                }
            }
            user.password = undefined;
            return done(null, user);
        }catch(err){
            console.log('Error in finding user --> Passport');
            return done(err)
        }
    }
));



// serializing the user to decide which key is to be kept in the cookies
passport.serializeUser(function(user, done){
    done(null, user._id);
});



// deserializing the user from the key in the cookies
passport.deserializeUser(async function(id, done){
    try{
        let user = await runWithHospitalId(null, () => User.findById(id, 'Name email Role hospitalId isValid'));
        if (!user || !user.isValid) return done(null, false);
        return done(null, user);
    }catch(err){
        console.log('Error in finding user --> Passport');
        return done(err);
        }
    });



passport.checkAuthentication = function (request, response, next){
    if(request.isAuthenticated()){
        return next();
    }
    else{
        return response.redirect('/user/login');
    }
}

passport.setAuthenticatedUser = function(request, response, next){
    if(request.isAuthenticated()){
        response.locals.user = request.user.id;
    }

    next();
}

module.exports = passport;

const { AsyncLocalStorage } = require('async_hooks');
const storage = new AsyncLocalStorage();

function getHospitalId() {
    const context = storage.getStore();
    return context ? context.hospitalId : null;
}

function runWithHospitalId(hospitalId, callback) {
    return storage.run({ hospitalId }, async () => await callback());
}

module.exports = { getHospitalId, runWithHospitalId };

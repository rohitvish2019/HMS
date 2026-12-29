const { getHospitalId } = require('../configs/hospitalContext');

const queryMethods = [
    'count', 'countDocuments', 'deleteMany', 'deleteOne', 'distinct',
    'find', 'findOne', 'findOneAndDelete', 'findOneAndReplace',
    'findOneAndUpdate', 'replaceOne', 'update', 'updateMany', 'updateOne'
];

module.exports = function addHospitalScope(schema) {
    schema.pre(queryMethods, function() {
        const hospitalId = getHospitalId();
        if (!hospitalId) return;

        const filter = this.getFilter();
        this.setQuery({ $and: [filter, { hospitalId }] });

        const update = this.getUpdate();
        if (update && typeof update === 'object') {
            delete update.hospitalId;
            for (const operation of Object.values(update)) {
                if (operation && typeof operation === 'object') delete operation.hospitalId;
            }
            this.setUpdate(update);
        }
    });

    schema.pre('aggregate', function() {
        const hospitalId = getHospitalId();
        if (hospitalId) this.pipeline().unshift({ $match: { hospitalId } });
    });

    schema.pre('validate', function() {
        const hospitalId = getHospitalId();
        if (hospitalId) this.hospitalId = hospitalId;
    });

    return schema;
};

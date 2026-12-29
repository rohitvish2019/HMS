const path = require('path');
const PropertiesReader = require('properties-reader');

const propertiesPath = path.join(__dirname, 'hospital.properties');
const properties = PropertiesReader(propertiesPath);

function getValue(key, fallback = '') {
    const value = properties.get(key);
    return value === undefined || value === null ? fallback : value;
}

function getHospitalConfig(hospital, hospitalDoctors = []) {
    const propertyDoctors = (getValue('hospital.doctors.list', '') || '')
        .split(',')
        .map((doctorKey) => doctorKey.trim())
        .filter(Boolean)
        .map((doctorKey) => {
            const descriptionRows = parseInt(getValue(`${doctorKey}.description.rows`, '0'), 10) || 0;
            const description = [];

            for (let index = 1; index <= descriptionRows; index += 1) {
                description.push(getValue(`${doctorKey}.description.row.${index}`, ''));
            }

            return {
                key: doctorKey,
                name: getValue(`${doctorKey}.name`, ''),
                nameHindi: getValue(`${doctorKey}.name.hindi`, ''),
                qualification: getValue(`${doctorKey}.qualification`, ''),
                fees: getValue(`${doctorKey}.fees`, ''),
                description
            };
        });
    const databaseDoctors = (hospitalDoctors || []).map((doctor, index) => ({
        key: doctor.ConfigKey || doctor.key || `doctor_${doctor.Id || index + 1}`,
        name: doctor.Name || doctor.name || '',
        nameHindi: doctor.NameHindi || doctor.nameHindi || '',
        qualification: doctor.Qualification || doctor.qualification || '',
        fees: doctor.VisitFees === undefined ? (doctor.fees || '') : String(doctor.VisitFees),
        description: doctor.Description || doctor.description || []
    }));
    const doctors = hospital
        ? (databaseDoctors.length ? databaseDoctors : (hospital.Doctors || []))
        : propertyDoctors;

    const doctorMap = {
        dr_anuj: { key: 'dr_anuj', name: '', nameHindi: '', qualification: '', fees: '', description: [] },
        dr_swati: { key: 'dr_swati', name: '', nameHindi: '', qualification: '', fees: '', description: [] }
    };
    doctors.forEach((doctor) => {
        doctorMap[doctor.key] = doctor;
    });

    const config = {
        name: getValue('hospital.name', ''),
        nameHindi: getValue('hospital.name.hindi', ''),
        address: getValue('hospital.address', ''),
        addressHindi: getValue('hospital.address.hindi', ''),
        registrationNumber: getValue('hospital.registration.number', ''),
        phone: getValue('hospital.phone', ''),
        mobile: getValue('hospital.mobile', ''),
        logoPath: getValue('hospital.logo.path', ''),
        otherDescription: getValue('hospital.other.description', ''),
        otherDescription1: getValue('hospital.other.description1', ''),
        otherDescription2: getValue('hospital.other.description2', ''),
        doctors,
        doctorMap
    };

    if (!hospital) return { ...config, doctorMap: { ...config.doctorMap, ...doctorMap } };

    return {
        ...config,
        name: hospital.Name || '',
        nameHindi: hospital.NameHindi || '',
        address: hospital.Address || '',
        addressHindi: hospital.AddressHindi || '',
        mobile: hospital.Mobile || '',
        phone: hospital.Phone || hospital.Mobile || '',
        registrationNumber: hospital.RegistrationNumber || '',
        logoPath: hospital.LogoPath || '',
        contactName: hospital.ContactName || '',
        email: hospital.Email || '',
        otherDescription: hospital.OtherDescription || '',
        otherDescription1: hospital.OtherDescription1 || '',
        otherDescription2: hospital.OtherDescription2 || '',
        doctors,
        doctorMap
    };
}

module.exports = {
    getHospitalConfig
};

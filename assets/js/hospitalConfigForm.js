(function setupDoctorConfigForm() {
    const rows = document.getElementById('doctorConfigRows');
    const addButton = document.getElementById('addDoctorConfig');
    if (!rows || !addButton) return;

    function addDoctor(doctor = {}) {
        const row = document.createElement('fieldset');
        row.className = 'border rounded p-3 mb-3 hospital-doctor-config';

        const heading = document.createElement('div');
        heading.className = 'd-flex justify-content-between align-items-center mb-2';
        const title = document.createElement('strong');
        title.textContent = 'Doctor';
        const removeButton = document.createElement('button');
        removeButton.type = 'button';
        removeButton.className = 'btn btn-sm btn-outline-danger';
        removeButton.textContent = 'Remove';
        removeButton.addEventListener('click', () => row.remove());
        heading.append(title, removeButton);
        row.appendChild(heading);

        const fields = [
            ['key', 'Config key', doctor.key || `doctor_${rows.children.length + 1}`],
            ['name', 'Name', doctor.name || ''],
            ['nameHindi', 'Name (Hindi)', doctor.nameHindi || ''],
            ['qualification', 'Qualification', doctor.qualification || ''],
            ['fees', 'Default fees', doctor.fees || '']
        ];
        fields.forEach(([key, labelText, value]) => {
            const label = document.createElement('label');
            label.className = 'form-label mt-2';
            label.textContent = labelText;
            const input = document.createElement('input');
            input.className = 'form-control';
            input.dataset.doctorField = key;
            input.value = value;
            if (key === 'name') input.required = true;
            label.htmlFor = `doctor-${key}-${rows.children.length}`;
            input.id = label.htmlFor;
            row.append(label, input);
        });

        const descriptionLabel = document.createElement('label');
        descriptionLabel.className = 'form-label mt-2';
        descriptionLabel.textContent = 'Description lines';
        const description = document.createElement('textarea');
        description.className = 'form-control';
        description.dataset.doctorField = 'description';
        description.rows = 3;
        description.value = Array.isArray(doctor.description) ? doctor.description.join('\n') : (doctor.description || '');
        row.append(descriptionLabel, description);
        rows.appendChild(row);
    }

    let initialDoctors = [];
    try {
        initialDoctors = JSON.parse(rows.dataset.initial || '[]');
    } catch (err) {
        initialDoctors = [];
    }
    initialDoctors.forEach(addDoctor);
    addButton.addEventListener('click', () => addDoctor());

    window.readHospitalDoctors = function() {
        return Array.from(rows.querySelectorAll('.hospital-doctor-config')).map((row) => {
            const values = {};
            row.querySelectorAll('[data-doctor-field]').forEach((input) => {
                values[input.dataset.doctorField] = input.value.trim();
            });
            values.description = (values.description || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
            return values;
        }).filter((doctor) => doctor.name);
    };
})();

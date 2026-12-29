const hospitalForm = document.getElementById('hospitalForm');
const hospitalCards = document.getElementById('hospitalCards');
const statusBox = document.getElementById('status');
const reviewDialog = document.getElementById('reviewDialog');
const adminDialog = document.getElementById('adminDialog');
const hospitalDetails = document.getElementById('hospitalDetails');
const reviewActions = document.getElementById('reviewActions');
const reviewMessage = document.getElementById('reviewMessage');
const hospitalAdminForm = document.getElementById('hospitalAdminForm');
const adminDialogMessage = document.getElementById('adminDialogMessage');
let hospitals = [];
let selectedHospital = null;

function labelValue(label, value) {
    const labelNode = document.createElement('div');
    labelNode.className = 'detail-label';
    labelNode.textContent = label;
    const valueNode = document.createElement('div');
    valueNode.className = 'detail-value';
    valueNode.textContent = value || 'Not provided';
    hospitalDetails.append(labelNode, valueNode);
}

function getStatusLabel(status) {
    return (status || 'under_review').replaceAll('_', ' ');
}

function getHospital(hospitalId) {
    return hospitals.find((hospital) => hospital.HospitalId === hospitalId);
}

function renderHospitals() {
    hospitalCards.replaceChildren();
    if (!hospitals.length) {
        const empty = document.createElement('div');
        empty.className = 'text-muted';
        empty.textContent = 'No hospitals have been registered.';
        hospitalCards.appendChild(empty);
        return;
    }

    hospitals.forEach((hospital) => {
        const card = document.createElement('article');
        card.className = 'hospital-card';
        const title = document.createElement('h3');
        title.textContent = hospital.Name;
        const id = document.createElement('div');
        id.className = 'text-muted small mb-2';
        id.textContent = `Hospital ID: ${hospital.HospitalId}`;
        const status = document.createElement('span');
        const currentStatus = hospital.Status || 'under_review';
        status.className = currentStatus === 'approved'
            ? 'badge text-bg-success'
            : (currentStatus === 'rejected' ? 'badge text-bg-danger' : 'badge text-bg-warning');
        status.textContent = getStatusLabel(currentStatus);
        const adminCount = document.createElement('div');
        adminCount.className = 'text-muted small mt-2';
        adminCount.textContent = `${(hospital.admins || []).length} hospital admin account(s)`;
        const reviewButton = document.createElement('button');
        reviewButton.type = 'button';
        reviewButton.className = 'btn btn-outline-primary btn-sm d-block mt-3';
        reviewButton.textContent = 'Review';
        reviewButton.addEventListener('click', () => openReview(hospital.HospitalId));
        card.append(title, id, status, adminCount, reviewButton);
        hospitalCards.appendChild(card);
    });
}

function openReview(hospitalId) {
    selectedHospital = getHospital(hospitalId);
    if (!selectedHospital) return;
    reviewMessage.textContent = '';
    hospitalDetails.replaceChildren();
    labelValue('Hospital name', selectedHospital.Name);
    labelValue('Hospital ID', selectedHospital.HospitalId);
    labelValue('Status', getStatusLabel(selectedHospital.Status));
    labelValue('Contact person', selectedHospital.ContactName);
    labelValue('Contact email', selectedHospital.Email);
    labelValue('Phone', selectedHospital.Mobile);
    labelValue('Address', selectedHospital.Address);
    labelValue('Submitted', selectedHospital.createdAt ? new Date(selectedHospital.createdAt).toLocaleString() : 'Not provided');
    const admins = selectedHospital.admins || [];
    labelValue('Hospital admins', admins.length
        ? admins.map((admin) => `${admin.Name} (${admin.email})${admin.isValid ? '' : ' — disabled'}`).join('; ')
        : 'Not created');

    reviewActions.replaceChildren();
    const status = selectedHospital.Status || 'under_review';
    if (status === 'under_review') {
        const readyButton = document.createElement('button');
        readyButton.type = 'button';
        readyButton.className = 'btn btn-primary';
        readyButton.textContent = 'Ready for approval';
        readyButton.addEventListener('click', markReadyForApproval);
        reviewActions.appendChild(readyButton);
    } else if (status === 'ready_for_approval') {
        const adminButton = document.createElement('button');
        adminButton.type = 'button';
        adminButton.className = 'btn btn-primary';
        adminButton.textContent = admins.length ? 'Add another admin' : 'Create hospital admin';
        adminButton.addEventListener('click', () => openAdminDialog(selectedHospital));
        reviewActions.appendChild(adminButton);
        if (admins.some((admin) => admin.isValid)) {
            const approveButton = document.createElement('button');
            approveButton.type = 'button';
            approveButton.className = 'btn btn-success';
            approveButton.textContent = 'Approve hospital';
            approveButton.addEventListener('click', approveHospital);
            reviewActions.appendChild(approveButton);
        }
    } else if (status === 'approved') {
        const approved = document.createElement('span');
        approved.className = 'text-success fw-semibold';
        approved.textContent = 'Hospital approved';
        reviewActions.appendChild(approved);
        const adminButton = document.createElement('button');
        adminButton.type = 'button';
        adminButton.className = 'btn btn-outline-primary';
        adminButton.textContent = 'Add another admin';
        adminButton.addEventListener('click', () => openAdminDialog(selectedHospital));
        reviewActions.appendChild(adminButton);
    }
    reviewDialog.showModal();
}

function openAdminDialog(hospital) {
    selectedHospital = hospital;
    document.getElementById('adminDialogSubtitle').textContent = `${hospital.Name} · Hospital ID ${hospital.HospitalId}`;
    document.getElementById('adminDialogTitle').textContent = (hospital.admins || []).length
        ? 'Add another hospital admin'
        : 'Create hospital admin';
    document.getElementById('reviewAdminName').value = hospital.ContactName || '';
    document.getElementById('reviewAdminEmail').value = hospital.Email || '';
    document.getElementById('reviewAdminPassword').value = '';
    adminDialogMessage.textContent = '';
    if (reviewDialog.open) reviewDialog.close();
    adminDialog.showModal();
}

async function apiPost(url, body = {}) {
    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Request failed');
    return data;
}

async function loadHospitals() {
    try {
        const response = await fetch('/user/hospitals');
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Unable to load hospitals');
        hospitals = data.hospitals;
        renderHospitals();
        return hospitals;
    } catch (error) {
        hospitalCards.textContent = error.message;
        return [];
    }
}

async function markReadyForApproval() {
    if (!selectedHospital) return;
    const hospitalId = selectedHospital.HospitalId;
    reviewMessage.textContent = '';
    try {
        await apiPost(`/user/hospitals/${encodeURIComponent(hospitalId)}/ready-for-approval`);
        await loadHospitals();
        selectedHospital = getHospital(hospitalId);
        openAdminDialog(selectedHospital);
    } catch (error) {
        reviewMessage.textContent = error.message;
    }
}

hospitalAdminForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!selectedHospital) return;
    adminDialogMessage.textContent = '';
    const hospitalId = selectedHospital.HospitalId;
    const data = Object.fromEntries(new FormData(hospitalAdminForm).entries());
    try {
        await apiPost(`/user/hospitals/${encodeURIComponent(hospitalId)}/admin`, data);
        adminDialog.close();
        await loadHospitals();
        openReview(hospitalId);
    } catch (error) {
        adminDialogMessage.textContent = error.message;
    }
});

async function approveHospital() {
    if (!selectedHospital) return;
    reviewMessage.textContent = '';
    try {
        await apiPost(`/user/hospitals/${encodeURIComponent(selectedHospital.HospitalId)}/approve`);
        await loadHospitals();
        openReview(selectedHospital.HospitalId);
    } catch (error) {
        reviewMessage.textContent = error.message;
    }
}

document.querySelector('[data-close-review]').addEventListener('click', () => reviewDialog.close());
document.querySelector('[data-close-admin]').addEventListener('click', () => adminDialog.close());

hospitalForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    statusBox.className = 'mt-3 text-muted';
    statusBox.textContent = 'Creating hospital account...';
    const formData = Object.fromEntries(new FormData(hospitalForm).entries());
    formData.Doctors = window.readHospitalDoctors();
    try {
        const data = await apiPost('/user/hospitals', formData);
        statusBox.className = 'mt-3 text-success';
        statusBox.textContent = `${data.message}. Hospital ID: ${data.hospital.HospitalId}`;
        hospitalForm.reset();
        await loadHospitals();
    } catch (error) {
        statusBox.className = 'mt-3 text-danger';
        statusBox.textContent = error.message;
    }
});

loadHospitals();

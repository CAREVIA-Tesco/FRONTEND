// Central API client for the Carevaa backend (Express + MongoDB).
// In development Vite proxies "/api" to http://localhost:5000 (see vite.config.js).
// For production builds set VITE_API_URL in Frontend/.env, e.g. VITE_API_URL=https://your-backend.onrender.com/api
import { saveCurrentUser, getCurrentUser, clearCurrentUser } from '../utils/storage';

export const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
const TOKEN_KEY = 'carevia_token';

export const getToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

export const getSessionUser = () => (getToken() ? getCurrentUser() : null);

export function saveSession({ token, user }) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    /* ignore */
  }
  saveCurrentUser(user);
}

export function logout() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
  clearCurrentUser();
}

export async function request(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = auth ? getToken() : null;
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new Error('Cannot reach the Carevaa server. Please make sure the backend is running.');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) logout(); // expired / invalid session
    const err = new Error(data.message || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

const qs = (params = {}) => {
  const clean = Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '');
  return clean.length ? `?${new URLSearchParams(clean).toString()}` : '';
};

// public URL of an uploaded review video
export const reviewVideoUrl = (id, preview = false) => `${API_BASE}/media/review-videos/${id}${preview ? '?preview=1' : ''}`;

// Upload a review video (admin). The file is sent as-is; onProgress gets 0–100.
export function uploadReviewVideo(file, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_BASE}/admin/review-videos`);
    const token = getToken();
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.setRequestHeader('Content-Type', file.type || 'video/mp4');
    xhr.setRequestHeader('X-File-Name', encodeURIComponent(file.name || 'review-video'));
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 100)); };
    xhr.onload = () => {
      let data = {};
      try { data = JSON.parse(xhr.responseText); } catch { /* not JSON */ }
      if (xhr.status >= 200 && xhr.status < 300) resolve(data);
      else reject(new Error(data.message || (xhr.status === 413 ? 'The video is too large – please upload a video under 60 MB' : `Upload failed (${xhr.status})`)));
    };
    xhr.onerror = () => reject(new Error('Upload failed – please check your connection and try again.'));
    xhr.send(file);
  });
}

export const api = {
  // Business partners (separate from doctor registration) – reviewed in Admin → Business Partners
  registerBusinessPartner: (data) => request('/business-partners', { method: 'POST', body: data, auth: false }),
  adminBusinessPartners: () => request('/admin/business-partners'),
  updateBusinessPartner: (id, data) => request(`/admin/business-partners/${id}`, { method: 'PATCH', body: data }),
  deleteBusinessPartner: (id) => request(`/admin/business-partners/${id}`, { method: 'DELETE' }),
  // Happy Customers reviews (added by the admin team)
  customerReviews: () => request('/customer-reviews', { auth: false }),
  adminCustomerReviews: () => request('/admin/customer-reviews'),
  createCustomerReview: (data) => request('/admin/customer-reviews', { method: 'POST', body: data }),
  updateCustomerReview: (id, data) => request(`/admin/customer-reviews/${id}`, { method: 'PUT', body: data }),
  deleteCustomerReview: (id) => request(`/admin/customer-reviews/${id}`, { method: 'DELETE' }),
  // auth
  login: (identifier, password, role) => request('/auth/login', { method: 'POST', body: { identifier, password, role }, auth: false }),
  registerCheck: (name, identifier, password, role) => request('/auth/register-check', { method: 'POST', body: { name, identifier, password, role }, auth: false }),
  register: (name, identifier, password, role, details = {}) => request('/auth/register', { method: 'POST', body: { ...details, name, identifier, password, role }, auth: false }),
  me: () => request('/auth/me'),
  // patient visit management (doctor, nurse, admin)
  clinicSummary: (params = {}) => request(`/clinic/summary${qs(params)}`),
  clinicReport: (params = {}) => request(`/clinic/report${qs(params)}`),
  clinicPatients: (params = {}) => request(`/clinic/patients${qs(params)}`),
  clinicMatch: (phone) => request(`/clinic/patients/match${qs({ phone })}`),
  clinicPatient: (id) => request(`/clinic/patients/${id}`),
  updateClinicPatient: (id, data) => request(`/clinic/patients/${id}`, { method: 'PUT', body: data }),
  clinicVisits: (params = {}) => request(`/clinic/visits${qs(params)}`),
  addClinicVisit: (data) => request('/clinic/visits', { method: 'POST', body: data }),
  updateClinicVisit: (id, data) => request(`/clinic/visits/${id}`, { method: 'PUT', body: data }),
  deleteClinicVisit: (id) => request(`/clinic/visits/${id}`, { method: 'DELETE' }),
  adminClinicReport: (params = {}) => request(`/admin/clinic/report${qs(params)}`),
  // patient registration links (shared link workflow)
  createRegistrationLink: (data) => request('/clinic/registration-links', { method: 'POST', body: data }),
  getRegistrationLinks: (params = {}) => request(`/clinic/registration-links${qs(params)}`),
  getRegistrationLink: (id) => request(`/clinic/registration-links/${id}`),
  cancelRegistrationLink: (id) => request(`/clinic/registration-links/${id}`, { method: 'DELETE' }),
  // public patient registration (no login required for patient)
  getPublicRegistration: (token) => request(`/clinic/public/register/${encodeURIComponent(token)}`, { auth: false }),
  submitPublicRegistration: (token, data) => request(`/clinic/public/register/${encodeURIComponent(token)}`, { method: 'POST', body: data, auth: false }),
  // notifications (bell icon)
  notifications: (limit = 30) => request(`/notifications?limit=${limit}`),
  readNotification: (id) => request(`/notifications/${id}/read`, { method: 'PATCH' }),
  readAllNotifications: () => request('/notifications/read-all', { method: 'POST' }),
  clearNotifications: () => request('/notifications', { method: 'DELETE' }),
  updateMe: (data) => request('/auth/me', { method: 'PUT', body: data }),
  // forgot password (SMS OTP)
  forgotPassword: (phone) => request('/auth/forgot-password', { method: 'POST', body: { phone }, auth: false }),
  verifyOtp: (phone, code) => request('/auth/verify-otp', { method: 'POST', body: { phone, code }, auth: false }),
  resetPassword: (resetToken, password) => request('/auth/reset-password', { method: 'POST', body: { resetToken, password }, auth: false }),

  // providers
  getProviders: (params) => request(`/providers${qs(params)}`),
  getProvider: (id) => request(`/providers/${id}`),
  getProviderSlots: (id, params) => request(`/providers/${id}/slots${qs(params)}`),
  getMyProvider: () => request('/providers/me'),
  submitOnboarding: (data) => request('/providers/onboarding', { method: 'POST', body: data }),
  createProvider: (data) => request('/providers', { method: 'POST', body: data }),
  updateProvider: (id, data) => request(`/providers/${id}`, { method: 'PUT', body: data }),
  setProviderStatus: (id, status) => request(`/providers/${id}/status`, { method: 'PATCH', body: { status } }),
  deleteProvider: (id) => request(`/providers/${id}`, { method: 'DELETE' }),

  // appointments
  getAppointments: (params) => request(`/appointments${qs(params)}`),
  getAppointment: (id) => request(`/appointments/${id}`),
  bookAppointment: (data) => request('/appointments', { method: 'POST', body: data }),
  rescheduleAppointment: (id, date, time) => request(`/appointments/${id}/reschedule`, { method: 'PATCH', body: { date, time } }),
  completeAppointment: (id, notes) => request(`/appointments/${id}/complete`, { method: 'PATCH', body: notes }),
  cancelAppointment: (id) => request(`/appointments/${id}/cancel`, { method: 'PATCH' }),
  setAppointmentStatus: (id, status) => request(`/appointments/${id}/status`, { method: 'PATCH', body: { status } }),
  checkIn: (id, note) => request(`/appointments/${id}/check-in`, { method: 'POST', body: { note } }),
  checkOut: (id, data = {}) => request(`/appointments/${id}/check-out`, { method: 'POST', body: data }),
  markNoShow: (id) => request(`/appointments/${id}/no-show`, { method: 'PATCH' }),
  setVideoLink: (id, link) => request(`/appointments/${id}/video-link`, { method: 'PATCH', body: { link } }),
  updateCarePlan: (id, data) => request(`/appointments/${id}/care-plan`, { method: 'PATCH', body: data }),

  // Partner dashboards (doctor, nurse, caretaker, baby care …): everything is for the signed-in professional only
  partnerOverview: (service) => request(`/partner/overview${qs({ service })}`),
  setAvailability: (online) => request('/partner/availability', { method: 'PATCH', body: { online } }),
  partnerCustomers: (service) => request(`/partner/customers${qs({ service })}`),
  partnerEarnings: () => request('/partner/earnings'),
  requestPayout: (amount) => request('/partner/payouts', { method: 'POST', body: amount ? { amount } : {} }),
  updateBank: (data) => request('/partner/bank', { method: 'PUT', body: data }),
  partnerTickets: () => request('/partner/tickets'),
  createTicket: (data) => request('/partner/tickets', { method: 'POST', body: data }),
  partnerDocuments: () => request('/partner/documents'),
  uploadDocument: (data) => request('/partner/documents', { method: 'POST', body: data }),
  documentFile: (id) => request(`/partner/documents/${id}/file`),
  deleteDocument: (id) => request(`/partner/documents/${id}`, { method: 'DELETE' }),
  partnerReviewSummary: () => request('/partner/reviews/summary'),
  adminDocumentFile: (providerId, docId) => request(`/admin/providers/${providerId}/documents/${docId}/file`),
  reviewDocument: (providerId, docId, data) => request(`/admin/providers/${providerId}/documents/${docId}`, { method: 'PATCH', body: data }),

  // admin
  getStats: () => request('/admin/stats'),
  getPatients: (params) => request(`/admin/patients${qs(params)}`),
  getPatient: (id) => request(`/admin/patients/${id}`),
  createPatient: (data) => request('/admin/patients', { method: 'POST', body: data }),
  updatePatient: (id, data) => request(`/admin/patients/${id}`, { method: 'PATCH', body: data }),
  getPayments: (params) => request(`/admin/payments${qs(params)}`),
  refundPayment: (id) => request(`/admin/payments/${id}/refund`, { method: 'POST' }),
  getPayouts: () => request('/admin/payouts'),
  processPayout: (providerId, reference) => request(`/admin/payouts/${providerId}`, { method: 'POST', body: { reference } }),
  recordCommission: (providerId, data) => request(`/admin/payouts/${providerId}/commission`, { method: 'POST', body: data }),

  // catalog
  getSpecializations: () => request('/specializations', { auth: false }),
  createSpecialization: (data) => request('/specializations', { method: 'POST', body: data }),
  updateSpecialization: (id, data) => request(`/specializations/${id}`, { method: 'PUT', body: data }),
  getServices: (params) => request(`/services${qs(params)}`, { auth: false }),
  createService: (data) => request('/services', { method: 'POST', body: data }),
  updateService: (id, data) => request(`/services/${id}`, { method: 'PUT', body: data }),
  deleteService: (id) => request(`/services/${id}`, { method: 'DELETE' }),

  // reviews
  getReviews: (params) => request(`/reviews${qs(params)}`, { auth: false }),
  createReview: (appointmentId, rating, comment) => request('/reviews', { method: 'POST', body: { appointmentId, rating, comment } }),

  // website content stored in the database (testimonials, cities, jobs ...)
  getContent: (key) => request(`/content/${key}`, { auth: false }),
  saveContent: (key, items) => request(`/content/${key}`, { method: 'PUT', body: { items } }),

  // emergency requests
  createEmergency: (data) => request('/emergency', { method: 'POST', body: data }),
  getEmergencies: () => request('/emergency'),
  updateEmergency: (id, data) => request(`/emergency/${id}`, { method: 'PATCH', body: data }),

  // job applications
  applyForJob: (data) => request('/applications', { method: 'POST', body: data, auth: false }),
  getApplications: () => request('/applications'),
  updateApplication: (id, status) => request(`/applications/${id}`, { method: 'PATCH', body: { status } }),

  // enquiries / callback requests
  createEnquiry: (data) => request('/enquiries', { method: 'POST', body: data }),
  // PIN code -> city, district, state and post offices (works for every PIN code in India)
  pincode: (pin) => request(`/pincode/${encodeURIComponent(pin)}`, { auth: false }),
  trackEnquiry: (code, phone) => request(`/enquiries/track${qs({ code, phone })}`, { auth: false }),
  myEnquiries: () => request('/enquiries/mine'),
  cancelEnquiry: (id, phone) => request(`/enquiries/${id}/cancel`, { method: 'PATCH', body: { phone } }),
  getEnquiries: (params) => request(`/enquiries${qs(params)}`),
  updateEnquiry: (id, data) => request(`/enquiries/${id}`, { method: 'PATCH', body: data }),
  // routing requests to professionals
  openRequests: () => request('/enquiries/open'),
  acceptRequest: (id, data = {}) => request(`/enquiries/${id}/accept`, { method: 'POST', body: data }),
  declineRequest: (id) => request(`/enquiries/${id}/decline`, { method: 'POST' }),
  requestMatches: (id) => request(`/enquiries/${id}/matches`),
  assignRequest: (id, data) => request(`/enquiries/${id}/assign`, { method: 'POST', body: data }),
  broadcastRequest: (id, on = true) => request(`/enquiries/${id}/broadcast`, { method: 'POST', body: { on } }),
};

export default api;

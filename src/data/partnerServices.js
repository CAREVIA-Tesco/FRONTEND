// Service-based partner dashboards (keep in step with Backend/src/utils/partnerServices.js).
// The backend decides which services a professional may open (GET /api/partner/overview); this file only holds
// what each dashboard looks like: icon, wording and which menu items it shows.
import {
  LayoutDashboard, User, Calendar, BarChart3, Star, Settings, Inbox, ClipboardList, CalendarClock,
  Wallet, Users, FileCheck2, LifeBuoy, Bell, Stethoscope, Syringe, HeartHandshake, Baby, Activity, FlaskConical, Timer,
} from 'lucide-react';

export const SERVICE_LOOK = {
  doctor: { icon: Stethoscope, people: 'Patients', person: 'Patient', history: 'Patient History', bookings: 'Appointments', tagline: "Here's what's happening with your practice today." },
  'nurse-care': { icon: Syringe, people: 'Patients', person: 'Patient', history: 'Patient History', bookings: 'Bookings', tagline: 'Your nursing shifts, patients and earnings at a glance.' },
  'care-taker': { icon: HeartHandshake, people: 'Customers', person: 'Customer', history: 'Customer History', bookings: 'Bookings', tagline: 'Your care schedules, customers and earnings at a glance.' },
  'baby-care': { icon: Baby, people: 'Families', person: 'Family', history: 'Customer History', bookings: 'Bookings', tagline: 'Your baby care shifts, families and earnings at a glance.' },
  physiotherapy: { icon: Activity, people: 'Patients', person: 'Patient', history: 'Patient History', bookings: 'Sessions', tagline: 'Your physiotherapy sessions and earnings at a glance.' },
  'lab-tests': { icon: FlaskConical, people: 'Customers', person: 'Customer', history: 'Customer History', bookings: 'Bookings', tagline: 'Your sample collections and earnings at a glance.' },
};
export const lookOf = (key) => SERVICE_LOOK[key] || SERVICE_LOOK.doctor;

// check-in / check-out: care duty always; doctor & physiotherapy only on home visits (same rule as the backend)
export const usesAttendance = (service, apt) => !!service?.attendance && (!service.attendanceVisits || service.attendanceVisits.includes(apt?.consultationType || ''));

// Menu for one dashboard. Only the sections that belong to the service are listed.
export function partnerNav(service, { requestBadge = 0, profile } = {}) {
  const key = service?.key || 'doctor';
  const look = lookOf(key);
  if (key === 'doctor') {
    const offers = service?.offers || profile?.offers || {};
    const anyOffer = offers.home || offers.clinic || offers.online;
    return [
      { key: 'Dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { key: 'Appointments', label: 'Appointments', icon: Calendar },
      { key: 'Availability', label: 'Availability & Hours', icon: CalendarClock },
      { key: 'Care Requests', label: 'Care Requests', icon: Inbox, badge: requestBadge },
      // walk-in clinic register: only for doctors who see patients at a clinic
      ...(!anyOffer || offers.clinic ? [{ key: 'Patient Visits', label: 'Clinic Visits', icon: ClipboardList }] : []),
      { key: 'Patient History', label: 'Patient History', icon: Users },
      { key: 'Earnings & Payouts', label: 'Earnings & Payouts', icon: Wallet },
      { key: 'Analytics', label: 'Analytics', icon: BarChart3 },
      { key: 'Reviews', label: 'Ratings & Reviews', icon: Star },
      { key: 'Documents', label: 'Documents', icon: FileCheck2 },
      { key: 'Notifications', label: 'Notifications', icon: Bell },
      { key: 'Help & Support', label: 'Help & Support', icon: LifeBuoy },
      { key: 'My Profile', label: 'My Profile', icon: User },
      { key: 'Settings', label: 'Settings', icon: Settings },
    ];
  }
  return [
    { key: 'Dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { key: 'Bookings', label: look.bookings, icon: Calendar },
    ...(service?.attendance ? [{ key: 'Shifts & Attendance', label: key === 'physiotherapy' ? 'Sessions & Attendance' : 'Shifts & Attendance', icon: Timer }] : []),
    { key: 'Care Requests', label: 'Care Requests', icon: Inbox, badge: requestBadge },
    { key: 'Customers', label: look.history, icon: Users },
    { key: 'Earnings & Payouts', label: 'Earnings & Payouts', icon: Wallet },
    { key: 'Reviews', label: 'Ratings & Reviews', icon: Star },
    { key: 'Documents', label: 'Documents', icon: FileCheck2 },
    { key: 'Notifications', label: 'Notifications', icon: Bell },
    { key: 'Help & Support', label: 'Help & Support', icon: LifeBuoy },
    { key: 'My Profile', label: 'My Profile', icon: User },
    { key: 'Settings', label: 'Settings', icon: Settings },
  ];
}

// notification links say ?tab=Appointments; a care dashboard calls that tab Bookings (and the other way round)
export function tabFor(serviceKey, tab) {
  if (!tab) return tab;
  if (serviceKey && serviceKey !== 'doctor') {
    if (tab === 'Appointments') return 'Bookings';
    if (tab === 'Patient Visits' || tab === 'Availability' || tab === 'Analytics') return 'Dashboard';
    if (tab === 'Patient History') return 'Customers';
  } else {
    if (tab === 'Bookings') return 'Appointments';
    if (tab === 'Customers') return 'Patient History';
    if (tab === 'Shifts & Attendance') return 'Appointments';
  }
  return tab;
}

// the services a professional picks on Professional Login / Register (same keys as the dashboards above)
export const PARTNER_SERVICE_OPTIONS = [
  { key: 'doctor', label: 'Doctor Consultation' },
  { key: 'nurse-care', label: 'Nurse Care' },
  { key: 'care-taker', label: 'Caretaker' },
  { key: 'baby-care', label: 'Baby Care' },
  { key: 'physiotherapy', label: 'Physiotherapy' },
  { key: 'lab-tests', label: 'Lab Tests' },
];
export const serviceLabel = (key) => PARTNER_SERVICE_OPTIONS.find((o) => o.key === key)?.label || key;

// the main dashboard of a profession (used if the server cannot be asked)
const PROFESSION_SERVICE = { Nurse: 'nurse-care', Caretaker: 'care-taker', Physiotherapist: 'physiotherapy', 'Lab Centre': 'lab-tests' };
export const defaultServiceFor = (profession) => PROFESSION_SERVICE[profession] || 'doctor';

const STORE_KEY = 'carevaa_partner_service';
export const savedService = () => { try { return localStorage.getItem(STORE_KEY) || ''; } catch { return ''; } };
export const saveService = (k) => { try { localStorage.setItem(STORE_KEY, k); } catch { /* private mode */ } };

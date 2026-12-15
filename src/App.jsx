import React, { lazy, Suspense } from 'react';
// Admin panel, dashboards and the professional sign-up form load only when opened, so public pages stay light
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Home from './pages/Home.jsx';
const DoctorDashboard = lazy(() => import('./pages/DoctorDashboard.jsx'));
import DoctorLogin from './pages/DoctorLogin.jsx';
const AdminApp = lazy(() => import('./admin/AdminApp.tsx'));
const PatientDashboard = lazy(() => import('./pages/PatientDashboard.jsx'));
const ProfessionalOnboarding = lazy(() => import('./pages/ProfessionalOnboarding.jsx'));
import Physiotherapy from './pages/Physiotherapy.jsx';

import BabyCare from './pages/BabyCare.jsx';
import CareTaker from './pages/CareTaker.jsx';
import DoctorVisit from './pages/DoctorVisit.jsx';
import About from './pages/About.jsx';
import Blog from './pages/Blog.jsx';
import Login from './pages/Login.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
import FindJobs from './pages/FindJobs.jsx';
import NurseCare from './pages/NurseCare.jsx';
import HomeDoctor from './pages/HomeDoctor.jsx';
import Ayurveda from './pages/Ayurveda.jsx';
import Doctors from './pages/Doctors.jsx';
import Contact from './pages/Contact.jsx';
import TrackRequest from './pages/TrackRequest.jsx';
import BlogPost from './pages/BlogPost.jsx';
import ServicesPage from './pages/ServicesPage.jsx';
import ServiceDetail from './pages/ServiceDetail';
import ThemeLoader from './components/ThemeLoader.jsx';
import ScrollToTop from './components/ScrollToTop.jsx';
const VisitSummary = lazy(() => import('./pages/VisitSummary.jsx'));
import ProfessionalProfile from './pages/ProfessionalProfile.jsx';
import CityCare from './pages/CityCare.jsx';
import Reviews from './pages/Reviews.jsx';
import Testimonials from './pages/Testimonials.jsx';
import LegalPage from './pages/LegalPage.jsx';
import ThankYou from './pages/ThankYou.jsx';
const PatientRegistration = lazy(() => import('./pages/PatientRegistration.jsx'));
import BusinessPartnerRegister from './pages/BusinessPartnerRegister.jsx';
import { BookNowProvider } from './components/BookNow.jsx';

export default function App() {
  return (
    <Router>
      <ThemeLoader />
      <ScrollToTop />
      <BookNowProvider>
      <Suspense fallback={<div className="min-h-screen grid place-items-center text-sm text-gray-500" role="status">Loading…</div>}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/physiotherapy" element={<Physiotherapy />} />
        <Route path="/baby-care" element={<BabyCare />} />
        <Route path="/care-taker" element={<CareTaker />} />
        <Route path="/doctor-visit" element={<DoctorVisit />} />
        <Route path="/general-medicine" element={<Navigate to="/doctor-visit" replace />} />
        <Route path="/about" element={<About />} />
        <Route path="/blog" element={<Blog />} />
        <Route path="/blog/:slug" element={<BlogPost />} />
        <Route path="/services" element={<ServicesPage />} />
        <Route path="/services/:key" element={<ServiceDetail />} />
        <Route path="/contact" element={<Contact />} />
        {/* the Partner With Us page was removed – old links go to the home page */}
        <Route path="/partner" element={<Navigate to="/business-partner/register" replace />} />
        <Route path="/business-partner/register" element={<BusinessPartnerRegister />} />
        <Route path="/track" element={<TrackRequest />} />
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/hire-professional" element={<Navigate to="/" replace />} />
        <Route path="/jobs" element={<FindJobs />} />
        <Route path="/nurse-care" element={<NurseCare />} />
        <Route path="/home-doctor" element={<HomeDoctor />} />
        <Route path="/ayurveda" element={<Ayurveda />} />
        <Route path="/bhs" element={<Navigate to="/services" replace />} />
        <Route path="/doctors" element={<Doctors />} />
        <Route path="/doctors/:id" element={<ProfessionalProfile />} />
        <Route path="/cities/:city" element={<CityCare />} />
        <Route path="/cities/:city/:serviceKey" element={<CityCare />} />
        <Route path="/reviews" element={<Reviews />} />
        <Route path="/testimonials" element={<Testimonials />} />
        <Route path="/thank-you" element={<ThankYou />} />
        <Route path="/visit-summary/:id" element={<VisitSummary />} />
        <Route path="/refer" element={<Navigate to="/" replace />} />
        <Route path="/privacy-policy" element={<LegalPage contentKey="legal-privacy" fallbackTitle="Privacy Policy" />} />
        <Route path="/terms" element={<LegalPage contentKey="legal-terms" fallbackTitle="Terms & Conditions" />} />
        <Route path="/patient-rights" element={<LegalPage contentKey="legal-patient-rights" fallbackTitle="Patient Rights" />} />
        <Route path="/register-patient/:token" element={<PatientRegistration />} />
        <Route path="/patient-registration/:token" element={<PatientRegistration />} />
        <Route path="/doctor" element={<DoctorLogin />} />
        <Route path="/doctor/register" element={<DoctorLogin initialView="register" />} />
        <Route path="/doctor/dashboard" element={<DoctorDashboard />} />
        <Route path="/admin/*" element={<AdminApp />} />
        <Route path="/professional/onboarding" element={<ProfessionalOnboarding />} />
        <Route path="/patient/dashboard" element={<PatientDashboard />} />
      </Routes>
      </Suspense>
      </BookNowProvider>
    </Router>
  );
}

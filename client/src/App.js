import React, { useState, useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  useLocation,
} from "react-router-dom";

// Core Components
import Navbar from "./components/Navbar";
import Hero from "./components/LandingPage";
import Features from "./components/Features";
import HowItWorks from "./components/HowItWorks";
import ExploreJobs from "./components/ExploreJobs";
import About from "./components/About";
import JobDetails from "./components/JobDetails";
import ApplicationForm from "./components/ApplicationForm";
import Register from "./components/Register";
import Login from "./components/Login";
import MyApplications from "./components/MyApplications"; // component should fetch its own data now
import Profile from "./components/Profile";
import EmployerProfile from "./components/EmployerProfile";
import EmployerDashboard from "./components/EmployerDashboard"; // component should fetch its own data now
import MyPostedJobs from "./components/MyPostedJobs"; // component should fetch its own data now
import PostJobForm from "./components/PostJobForm";
import AdminConsole from "./components/AdminConsole";
import StatusPendingPage from "./components/StatusPendingPage";
import ViewApplicants from "./components/ViewApplicants";

// Helper to reset scroll position
const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

// Internal LandingPage Component
const LandingPageContent = () => (
  <>
    <Hero />
    <Features />
    <HowItWorks />
  </>
);

function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetch("/api/auth/check-session")
      .then((res) => {
        if (res.ok) {
          return res.json();
        }
        // If not ok, parse the JSON error body and reject the promise
        return res.json().then((err) => Promise.reject(err));
      })
      .then((data) => {
        // data.user will now have 'is_admin' and 'user_type'
        setCurrentUser(data.user);
      })
      .catch((error) => {
        setCurrentUser(null);
      })
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) {
    return (
      <div className="d-flex justify-content-center mt-5">
        <div className="spinner-border" />
      </div>
    );
  }

  // If user is logged in but status is not 'Verified' (and not an admin)
  if (
    currentUser &&
    !currentUser.is_admin &&
    (currentUser.status === "Pending" || currentUser.status === "Rejected")
  ) {
    return (
      <Router>
        <div className="App d-flex flex-column min-vh-100">
          <Navbar currentUser={currentUser} setCurrentUser={setCurrentUser} />
          <main className="flex-grow-1">
            <StatusPendingPage status={currentUser.status} />
          </main>
          <footer className="w-100 py-4 border-top bg-white mt-auto">
            <div className="container text-center">
              <p className="text-muted small mb-0">
                © 2025 JobHunt. All rights reserved.
              </p>
            </div>
          </footer>
        </div>
      </Router>
    );
  }

  return (
    <Router>
      <ScrollToTop />
      <div className="App d-flex flex-column min-vh-100">
        <Navbar currentUser={currentUser} setCurrentUser={setCurrentUser} />

        <main className="flex-grow-1">
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPageContent />} />
            <Route path="/explore" element={<ExploreJobs />} />
            <Route path="/about" element={<About />} />
            <Route
              path="/signup"
              element={<Register setCurrentUser={setCurrentUser} />}
            />
            <Route
              path="/login"
              element={<Login setCurrentUser={setCurrentUser} />}
            />

            {/* ADMIN ROUTE: Check is_admin flag */}
            <Route
              path="/admin/dashboard"
              element={
                currentUser?.is_admin ? (
                  <AdminConsole />
                ) : (
                  <Login setCurrentUser={setCurrentUser} />
                )
              }
            />

            {/* EMPLOYER ROUTES: Check user_type === 'E' */}
            <Route
              path="/profile"
              element={
                currentUser?.user_type === "E" ? (
                  <EmployerProfile isPublicView={false} />
                ) : (
                  <Profile />
                )
              }
            />

            <Route
              path="/employer-dashboard"
              element={
                currentUser?.user_type === "E" ? (
                  <EmployerDashboard />
                ) : (
                  <Login setCurrentUser={setCurrentUser} />
                )
              }
            />

            <Route
              path="/employer/jobs"
              element={
                currentUser?.user_type === "E" ? (
                  <MyPostedJobs />
                ) : (
                  <Login setCurrentUser={setCurrentUser} />
                )
              }
            />

            <Route
              path="/employer/post-job"
              element={
                currentUser?.user_type === "E" ? (
                  <PostJobForm />
                ) : (
                  <Login setCurrentUser={setCurrentUser} />
                )
              }
            />

            <Route
              path="/employer/jobs/:jobId/applicants"
              element={
                currentUser?.user_type === "E" ? (
                  <ViewApplicants />
                ) : (
                  <Login setCurrentUser={setCurrentUser} />
                )
              }
            />
            {/* APPLICANT ROUTES: Check user_type === 'A' */}
            <Route
              path="/my-applications"
              element={
                currentUser?.user_type === "A" ? (
                  <MyApplications />
                ) : (
                  <Login setCurrentUser={setCurrentUser} />
                )
              }
            />

            <Route
              path="/apply/:id"
              element={
                currentUser?.user_type === "A" ? (
                  <ApplicationForm currentUser={currentUser} />
                ) : (
                  <Login setCurrentUser={setCurrentUser} />
                )
              }
            />

            {/* Shared Routes */}
            <Route
              path="/employer-profile/:id"
              element={<EmployerProfile isPublicView={true} />}
            />
            <Route path="/job/:id" element={<JobDetails />} />
          </Routes>
        </main>

        <footer className="w-100 py-4 border-top bg-white mt-auto">
          <div className="container text-center">
            <p className="text-muted small mb-0">
              © 2025 JobHunt. All rights reserved.
            </p>
          </div>
        </footer>
      </div>
    </Router>
  );
}

export default App;

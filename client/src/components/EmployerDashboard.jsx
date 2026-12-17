import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';

const EmployerDashboard = () => {
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState({
    total_jobs: 0,
    active_jobs: 0,
    total_applications: 0,
    pending_applications: 0,
  });
  const [recentApplications, setRecentApplications] = useState([]);
  const [activeJobs, setActiveJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [
          statsResponse,
          profileResponse,
          appsResponse,
          jobsResponse,
        ] = await Promise.all([
          fetch("/api/dashboard/stats"),
          fetch("/api/profile"),
          fetch("/api/dashboard/recent-applications"),
          fetch("/api/dashboard/active-jobs"),
        ]);

        if (!statsResponse.ok || !profileResponse.ok || !appsResponse.ok || !jobsResponse.ok) {
          throw new Error("Failed to load all dashboard data.");
        }

        const statsData = await statsResponse.json();
        const profileData = await profileResponse.json();
        const appsData = await appsResponse.json();
        const jobsData = await jobsResponse.json();

        setStats(statsData);
        setUser(profileData);
        setRecentApplications(appsData);
        setActiveJobs(jobsData);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const statCards = [
    { 
      label: "Total Jobs", 
      value: stats.total_jobs,
      icon: "bi-briefcase", 
      color: "text-primary", 
      bg: "bg-primary-soft", 
      badge: "Total Posted" 
    },
    { 
      label: "Active Jobs", 
      value: stats.active_jobs,
      icon: "bi-check-circle", 
      color: "text-success", 
      bg: "bg-success-soft", 
      badge: "Live now" 
    },
    { 
      label: "Applications", 
      value: stats.total_applications,
      icon: "bi-file-earmark-text", 
      color: "text-info", 
      bg: "bg-info-soft", 
      badge: "Received" 
    },
    { 
      label: "Pending Review", 
      value: stats.pending_applications,
      icon: "bi-clock-history", 
      color: "text-warning", 
      bg: "bg-warning-soft", 
      badge: "Action needed" 
    },
  ];

  if (loading) return <div className="text-center py-5">Loading Dashboard...</div>;
  if (error) return <div className="alert alert-danger container my-5">Error: {error}</div>;

  return (
    <div className="min-vh-100 bg-light py-4 text-start">
      <div className="container">
        {/* Welcome Banner */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-4 p-5 mb-5 text-center text-white shadow-lg"
          style={{ background: 'linear-gradient(135deg, #312C85 0%, #0F172B 100%)' }}
        >
          <h1 className="display-5 fw-bold mb-3">Welcome back, {user?.first_name || 'Employer'}</h1>
          <p className="lead opacity-75 mb-4 mx-auto" style={{ maxWidth: '600px' }}>
            Manage your job postings and review applications from talented candidates. Your dashboard is ready for you.
          </p>
          <div className="d-flex justify-content-center gap-3">
            <Link to="/employer/post-job" className="btn btn-light px-4 py-2 fw-bold text-dark rounded-3">
              <i className="bi bi-plus-lg me-2"></i>Post New Job
            </Link>
            <Link to="/employer/jobs" className="btn btn-outline-light px-4 py-2 fw-bold rounded-3">
              View Posted Jobs
            </Link>
          </div>
        </motion.div>

        {/* Dynamic Stats Grid */}
        <div className="row g-4 mb-5">
          {statCards.map((stat, index) => (
            <div className="col-md-6 col-lg-3" key={index}>
              <div className="card border-0 shadow-sm p-4 h-100 rounded-4">
                <div className="d-flex justify-content-between align-items-start mb-3">
                  <div className={`p-3 rounded-3 ${stat.bg} ${stat.color}`}>
                    <i className={`bi ${stat.icon} fs-4`}></i>
                  </div>
                  <span className="badge bg-light text-muted border px-2 py-1 small">{stat.badge}</span>
                </div>
                <h2 className="fw-bold mb-1">{stat.value}</h2>
                <p className="text-muted small mb-0 fw-medium">{stat.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Activity Sections */}
        <div className="row g-4">
          {/* Recent Applications Preview */}
          <div className="col-lg-6">
            <div className="card border-0 shadow-sm p-4 rounded-4 h-100">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="fw-bold mb-0">Recent Applications</h5>
                <Link to="/employer/jobs" className="text-primary small text-decoration-none fw-bold">View All <i className="bi bi-arrow-right"></i></Link>
              </div>
              <div>
                {recentApplications.length > 0 ? (
                  <ul className="list-group list-group-flush">
                    {recentApplications.map(app => (
                      <li key={app.application_id} className="list-group-item d-flex justify-content-between align-items-center px-0">
                        <div>
                          <p className="fw-bold mb-0">{app.applicant_name}</p>
                          <p className="small text-muted mb-0">
                            Applied for <Link to={`/employer/jobs/${app.job_id}/applicants`} className="text-decoration-none">{app.job_title}</Link>
                          </p>
                        </div>
                        <span className="small text-muted">{new Date(app.application_date).toLocaleDateString()}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="text-center py-5 opacity-50">
                    <i className="bi bi-file-earmark-text display-4 mb-3 d-block"></i>
                    <h6 className="fw-bold mb-1">No applications yet</h6>
                    <p className="small">When candidates apply, they will appear here.</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Active Jobs Preview */}
          <div className="col-lg-6">
            <div className="card border-0 shadow-sm p-4 rounded-4 h-100">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="fw-bold mb-0">Your Active Jobs</h5>
                <Link to="/employer/jobs" className="text-primary small text-decoration-none fw-bold">View All <i className="bi bi-arrow-right"></i></Link>
              </div>
              <div>
                {activeJobs.length > 0 ? (
                  <ul className="list-group list-group-flush">
                    {activeJobs.map(job => (
                      <li key={job.job_id} className="list-group-item d-flex justify-content-between align-items-center px-0">
                        <div>
                          <Link to={`/employer/jobs/${job.job_id}/applicants`} className="fw-bold mb-0 text-dark text-decoration-none">{job.title}</Link>
                          <p className="small text-muted mb-0">
                            {job.no_of_applicants} {job.no_of_applicants === 1 ? 'applicant' : 'applicants'}
                          </p>
                        </div>
                        <Link to={`/employer/jobs/${job.job_id}/applicants`} className="btn btn-sm btn-outline-secondary">View</Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="text-center py-5 opacity-50">
                    <i className="bi bi-briefcase display-4 mb-3 d-block"></i>
                    <h6 className="fw-bold mb-1">No active jobs posted</h6>
                    <p className="small mb-4">Create a job posting to find great talent.</p>
                    <Link to="/employer/post-job" className="btn btn-primary px-4 fw-bold rounded-3" style={{ backgroundColor: '#5a46e5' }}>Post a Job</Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmployerDashboard;
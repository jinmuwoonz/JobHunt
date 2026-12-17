import React, { useState, useEffect, useMemo } from "react";
import { useParams, Link, useLocation } from "react-router-dom";
import { motion } from "framer-motion";

const JobDetails = () => {
  const { id } = useParams();
  const { pathname } = useLocation();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    const fetchJobDetails = async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/jobs/${id}`);
        if (!response.ok) {
          throw new Error("Job Not Found");
        }
        const data = await response.json();
        setJob(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchJobDetails();
  }, [id]);

  const requirementsList = useMemo(() => {
    if (!job?.requirements) return [];
    // Split by newline and filter out any empty strings
    return job.requirements.split("\\n").filter((req) => req.trim() !== "");
  }, [job]);

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <h2>Loading...</h2>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container py-5 text-center">
        <h2 className="text-muted">{error}</h2>
        <Link to="/explore" className="btn btn-primary mt-3">
          Return to Search
        </Link>
      </div>
    );
  }

  if (!job) {
    return null; // Or some other placeholder
  }

  return (
    <div
      className="min-vh-100 d-flex flex-column text-start"
      style={{ backgroundColor: "#f8f9fa" }}
    >
      <div className="container py-5 flex-grow-1">
        <Link
          to="/explore"
          className="text-decoration-none text-secondary mb-4 d-inline-block fw-medium"
        >
          <i className="bi bi-arrow-left me-2"></i> Back to Jobs
        </Link>

        {/* Main Job Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card border-0 shadow-sm p-4 mb-4"
          style={{ borderRadius: "20px" }}
        >
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
            <div>
              <h1 className="fw-bold mb-1 h2">{job.title}</h1>
              <p className="text-primary fw-medium fs-5 mb-3">
                {job.business_title || `${job.first_name} ${job.last_name}`}
              </p>
              <div className="d-flex flex-wrap gap-4 small text-muted">
                <span>
                  <i className="bi bi-geo-alt me-2 text-primary"></i>
                  {job.location}
                </span>
                <span>
                  <i className="bi bi-wallet2 me-2 text-primary"></i>
                  {job.salary_range}
                </span>
                <span>
                  <i className="bi bi-clock me-2 text-primary"></i>
                  {job.employment_type_name}
                </span>
                {job.status === "Open" && (
                  <span className="text-success fw-bold">
                    <i className="bi bi-check-circle-fill me-1"></i>Open
                  </span>
                )}
                {job.status === "Closed" && (
                  <span className="text-danger fw-bold">
                    <i className="bi bi-check-circle-fill me-1"></i>Closed
                  </span>
                )}
              </div>
            </div>
            {job.is_applied ? (
              <motion.button
                disabled
                className="btn btn-success px-5 py-2 fw-bold shadow-sm"
                style={{ borderRadius: "12px", border: "none" }}
              >
                Applied
              </motion.button>
            ) : (
              <Link
                to={`/apply/${job.job_id}`}
                className="text-decoration-none"
              >
                <motion.button
                  whileHover={{
                    backgroundColor: "#000000",
                    color: "#ffffff",
                    scale: 1.02,
                  }}
                  whileTap={{ scale: 0.95 }}
                  className="btn text-white px-5 py-2 fw-bold shadow-sm"
                  style={{
                    backgroundColor: "#5a46e5",
                    borderRadius: "12px",
                    border: "none",
                  }}
                >
                  Apply for this Job
                </motion.button>
              </Link>
            )}
          </div>
        </motion.div>

        <div className="row g-4">
          <div className="col-lg-8">
            <div
              className="card border-0 shadow-sm p-4 mb-4"
              style={{ borderRadius: "20px" }}
            >
              <h5 className="fw-bold mb-3 border-bottom pb-2">
                Job Description
              </h5>
              <p className="text-muted" style={{ lineHeight: "1.8" }}>
                {job.description}
              </p>
            </div>
            <div
              className="card border-0 shadow-sm p-4"
              style={{ borderRadius: "20px" }}
            >
              <h5 className="fw-bold mb-3 border-bottom pb-2">Requirements</h5>
              <ul
                className="text-muted ps-3 mb-0"
                style={{ lineHeight: "2.2" }}
              >
                {requirementsList.map((req, index) => (
                  <li key={index}>{req}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* SIDEBAR */}
          <div className="col-lg-4">
            <div
              className="card border-0 shadow-sm p-4 h-100 bg-white"
              style={{ borderRadius: "20px" }}
            >
              <h5 className="fw-bold mb-3 border-bottom pb-2 text-dark">
                About {job.business_title || "the Business"}
              </h5>
              <p className="text-muted small mb-4">
                {job.business_description || "No description provided."}
              </p>

              {job.business_website && (
                <div className="mb-4">
                  <a
                    href={job.business_website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-light w-100 fw-bold border py-2"
                  >
                    Visit Website{" "}
                    <i className="bi bi-box-arrow-up-right ms-2"></i>
                  </a>
                </div>
              )}

              <div className="bg-light p-3 rounded-3">
                <div className="d-flex align-items-center">
                  <img
                    src={
                      job.profile_picture
                        ? `http://127.0.0.1:5000/static/${job.profile_picture}`
                        : "https://via.placeholder.com/150"
                    }
                    alt={`${job.first_name} ${job.last_name}`}
                    className="rounded-circle me-3"
                    style={{
                      width: "60px",
                      height: "60px",
                      objectFit: "cover",
                    }}
                  />
                  <div>
                    <h6 className="fw-bold mb-0">{`${job.first_name} ${job.last_name}`}</h6>
                    <p className="text-muted small mb-0">
                      {job.position_title}
                    </p>
                  </div>
                </div>
                <hr />
                <div className="text-muted small">
                  <p className="mb-2">
                    <i className="bi bi-envelope-fill me-2 text-primary"></i>
                    {job.email}
                  </p>
                  <p className="mb-0">
                    <i className="bi bi-telephone-fill me-2 text-primary"></i>
                    {job.phone_number}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default JobDetails;

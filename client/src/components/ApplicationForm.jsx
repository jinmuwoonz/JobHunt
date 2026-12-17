import React, { useState, useEffect, useRef, useCallback } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

const ApplicationForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const MAX_COVER_LETTER = 500;

  const [job, setJob] = useState(null);
  const [formData, setFormData] = useState({ name: "", email: "", phone: "" });
  const [coverLetter, setCoverLetter] = useState("");
  const [fileName, setFileName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const handleFileChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      const maxSizeInBytes = 10 * 1024 * 1024;

      if (file.size > maxSizeInBytes) {
        if (window.Swal) {
          window.Swal.fire({
            icon: 'error',
            title: 'File Too Large',
            text: 'Please upload a resume smaller than 10MB.',
            confirmButtonColor: '#d33'
          });
        } else {
          alert("File is too large. Please upload a resume smaller than 10MB.");
        }
        
        event.target.value = null;
        setFileName(""); 
        return; 
      }

      setFileName(file.name);
    }
  };

  const fetchInitialData = useCallback(async () => {
    try {
      const [jobRes, profileRes] = await Promise.all([
        fetch(`/api/jobs/${id}`),
        fetch("/api/profile/"),
      ]);

      if (!jobRes.ok) throw new Error("Job not found.");
      const jobData = await jobRes.json();
      setJob(jobData);

      if (profileRes.ok) {
        const profileData = await profileRes.json();
        setFormData({
          name: `${profileData.first_name || ""} ${
            profileData.middle_name || ""
          } ${profileData.last_name || ""}`
            .trim()
            .replace(/  +/g, " "),
          email: profileData.email || "",
          phone: profileData.phone_number || "",
        });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!fileInputRef.current?.files[0]) {
      window.Swal?.fire(
        "Resume Required",
        "Please upload your resume to apply.",
        "warning"
      );
      return;
    }

    window.Swal?.fire({
      title: "Confirm Submission",
      html: "This action cannot be undone. <br/> While you can withdraw and delete later, the employer may still see your application.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#5a46e5",
      cancelButtonColor: "#6c757d",
      confirmButtonText: "Yes, submit it!",
      cancelButtonText: "Cancel",
    }).then(async (result) => {
      if (result.isConfirmed) {
        const submissionData = new FormData();
        submissionData.append("resume", fileInputRef.current.files[0]);
        submissionData.append("cover_letter", coverLetter);

        try {
          const response = await fetch(`/api/jobs/${id}/apply`, {
            method: "POST",
            body: submissionData,
          });

          const result = await response.json();
          if (!response.ok)
            throw new Error(result.message || "Submission failed.");

          window.Swal?.fire({
            title: "Application Submitted!",
            text: result.message,
            icon: "success",
            confirmButtonColor: "#5a46e5",
          }).then(() => navigate("/my-applications"));
        } catch (err) {
          window.Swal?.fire("Error", err.message, "error");
        }
      }
    });
  };

  if (loading) return <div className="text-center p-5">Loading Form...</div>;
  if (error)
    return <div className="text-center p-5 text-danger">Error: {error}</div>;
  if (!job) return null;

  return (
    <div
      className="min-vh-100 d-flex flex-column"
      style={{
        background: "linear-gradient(180deg, #f8f9ff 0%, #ffffff 100%)",
      }}
    >
      <div className="container py-5 flex-grow-1">
        <Link
          to={`/job/${id}`}
          className="text-decoration-none text-secondary mb-4 d-inline-block small fw-medium"
        >
          <i className="bi bi-arrow-left me-2"></i> Back to Job Details
        </Link>

        <div className="text-center mb-5">
          <h2 className="fw-bold mb-1">{job.title}</h2>
          <p className="text-muted mb-3">
            {job.business_title || `${job.first_name} ${job.last_name}`}
          </p>
          <div className="d-flex justify-content-center flex-wrap gap-3 small text-muted">
            <div className="px-3 py-1 bg-white border rounded-pill">
              <i className="bi bi-geo-alt me-1 text-primary"></i> {job.location}
            </div>
            <div className="px-3 py-1 bg-white border rounded-pill">
              <i className="bi bi-wallet2 me-1 text-primary"></i>{" "}
              {job.salary_range}
            </div>
            <div className="px-3 py-1 bg-white border rounded-pill">
              <i className="bi bi-clock me-1 text-primary"></i>{" "}
              {job.employment_type_name}
            </div>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card border-0 shadow-sm mx-auto"
          style={{ maxWidth: "800px", borderRadius: "24px" }}
        >
          <div
            style={{
              height: "6px",
              width: "100%",
              background: "linear-gradient(90deg, #5a46e5 0%, #ff4bb4 100%)",
              borderTopLeftRadius: "24px",
              borderTopRightRadius: "24px",
            }}
          ></div>
          <div className="card-body p-4 p-md-5">
            <h4 className="fw-bold text-center mb-1">
              Complete Your Application
            </h4>
            <p className="text-muted text-center mb-5 small">
              Please fill out the form below to apply.
            </p>
            <form onSubmit={handleSubmit}>
              <div className="mb-4">
                <label className="form-label small fw-bold text-secondary">
                  Full Name
                </label>
                <input
                  type="text"
                  name="name"
                  className="form-control bg-light border-0 py-3 px-4 shadow-none"
                  placeholder={formData.name}
                  readOnly
                  required
                />
              </div>
              <div className="row mb-4">
                <div className="col-md-6">
                  <label className="form-label small fw-bold text-secondary">
                    Email Address
                  </label>
                  <input
                    type="email"
                    name="email"
                    className="form-control bg-light border-0 py-3 px-4 shadow-none"
                    placeholder={formData.email}
                    readOnly
                    required
                  />
                </div>
                <div className="col-md-6 mt-4 mt-md-0">
                  <label className="form-label small fw-bold text-secondary">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    className="form-control bg-light border-0 py-3 px-4 shadow-none"
                    placeholder={formData.phone}
                    readOnly
                    required
                  />
                </div>
              </div>
              <div className="mb-4">
                <label className="form-label small fw-bold text-secondary">
                  Resume / CV
                </label>
                <div
                  onClick={() => fileInputRef.current.click()}
                  className="border border-2 border-dashed rounded-4 p-5 text-center bg-light"
                  style={{ cursor: "pointer", borderColor: "#dee2e6" }}
                >
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    className="d-none"
                    accept=".pdf"
                    required
                  />
                  <i className="bi bi-upload fs-3 text-muted mb-3 d-block"></i>
                  <p className="mb-1 fw-bold">
                    <span className="text-primary text-decoration-underline">
                      Click to upload
                    </span>{" "}
                    or drag and drop
                  </p>
                  <p className="text-muted small mb-0">PDF file only</p>
                  {fileName && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="mt-3 text-success fw-bold small"
                    >
                      <i className="bi bi-check-circle-fill me-2"></i>Attached:{" "}
                      {fileName}
                    </motion.div>
                  )}
                </div>
              </div>

              <div className="mb-5">
                <div className="d-flex justify-content-between">
                    <label className="form-label small fw-bold text-secondary">
                    Cover Letter{" "}
                    </label>
                    <span className="small text-muted" style={{ fontSize: '0.75rem' }}>
                        {coverLetter.length} / {MAX_COVER_LETTER}
                    </span>
                </div>
                <textarea
                  className="form-control bg-light border-0 py-3 px-4 shadow-none"
                  rows="5"
                  placeholder="Tell us why you're a great fit for this role..."
                  value={coverLetter}
                  maxLength={MAX_COVER_LETTER}
                  onChange={(e) => setCoverLetter(e.target.value)}
                  required
                ></textarea>
              </div>

              <button
                type="submit"
                className="btn btn-dark w-100 py-3 fw-bold rounded-3 d-flex align-items-center justify-content-center gap-2 shadow"
              >
                Submit Application <i className="bi bi-send-fill small"></i>
              </button>
            </form>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default ApplicationForm;
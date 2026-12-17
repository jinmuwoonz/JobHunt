import React, { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import * as bootstrap from "bootstrap"; 


const formatDate = (dateString) => {
  const options = { year: "numeric", month: "long", day: "numeric" };
  return new Date(dateString).toLocaleDateString(undefined, options);
};

const parseSalary = (salaryRange) => {
  if (!salaryRange || typeof salaryRange !== "string") return [null, null];
  const parts = salaryRange
    .replace(/,/g, "")
    .split("-")
    .map((part) => parseInt(part.trim(), 10));
  return [parts[0] || null, parts[1] || null];
};

const MyPostedJobs = () => {
  const [myJobs, setMyJobs] = useState([]);
  const [jobTypes, setJobTypes] = useState([]);
  const [editingJob, setEditingJob] = useState(null);
  const [deletingJobId, setDeletingJobId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Reference for active tooltips to clean them up properly
  const tooltipTriggerList = useRef([]);

  // --- LIMITS CONSTANTS ---
  const MAX_TITLE = 150;
  const MAX_LOCATION = 50;
  const MAX_DESC = 1000;
  const MAX_REQS = 500;

  // Fetch jobs and job types on component mount
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [jobsResponse, typesResponse] = await Promise.all([
          fetch("/api/dashboard/jobs"),
          fetch("/api/jobs/types"),
        ]);

        if (!jobsResponse.ok) throw new Error("Failed to fetch jobs.");
        const jobsData = await jobsResponse.json();
        setMyJobs(jobsData);

        if (typesResponse.ok) {
          const typesData = await typesResponse.json();
          setJobTypes(typesData);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // --- FIXED: Safer Tooltip Initialization ---
  useEffect(() => {
    // 1. Safe Cleanup Function
    const cleanupTooltips = () => {
      tooltipTriggerList.current.forEach((t) => {
        if (t) {
            // Try to hide first to kill events, then dispose
            try { t.hide(); } catch(e) {}
            try { t.dispose(); } catch(e) {}
        }
      });
      tooltipTriggerList.current = [];
    };

    // Clean up old instances before creating new ones
    cleanupTooltips();

    // 2. Select elements
    const tooltipElements = document.querySelectorAll(
      '[data-bs-toggle="tooltip"]'
    );

    // 3. Initialize new tooltips
    tooltipTriggerList.current = [...tooltipElements].map((el) => {
        // Check if an instance already exists to avoid double-init
        const existing = bootstrap.Tooltip.getInstance(el);
        if (existing) existing.dispose();
        
        return new bootstrap.Tooltip(el);
    });

    // 4. Cleanup on unmount/update
    return cleanupTooltips;
  }, [myJobs]);

  const handleDelete = async (jobId) => {
    try {
      const response = await fetch(`/api/jobs/${jobId}`, { method: "DELETE" });
      const data = await response.json();

      if (response.ok) {
        setMyJobs((prevJobs) => prevJobs.filter((job) => job.job_id !== jobId));
        if (window.Swal) {
          window.Swal.fire("Deleted!", data.message, "success");
        }
      } else {
        throw new Error(data.message || "Failed to delete job.");
      }
    } catch (err) {
      if (window.Swal) {
        window.Swal.fire("Error!", err.message, "error");
      }
    } finally {
      setDeletingJobId(null);
    }
  };

  const handleEditClick = (job) => {
    const [salary_min, salary_max] = parseSalary(job.salary_range);
    setEditingJob({
      ...job,
      salary_min: salary_min || "",
      salary_max: salary_max || "",
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingJob) return;

    // --- VALIDATION ---
    if (
        !editingJob.title?.trim() ||
        !editingJob.location?.trim() ||
        !editingJob.description?.trim() ||
        !editingJob.requirements?.trim() ||
        !editingJob.salary_min ||
        !editingJob.salary_max
    ) {
        if (window.Swal) {
            window.Swal.fire({
                icon: 'warning',
                title: 'Missing Information',
                text: 'Please fill in all required fields marked with *.',
                confirmButtonColor: "#d33"
            });
        }
        return;
    }

    if (parseInt(editingJob.salary_min) > parseInt(editingJob.salary_max)) {
        if (window.Swal) {
            window.Swal.fire({
                icon: 'warning',
                title: 'Invalid Salary Range',
                text: 'Minimum salary cannot be greater than maximum salary.',
                confirmButtonColor: "#d33"
            });
        }
        return;
    }

    try {
      const response = await fetch(`/api/jobs/${editingJob.job_id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editingJob.title,
          description: editingJob.description,
          requirements: editingJob.requirements,
          location: editingJob.location,
          employment_type: parseInt(editingJob.employment_type, 10),
          salary_min: parseInt(editingJob.salary_min, 10),
          salary_max: parseInt(editingJob.salary_max, 10),
          status: editingJob.status,
        }),
      });

      const data = await response.json();
      if (response.ok) {
        setMyJobs((prevJobs) =>
          prevJobs.map((job) =>
            job.job_id === editingJob.job_id
              ? {
                  ...job,
                  ...editingJob,
                  salary_range: `${editingJob.salary_min} - ${editingJob.salary_max}`,
                }
              : job
          )
        );
        setEditingJob(null);
        if (window.Swal) {
          window.Swal.fire("Updated!", data.message, "success");
        }
      } else {
        throw new Error(data.message || "Failed to update job.");
      }
    } catch (err) {
      if (window.Swal) {
        window.Swal.fire("Error!", err.message, "error");
      }
    }
  };

  if (loading) return <div className="text-center py-5">Loading...</div>;
  if (error) return <div className="alert alert-danger">Error: {error}</div>;

  return (
    <div className="min-vh-100 bg-light py-5 text-start">
      <div className="container" style={{ maxWidth: "1100px" }}>
        <div className="d-flex justify-content-between align-items-end mb-4">
          <div>
            <h2 className="fw-bold text-dark mb-1">My Posted Jobs</h2>
            <p className="text-muted small mb-0">
              Manage your job postings, track applications, and update job
              details.
            </p>
          </div>
          <Link
            to="/employer/post-job"
            className="btn btn-dark px-4 fw-bold rounded-3 shadow-sm btn-sm"
          >
            + Post New Job
          </Link>
        </div>

        <div className="row g-4 mb-5">
          {myJobs.map((job) => (
            <div key={job.job_id} className="col-md-6 col-lg-4">
              <div className="card border-0 shadow-sm p-4 rounded-4 h-100 bg-white">
                <div className="d-flex justify-content-between mb-3">
                  <span
                    className={`badge px-3 py-1 fw-bold text-white shadow-sm`}
                    style={{
                      fontSize: "10px",
                      backgroundColor:
                        job.status === "Open" ? "#28a745" : "#dc3545",
                      borderRadius: "6px",
                    }}
                  >
                    {job.status}
                  </span>
                </div>

                <h5 className="fw-bold mb-1 text-dark">{job.title}</h5>
                <p className="text-muted small mb-3">
                  <i className="bi bi-geo-alt me-1"></i>
                  {job.location} • {job.employment_type_name}
                </p>

                <div className="mt-2 mb-4">
                  <div className="text-muted small mb-1">
                    <i className="bi bi-calendar3 me-2"></i>Posted{" "}
                    {formatDate(job.date_posted)}
                  </div>
                  <div className="text-muted small">
                    <i className="bi bi-people me-2"></i>
                    {job.no_of_applicants || 0} applicants
                  </div>
                </div>

                <div className="d-flex justify-content-between mt-auto pt-3 border-top">
                  <Link
                    to={`/employer/jobs/${job.job_id}/applicants`}
                    className="btn btn-primary flex-grow-1 me-2 rounded-3 btn-sm fw-bold py-2"
                  >
                    View Applicants
                  </Link>
                  <button
                    onClick={() => handleEditClick(job)}
                    className="btn btn-secondary flex-grow-1 me-2 rounded-3 btn-sm fw-bold py-2"
                  >
                    Edit
                  </button>
                  
                  {/* --- FIX: Updated Tooltip Wrapper using standard 'title' --- */}
                  <span
                    className="d-inline-block"
                    tabIndex="0"
                    {...(job.status === "Open" ? {
                        "data-bs-toggle": "tooltip",
                        "data-bs-placement": "top",
                        "title": "Job must be closed before deleting." // Reverted to standard title for v5.0.2 support
                    } : {})}
                  >
                    <button
                      onClick={() => setDeletingJobId(job.job_id)}
                      className="btn btn-outline-danger rounded-3 btn-sm fw-bold py-2 px-3"
                      disabled={job.status === "Open"}
                      style={
                        job.status === "Open" ? { pointerEvents: "none" } : {}
                      }
                    >
                      Delete
                    </button>
                  </span>
                </div>
              </div>
            </div>
          ))}

          <div className="col-md-6 col-lg-4">
            <Link
              to="/employer/post-job"
              className="text-decoration-none h-100"
            >
              <motion.div
                whileHover={{ y: -5 }}
                className="card h-100 border-0 shadow-sm d-flex align-items-center justify-content-center py-5 bg-white"
                style={{
                  borderRadius: "20px",
                  border: "2px dashed #dee2e6",
                  minHeight: "320px",
                }}
              >
                <div className="text-center p-4">
                  <div
                    className="bg-light rounded-circle d-inline-flex align-items-center justify-content-center mb-3 shadow-sm"
                    style={{ width: "50px", height: "50px" }}
                  >
                    <i className="bi bi-pencil fs-5 text-primary"></i>
                  </div>
                  <h5 className="fw-bold text-dark mb-2">Post a New Job</h5>
                  <p className="text-muted small px-4 mb-0">
                    Create a new opening to find talent
                  </p>
                </div>
              </motion.div>
            </Link>
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      <AnimatePresence>
        {editingJob && (
          <div
            className="modal d-block shadow"
            style={{ backgroundColor: "rgba(0,0,0,0.5)", zIndex: 1060 }}
          >
            <div className="modal-dialog modal-dialog-centered modal-lg">
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="modal-content border-0 shadow-lg p-4 rounded-4"
              >
                <div className="modal-header border-0 p-0 mb-4">
                  <h5 className="fw-bold m-0">Edit Job Posting</h5>
                  <button
                    type="button"
                    className="btn-close shadow-none"
                    onClick={() => setEditingJob(null)}
                  ></button>
                </div>
                <form onSubmit={handleSaveEdit}>
                  <div className="mb-3">
                    <div className="d-flex justify-content-between">
                        <label className="small fw-bold mb-1">
                            Job Title <span className="text-danger">*</span>
                        </label>
                        <span className="small text-muted" style={{ fontSize: '0.75rem' }}>
                            {editingJob.title.length} / {MAX_TITLE}
                        </span>
                    </div>
                    <input
                      type="text"
                      className="form-control bg-light border-0 py-2"
                      value={editingJob.title}
                      onChange={(e) =>
                        setEditingJob({ ...editingJob, title: e.target.value })
                      }
                      required
                      maxLength={MAX_TITLE}
                    />
                  </div>

                  <div className="row g-3 mb-3">
                    <div className="col-md-6">
                        <div className="d-flex justify-content-between">
                            <label className="small fw-bold mb-1">
                                Location <span className="text-danger">*</span>
                            </label>
                            <span className="small text-muted" style={{ fontSize: '0.75rem' }}>
                                {(editingJob.location || "").length} / {MAX_LOCATION}
                            </span>
                        </div>
                      <input
                        type="text"
                        className="form-control bg-light border-0 py-2"
                        value={editingJob.location}
                        onChange={(e) =>
                          setEditingJob({
                            ...editingJob,
                            location: e.target.value,
                          })
                        }
                        required
                        maxLength={MAX_LOCATION}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="small fw-bold mb-1">
                        Job Type <span className="text-danger">*</span>
                      </label>
                      <select
                        className="form-select bg-light border-0 py-2 shadow-none"
                        value={editingJob.employment_type}
                        onChange={(e) =>
                          setEditingJob({
                            ...editingJob,
                            employment_type: e.target.value,
                          })
                        }
                      >
                        {jobTypes.map((type) => (
                          <option
                            key={type.job_type_id}
                            value={type.job_type_id}
                          >
                            {type.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="row g-3 mb-3">
                    <div className="col-md-6">
                      <label className="small fw-bold mb-1">
                        Min Salary <span className="text-danger">*</span>
                      </label>
                      <input
                        type="number"
                        className="form-control bg-light border-0 py-2"
                        value={editingJob.salary_min}
                        onChange={(e) =>
                          setEditingJob({
                            ...editingJob,
                            salary_min: e.target.value,
                          })
                        }
                        required
                        min="0"
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="small fw-bold mb-1">
                        Max Salary <span className="text-danger">*</span>
                      </label>
                      <input
                        type="number"
                        className="form-control bg-light border-0 py-2"
                        value={editingJob.salary_max}
                        onChange={(e) =>
                          setEditingJob({
                            ...editingJob,
                            salary_max: e.target.value,
                          })
                        }
                        required
                        min="0"
                      />
                    </div>
                  </div>

                  <div className="mb-3">
                    <div className="d-flex justify-content-between">
                        <label className="small fw-bold mb-1">
                            Description <span className="text-danger">*</span>
                        </label>
                        <span className="small text-muted" style={{ fontSize: '0.75rem' }}>
                            {(editingJob.description || "").length} / {MAX_DESC}
                        </span>
                    </div>
                    <textarea
                      className="form-control bg-light border-0 py-2"
                      rows="4"
                      value={editingJob.description}
                      onChange={(e) =>
                        setEditingJob({
                          ...editingJob,
                          description: e.target.value,
                        })
                      }
                      required
                      maxLength={MAX_DESC}
                    ></textarea>
                  </div>

                  <div className="mb-3">
                    <div className="d-flex justify-content-between">
                        <label className="small fw-bold mb-1">
                            Requirements <span className="text-danger">*</span>
                        </label>
                        <span className="small text-muted" style={{ fontSize: '0.75rem' }}>
                            {(editingJob.requirements || "").length} / {MAX_REQS}
                        </span>
                    </div>
                    <textarea
                      className="form-control bg-light border-0 py-2"
                      rows="4"
                      value={editingJob.requirements}
                      onChange={(e) =>
                        setEditingJob({
                          ...editingJob,
                          requirements: e.target.value,
                        })
                      }
                      required
                      maxLength={MAX_REQS}
                    ></textarea>
                  </div>

                  <div className="mb-3">
                    <label className="small fw-bold mb-1">Status</label>
                    <select
                      className="form-select bg-light border-0 py-2 shadow-none"
                      value={editingJob.status}
                      onChange={(e) =>
                        setEditingJob({ ...editingJob, status: e.target.value })
                      }
                    >
                      <option value="Open">Open</option>
                      <option value="Closed">Closed</option>
                    </select>
                  </div>

                  <div className="d-flex gap-2 mt-4">
                    <button
                      type="button"
                      className="btn btn-light flex-grow-1 fw-bold py-2"
                      onClick={() => setEditingJob(null)}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn btn-dark flex-grow-1 fw-bold py-2"
                    >
                      Update Posting
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deletingJobId && (
          <div
            className="modal d-block shadow"
            style={{ backgroundColor: "rgba(0,0,0,0.5)", zIndex: 1065 }}
          >
            <div className="modal-dialog modal-dialog-centered">
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="modal-content border-0 shadow-lg p-4 rounded-4"
              >
                <div className="modal-header border-0 p-0 mb-3">
                  <h5 className="fw-bold m-0">Confirm Deletion</h5>
                  <button
                    type="button"
                    className="btn-close shadow-none"
                    onClick={() => setDeletingJobId(null)}
                  ></button>
                </div>
                <div className="modal-body p-0 mb-4">
                  <p>
                    Are you sure you want to delete this job posting? There may
                    be applicants who have already applied. This action cannot
                    be undone.
                  </p>
                </div>
                <div className="d-flex gap-2">
                  <button
                    type="button"
                    className="btn btn-light flex-grow-1 fw-bold py-2"
                    onClick={() => setDeletingJobId(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger flex-grow-1 fw-bold py-2"
                    onClick={() => handleDelete(deletingJobId)}
                  >
                    Delete
                  </button>
                </div>
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default MyPostedJobs;
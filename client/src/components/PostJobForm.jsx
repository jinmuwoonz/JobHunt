import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

const PostJobForm = () => {
  const navigate = useNavigate();
  const [jobTypes, setJobTypes] = useState([]);
  
  // --- UPDATED LIMITS ---
  const MAX_TITLE = 150;      
  const MAX_LOCATION = 50;    
  const MAX_DESC = 1000;      // 1000 for Description
  const MAX_REQS = 500;       // 500 for Requirements

  const [formData, setFormData] = useState({
    title: "",
    location: "",
    job_type_id: "",
    salary_min: "",
    salary_max: "",
    description: "",
    requirements: "",
    status: true, 
  });

  useEffect(() => {
    const fetchJobTypes = async () => {
      try {
        const response = await fetch("/api/jobs/types");
        if (response.ok) {
          const data = await response.json();
          setJobTypes(data);
          if (data.length > 0) {
            setFormData((prev) => ({ ...prev, job_type_id: data[0].job_type_id }));
          }
        }
      } catch (error) {
        console.error("Failed to fetch job types:", error);
      }
    };
    fetchJobTypes();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    // --- REQUIRED FIELD VALIDATION ---
    if (
        !formData.title.trim() ||
        !formData.location.trim() ||
        !formData.description.trim() ||
        !formData.requirements.trim() ||
        !formData.salary_min ||
        !formData.salary_max
    ) {
        if (window.Swal) {
            window.Swal.fire({
                icon: 'warning',
                title: 'Missing Information',
                text: 'Please fill in all required fields marked with *.',
                confirmButtonColor: "#d33"
            });
        } else {
            alert("Please fill in all required fields.");
        }
        return;
    }

    // Salary Logic Check
    if (parseInt(formData.salary_min) > parseInt(formData.salary_max)) {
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

    const { job_type_id, ...restData } = formData;
    const jobData = {
      ...restData,
      employment_type: parseInt(job_type_id, 10),
      salary_min: parseInt(formData.salary_min, 10),
      salary_max: parseInt(formData.salary_max, 10),
      status: formData.status ? "Open" : "Closed",
    };

    try {
      const response = await fetch("/api/jobs/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(jobData),
      });

      const data = await response.json();

      if (response.ok) {
        if (window.Swal) {
          window.Swal.fire({
            title: "Job Posted!",
            text: data.message || "Your new job listing has been created successfully.",
            icon: "success",
            confirmButtonColor: "#5a46e5",
          }).then(() => navigate("/employer/jobs"));
        } else {
          navigate("/employer/jobs");
        }
      } else {
        if (window.Swal) {
          window.Swal.fire({
            title: "Error!",
            text: data.message || "An unknown error occurred.",
            icon: "error",
            confirmButtonColor: "#d33",
          });
        }
      }
    } catch (error) {
      if (window.Swal) {
        window.Swal.fire({
          title: "Error!",
          text: "An error occurred while posting the job.",
          icon: "error",
          confirmButtonColor: "#d33",
        });
      }
    }
  };

  return (
    <div className="min-vh-100 bg-light py-5 text-start">
      <div className="container" style={{ maxWidth: "850px" }}>
        {/* Header */}
        <div className="text-center mb-5">
          <h1 className="fw-bold text-dark" style={{ fontSize: "2.5rem" }}>
            Post a New Job
          </h1>
          <p className="text-muted">
            Fill in the details below to attract qualified candidates to your position.
          </p>
        </div>

        {/* Card with Gradient Top Border */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card border-0 shadow-lg rounded-4 overflow-hidden bg-white mb-5"
        >
          {/* Decorative Gradient Line */}
          <div
            style={{
              height: "4px",
              background: "linear-gradient(90deg, #6366f1 0%, #d946ef 100%)",
            }}
          ></div>

          <form onSubmit={handleSubmit} className="p-4 p-md-5">
            <div className="row g-4">
              <div className="col-12">
                <div className="d-flex justify-content-between">
                    <label className="form-label fw-bold small text-dark">
                        Job Title <span className="text-danger">*</span>
                    </label>
                    <span className="small text-muted" style={{ fontSize: '0.75rem' }}>
                        {formData.title.length} / {MAX_TITLE}
                    </span>
                </div>
                <input
                  type="text"
                  className="form-control border-0 bg-light py-2 px-3"
                  placeholder="e.g. Senior Frontend Developer"
                  required
                  maxLength={MAX_TITLE} 
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                />
              </div>

              <div className="col-md-6">
                <div className="d-flex justify-content-between">
                    <label className="form-label fw-bold small text-dark">
                        Location <span className="text-danger">*</span>
                    </label>
                    <span className="small text-muted" style={{ fontSize: '0.75rem' }}>
                        {formData.location.length} / {MAX_LOCATION}
                    </span>
                </div>
                <input
                  type="text"
                  className="form-control border-0 bg-light py-2 px-3"
                  placeholder="e.g. New York, NY (Remote)"
                  required
                  maxLength={MAX_LOCATION}
                  onChange={(e) =>
                    setFormData({ ...formData, location: e.target.value })
                  }
                />
              </div>

              <div className="col-md-6">
                <label className="form-label fw-bold small text-dark">
                  Job Type <span className="text-danger">*</span>
                </label>
                <select
                  className="form-select border-0 bg-light py-2 px-3"
                  value={formData.job_type_id}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      job_type_id: e.target.value,
                    })
                  }
                >
                  {jobTypes.map((type) => (
                    <option key={type.job_type_id} value={type.job_type_id}>
                      {type.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-md-6">
                <label className="form-label fw-bold small text-dark">
                  Min Salary <span className="text-danger">*</span>
                </label>
                <div className="input-group">
                  <span className="input-group-text border-0 bg-light text-muted fw-bold">
                    ₱
                  </span>
                  <input
                    type="number"
                    className="form-control border-0 bg-light py-2"
                    placeholder="80000"
                    required
                    min="0"
                    onChange={(e) =>
                      setFormData({ ...formData, salary_min: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="col-md-6">
                <label className="form-label fw-bold small text-dark">
                  Max Salary <span className="text-danger">*</span>
                </label>
                <div className="input-group">
                  <span className="input-group-text border-0 bg-light text-muted fw-bold">
                    ₱
                  </span>
                  <input
                    type="number"
                    className="form-control border-0 bg-light py-2"
                    placeholder="120000"
                    required
                    min="0"
                    onChange={(e) =>
                      setFormData({ ...formData, salary_max: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="col-12">
                <div className="d-flex justify-content-between">
                    <label className="form-label fw-bold small text-dark">
                    Job Description <span className="text-danger">*</span>
                    </label>
                    <span className="small text-muted" style={{ fontSize: '0.75rem' }}>
                        {formData.description.length} / {MAX_DESC}
                    </span>
                </div>
                <textarea
                  className="form-control border-0 bg-light py-3 px-3"
                  rows="4"
                  placeholder="Describe the role responsibilities and mission..."
                  required
                  maxLength={MAX_DESC}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                ></textarea>
              </div>

              <div className="col-12">
                <div className="d-flex justify-content-between">
                    <label className="form-label fw-bold small text-dark">
                    Requirements <span className="text-danger">*</span>
                    </label>
                    <span className="small text-muted" style={{ fontSize: '0.75rem' }}>
                        {formData.requirements.length} / {MAX_REQS}
                    </span>
                </div>
                <textarea
                  className="form-control border-0 bg-light py-3 px-3"
                  rows="4"
                  placeholder="List the key skills and experience required..."
                  required
                  maxLength={MAX_REQS}
                  onChange={(e) =>
                    setFormData({ ...formData, requirements: e.target.value })
                  }
                ></textarea>
              </div>

              {/* Job Status Switch */}
              <div className="col-12 mt-4 p-3 bg-light rounded-3 d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="fw-bold mb-1 small text-dark">Job Status</h6>
                  <p
                    className="mb-0 text-muted extra-small"
                    style={{ fontSize: "12px" }}
                  >
                    Immediately publish this job posting
                  </p>
                </div>
                <div className="form-check form-switch">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    role="switch"
                    checked={formData.status}
                    onChange={(e) =>
                      setFormData({ ...formData, status: e.target.checked })
                    }
                    style={{ width: "45px", height: "22px", cursor: "pointer" }}
                  />
                  <label className="form-check-label ms-2 small fw-bold">
                    Open
                  </label>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="col-12 d-flex justify-content-end gap-3 mt-4">
                <button
                  type="button"
                  className="btn btn-link text-muted text-decoration-none fw-bold"
                  onClick={() => navigate("/employer/jobs")}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-dark px-5 py-2 fw-bold rounded-3 shadow-sm"
                >
                  Post Job
                </button>
              </div>
            </div>
          </form>
        </motion.div>
      </div>
    </div>
  );
};

export default PostJobForm;
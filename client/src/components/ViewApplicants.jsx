import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

const formatDate = (dateString) => {
  if (!dateString) return "N/A";
  const options = { year: "numeric", month: "long", day: "numeric" };
  return new Date(dateString).toLocaleDateString(undefined, options);
};

const statusColorMap = {
  Pending: "secondary",
  Accepted: "success",
  Rejected: "danger",
  Withdrawn: "warning",
};

const ViewApplicants = () => {
  const { jobId } = useParams();
  const [job, setJob] = useState(null);
  const [applicants, setApplicants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [filteredApplicants, setFilteredApplicants] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [selectedApplicant, setSelectedApplicant] = useState(null);
  const [editingApplicantId, setEditingApplicantId] = useState(null);
  const [deletingApplicantId, setDeletingApplicantId] = useState(null);

  const APPLICANTS_PER_PAGE = 10;

  useEffect(() => {
    const fetchApplicants = async () => {
      try {
        const response = await fetch(`/api/dashboard/jobs/${jobId}/applicants`);
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || "Failed to fetch applicants.");
        }
        const data = await response.json();
        setJob(data.job);
        const activeApplicants = data.applications.filter(
          (app) => !app.is_deleted_by_employer
        );
        setApplicants(activeApplicants);
        setFilteredApplicants(activeApplicants);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchApplicants();
  }, [jobId]);

  const handleFilter = () => {
    let filtered = applicants.filter((app) => {
      const appDate = new Date(app.application_date);
      const start = startDate ? new Date(startDate) : null;
      const end = endDate ? new Date(endDate) : null;
      if (start) start.setHours(0, 0, 0, 0);
      if (end) end.setHours(23, 59, 59, 999);

      const matchesSearch = searchTerm
        ? (app.full_name &&
            app.full_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
          (app.email &&
            app.email.toLowerCase().includes(searchTerm.toLowerCase()))
        : true;

      const matchesDate =
        (!start || appDate >= start) && (!end || appDate <= end);

      return matchesSearch && matchesDate;
    });
    setFilteredApplicants(filtered);
    setCurrentPage(1);
  };

  const handleClearFilters = () => {
    setSearchTerm("");
    setStartDate("");
    setEndDate("");
    setFilteredApplicants(applicants);
    setCurrentPage(1);
  };

  const handleViewDetails = (applicant) => {
    setSelectedApplicant(applicant);
  };

  const handleEditStatusClick = (applicant) => {
    if (applicant.status !== "Pending") {
      window.Swal?.fire(
        "Action Not Allowed",
        "The status of this application can no longer be changed.",
        "info"
      );
      return;
    }
    setEditingApplicantId(applicant.application_id);
  };

  const handleCancelEdit = () => {
    setEditingApplicantId(null);
  };


  const handleSaveStatus = async (applicationId, status, reason = null) => {
    try {
      const response = await fetch(
        `/api/dashboard/applications/${applicationId}/status`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: status, reason: reason }),
        }
      );

      const data = await response.json();
      if (!response.ok)
        throw new Error(data.message || "Failed to update status.");

      const updateList = (list) =>
        list.map((app) =>
          app.application_id === applicationId
            ? {
                ...app,
                status: status,
                reason: reason,
                status_change_date: new Date().toISOString(),
              }
            : app
        );
      setApplicants(updateList(applicants));
      setFilteredApplicants(updateList(filteredApplicants));

      handleCancelEdit(); 
      window.Swal?.fire(
        "Success",
        "Applicant status updated successfully.",
        "success"
      );
    } catch (err) {
      window.Swal?.fire("Error", err.message, "error");
    }
  };

  const handleAcceptClick = async (applicant) => {
    window.Swal?.fire({
      title: "Are you sure?",
      text: "This will accept the applicant and cannot be undone.",
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#28a745",
      cancelButtonColor: "#6c757d",
      confirmButtonText: "Yes, accept applicant!",
    }).then((result) => {
      if (result.isConfirmed) {
        handleSaveStatus(applicant.application_id, "Accepted");
      }
    });
  };

  const handleRejectClick = async (applicant) => {
    const { value: reason } = await window.Swal?.fire({
      title: "Reject Applicant",
      html: `
        <div style="text-align: left;">
            <p class="text-muted small mb-2">Please provide a reason for rejection. This action cannot be undone.</p>
            <textarea id="reject-reason" class="form-control" rows="4" maxlength="200" placeholder="Type your reason here..."></textarea>
            <div class="d-flex justify-content-between mt-1">
                <span class="text-danger small fw-bold" id="reject-error"></span>
                <span id="char-count" class="text-muted small" style="font-size: 0.75rem;">0 / 200</span>
            </div>
        </div>
      `,
      showCancelButton: true,
      confirmButtonColor: "#dc3545",
      cancelButtonColor: "#6c757d",
      confirmButtonText: "Confirm Rejection",
      focusConfirm: false,
      didOpen: () => {
        const input = document.getElementById('reject-reason');
        const counter = document.getElementById('char-count');
        if (input && counter) {
            input.addEventListener('input', () => {
                counter.textContent = `${input.value.length} / 200`;
            });
            input.focus();
        }
      },
      preConfirm: () => {
        const reason = document.getElementById('reject-reason').value;
        if (!reason) {
          window.Swal.showValidationMessage("You need to write a reason!");
          return false;
        }
        return reason;
      }
    });

    if (reason) {
      handleSaveStatus(applicant.application_id, "Rejected", reason);
    }
  };

  const handleDeleteClick = (applicationId) => {
    setDeletingApplicantId(applicationId);
  };

  const handleConfirmDelete = async () => {
    if (!deletingApplicantId) return;
    try {
      const response = await fetch(
        `/api/dashboard/applications/${deletingApplicantId}`,
        {
          method: "DELETE",
        }
      );
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.message || "Failed to delete application.");

      const updateList = (list) =>
        list.filter((app) => app.application_id !== deletingApplicantId);
      setApplicants(updateList(applicants));
      setFilteredApplicants(updateList(filteredApplicants));

      setDeletingApplicantId(null);
      window.Swal?.fire(
        "Deleted!",
        "The application has been deleted.",
        "success"
      );
    } catch (err) {
      window.Swal?.fire("Error", err.message, "error");
    }
  };

  if (loading) {
    return <div className="text-center py-5">Loading applicants...</div>;
  }
  if (error) {
    return (
      <div className="alert alert-danger mx-auto" style={{ maxWidth: "800px" }}>
        Error: {error}
      </div>
    );
  }
  if (!job) {
    return <div className="text-center py-5">Job not found.</div>;
  }

  const totalPages = Math.ceil(filteredApplicants.length / APPLICANTS_PER_PAGE);
  const indexOfLastApplicant = currentPage * APPLICANTS_PER_PAGE;
  const indexOfFirstApplicant = indexOfLastApplicant - APPLICANTS_PER_PAGE;
  const currentApplicants = filteredApplicants.slice(
    indexOfFirstApplicant,
    indexOfLastApplicant
  );

  return (
    <div className="min-vh-100 bg-light py-5 text-start">
      <div className="container" style={{ maxWidth: "1200px" }}>
        <Link
          to="/employer/jobs"
          className="text-decoration-none text-secondary mb-4 d-inline-block small"
        >
          <i className="bi bi-arrow-left me-2"></i> Back to My Jobs
        </Link>

        <div className="card border-0 shadow-sm p-4 rounded-4 mb-5">
          <div className="d-flex justify-content-between align-items-start">
            <div>
              <h2 className="fw-bold text-dark mb-1">{job.title}</h2>
              <div className="d-flex flex-wrap gap-3 small text-muted mt-2">
                <span>
                  <i className="bi bi-geo-alt me-1"></i> {job.location}
                </span>
                <span>
                  <i className="bi bi-wallet2 me-1"></i> {job.salary_range}
                </span>
                <span>
                  <i className="bi bi-clock me-1"></i>{" "}
                  {job.employment_type_name}
                </span>
              </div>
            </div>
            <span
              className={`badge px-3 py-2 fw-bold text-white shadow-sm`}
              style={{
                fontSize: "14px",
                backgroundColor: job.status === "Open" ? "#28a745" : "#dc3545",
                borderRadius: "8px",
              }}
            >
              {job.status}
            </span>
          </div>
        </div>

        <h3 className="fw-bold text-dark mb-4">
          Applicants ({filteredApplicants.length})
        </h3>

        <div className="card border-0 shadow-sm p-4 rounded-4">
          <div className="row g-3 mb-4 align-items-end">
            <div className="col-md-4">
              <label className="form-label small fw-bold text-secondary">Search</label>
              <input
                type="text"
                className="form-control"
                placeholder="Search by name or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
            <div className="col-md-3">
              <label className="form-label small fw-bold text-secondary">From Date</label>
              <input
                type="text" 
                className="form-control"
                placeholder="From" 
                onFocus={(e) => (e.target.type = "date")} 
                onBlur={(e) => (e.target.type = e.target.value ? "date" : "text")} 
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-bold text-secondary">To Date</label>
              <input
                type="text" 
                className="form-control"
                placeholder="To" 
                onFocus={(e) => (e.target.type = "date")} 
                onBlur={(e) => (e.target.type = e.target.value ? "date" : "text")} 
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>

            <div className="col-md-2 d-flex">
              <button
                className="btn btn-primary me-2 flex-grow-1"
                onClick={handleFilter}
              >
                Apply
              </button>
              <button
                className="btn btn-outline-secondary flex-grow-1"
                onClick={handleClearFilters}
              >
                Clear
              </button>
            </div>
          </div>

          <div className="table-responsive">
            <table className="table table-hover align-middle">
              <thead className="table-light">
                <tr>
                  <th scope="col" className="text-secondary small fw-bold">
                    Full Name
                  </th>
                  <th scope="col" className="text-secondary small fw-bold">
                    Email
                  </th>
                  <th scope="col" className="text-secondary small fw-bold">
                    Phone
                  </th>
                  <th scope="col" className="text-secondary small fw-bold">
                    Date Applied
                  </th>
                  <th scope="col" className="text-secondary small fw-bold">
                    Resume
                  </th>
                  <th scope="col" className="text-secondary small fw-bold">
                    Date Updated
                  </th>
                  <th scope="col" className="text-secondary small fw-bold">
                    Status
                  </th>
                  <th scope="col" className="text-secondary small fw-bold">
                    Reason
                  </th>
                  <th
                    scope="col"
                    className="text-secondary small fw-bold text-end"
                    style={{ minWidth: '240px' }}
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {currentApplicants.map((applicant) => (
                  <tr key={applicant.application_id}>
                    <td>{applicant.full_name}</td>
                    <td>{applicant.email}</td>
                    <td>{applicant.phone_number}</td>
                    <td>{formatDate(applicant.application_date)}</td>
                    <td>
                      <a
                        href={`http://127.0.0.1:5000/static/${applicant.resume_file}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-link p-0 text-primary text-decoration-none small"
                      >
                        View
                      </a>
                    </td>
                    <td>{formatDate(applicant.status_change_date)}</td>
                    <td>
                      <span
                        className={`badge bg-${
                          statusColorMap[applicant.status] || "secondary"
                        } bg-opacity-25 text-${
                          statusColorMap[applicant.status] || "secondary"
                        }`}
                      >
                        {applicant.status}
                      </span>
                    </td>
                    <td>{applicant.reason || "N/A"}</td>
                    <td className="text-end">
                      <div className="d-flex justify-content-end gap-2">
                        {editingApplicantId === applicant.application_id ? (
                          <>
                            <button
                              className="btn btn-sm btn-success"
                              onClick={() => handleAcceptClick(applicant)}
                            >
                              Accept
                            </button>
                            <button
                              className="btn btn-sm btn-danger"
                              onClick={() => handleRejectClick(applicant)}
                            >
                              Reject
                            </button>
                            <button
                              className="btn btn-sm btn-light"
                              onClick={handleCancelEdit}
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              className="btn btn-sm btn-outline-secondary"
                              onClick={() => handleViewDetails(applicant)}
                            >
                              View Details
                            </button>
                            <button
                              className="btn btn-sm btn-outline-secondary"
                              onClick={() => handleEditStatusClick(applicant)}
                              disabled={applicant.status !== "Pending"}
                            >
                              Edit Status
                            </button>
                            <button
                              className="btn btn-sm btn-outline-danger"
                              onClick={() =>
                                handleDeleteClick(applicant.application_id)
                              }
                            >
                              Delete
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredApplicants.length === 0 && (
            <div className="text-center p-5">
              <h5 className="text-muted">No matching applicants found.</h5>
              <p className="text-muted small">
                Try adjusting your search or filter criteria.
              </p>
            </div>
          )}

          {totalPages > 1 && (
            <div className="d-flex justify-content-between align-items-center mt-4">
              <button
                className="btn btn-outline-secondary btn-sm"
                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
              >
                <i className="bi bi-arrow-left me-1"></i> Previous
              </button>
              <span className="text-muted small">
                Page {currentPage} of {totalPages}
              </span>
              <button
                className="btn btn-outline-secondary btn-sm"
                onClick={() =>
                  setCurrentPage((prev) => Math.min(prev + 1, totalPages))
                }
                disabled={currentPage === totalPages}
              >
                Next <i className="bi bi-arrow-right ms-1"></i>
              </button>
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {selectedApplicant && (
          <div
            className="modal d-block"
            style={{ backgroundColor: "rgba(0,0,0,0.5)", zIndex: 1060 }}
          >
            <div className="modal-dialog modal-dialog-centered modal-lg modal-dialog-scrollable">
              <motion.div
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 50 }}
                className="modal-content border-0 shadow-lg rounded-4"
              >
                <div className="modal-header border-0 p-4">
                  <h5 className="fw-bold m-0">Applicant Details</h5>
                  <button
                    type="button"
                    className="btn-close shadow-none"
                    onClick={() => setSelectedApplicant(null)}
                  ></button>
                </div>
                <div className="modal-body p-4">
                  <div className="row">
                    <div className="col-md-4 text-center">
                      <img
                        src={
                          selectedApplicant.profile_picture
                            ? `http://127.0.0.1:5000/static/${selectedApplicant.profile_picture}`
                            : "/logo192.png"
                        }
                        alt={selectedApplicant.full_name}
                        className="img-fluid rounded-circle mb-3"
                        style={{
                          width: "120px",
                          height: "120px",
                          objectFit: "cover",
                        }}
                      />{" "}
                      <h5 className="fw-bold">{selectedApplicant.full_name}</h5>
                      <p className="text-muted small">
                        {selectedApplicant.email}
                      </p>
                      <p className="text-muted small">
                        {selectedApplicant.phone_number}
                      </p>
                    </div>
                    <div className="col-md-8">
                      <h6 className="fw-bold text-secondary small">ABOUT</h6>
                      <p>{selectedApplicant.about || "Not provided."}</p>
                      <h6 className="fw-bold text-secondary small mt-4">
                        COVER LETTER
                      </h6>
                      <p style={{ whiteSpace: "pre-wrap" }}>
                        {selectedApplicant.cover_letter || "Not provided."}
                      </p>
                      <h6 className="fw-bold text-secondary small mt-4">
                        SKILLS
                      </h6>{" "}
                      {selectedApplicant.skills &&
                      selectedApplicant.skills.length > 0 ? (
                        <div className="d-flex flex-wrap gap-2">
                          {selectedApplicant.skills.map((skill, index) => (
                            <span
                              key={index}
                              className="badge bg-light text-dark"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="text-muted small">No skills listed.</p>
                      )}
                      <h6 className="fw-bold text-secondary small mt-4">
                        EDUCATION
                      </h6>
                      {selectedApplicant.education &&
                      selectedApplicant.education.length > 0 ? (
                        selectedApplicant.education.map((edu, index) => (
                          <div key={index} className="mb-2">
                            <p className="fw-bold mb-0">{edu.institution}</p>
                            <p className="text-muted small mb-0">
                              {edu.degree} • {edu.year}
                            </p>
                          </div>
                        ))
                      ) : (
                        <p className="text-muted small">No education listed.</p>
                      )}
                      <h6 className="fw-bold text-secondary small mt-4">
                        EXPERIENCE
                      </h6>
                      {selectedApplicant.experiences &&
                      selectedApplicant.experiences.length > 0 ? (
                        selectedApplicant.experiences.map((exp, index) => (
                          <div key={index} className="mb-3">
                            <p className="fw-bold mb-0">{exp.title}</p>
                            <p className="text-muted small mb-0">
                              {exp.company} • {exp.period}
                            </p>
                            <p className="small mt-1">{exp.desc}</p>
                          </div>
                        ))
                      ) : (
                        <p className="text-muted small">
                          No experience listed.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {deletingApplicantId && (
          <div
            className="modal d-block"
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
                    onClick={() => setDeletingApplicantId(null)}
                  ></button>
                </div>
                <div className="modal-body p-0 mb-4">
                  <p>
                    Are you sure you want to delete this application? This
                    action cannot be undone.
                  </p>
                </div>
                <div className="d-flex gap-2">
                  <button
                    type="button"
                    className="btn btn-light flex-grow-1 fw-bold py-2"
                    onClick={() => setDeletingApplicantId(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger flex-grow-1 fw-bold py-2"
                    onClick={handleConfirmDelete}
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

export default ViewApplicants;
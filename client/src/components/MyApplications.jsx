import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";
import * as bootstrap from "bootstrap"; // Ensure bootstrap is imported

const formatDate = (dateString) => {
  const options = { year: "numeric", month: "long", day: "numeric" };
  return new Date(dateString).toLocaleDateString(undefined, options);
};

// --- ISOLATED COMPONENT: Tooltip for Info Icon (Reason) ---
const InfoTooltip = ({ reason }) => {
  const elRef = useRef(null);

  useEffect(() => {
    if (!elRef.current) return;
    const tooltip = new bootstrap.Tooltip(elRef.current, {
      title: `Reason: ${reason}`,
      trigger: "hover focus",
    });

    return () => tooltip.dispose();
  }, [reason]);

  return (
    <span
      ref={elRef}
      className="text-muted ms-2"
      style={{ fontSize: "12px", cursor: "pointer" }}
    >
      <i className="bi bi-info-circle"></i>
    </span>
  );
};

// --- ISOLATED COMPONENT: Tooltip for Buttons ---
const ActionTooltip = ({ title, children }) => {
  const elRef = useRef(null);

  useEffect(() => {
    let tooltip = null;
    // Initialize tooltip only if there is a title (meaning the button is disabled/restricted)
    if (title && elRef.current) {
      tooltip = new bootstrap.Tooltip(elRef.current, {
        title: title,
        trigger: "hover focus",
      });
    }

    return () => {
      if (tooltip) tooltip.dispose();
    };
  }, [title]);

  return (
    <span ref={elRef} className="d-inline-block" tabIndex="0">
      {children}
    </span>
  );
};

const MyApplications = () => {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedApp, setSelectedApp] = useState(null);
  const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
  const [withdrawReason, setWithdrawReason] = useState("");

  const MAX_WITHDRAW_REASON = 200;

  useEffect(() => {
    const fetchApplications = async () => {
      try {
        const response = await fetch("/api/my-applications/");
        if (!response.ok) {
          throw new Error("Failed to fetch applications.");
        }
        const data = await response.json();
        const activeApplications = data.filter(
          (app) => !app.is_deleted_by_applicant
        );
        setApplications(activeApplications);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchApplications();
  }, []);

  // NOTE: Removed the global useEffect for tooltips to prevent crashes.
  // We now use InfoTooltip and ActionTooltip components.

  const handleWithdrawClick = (app) => {
    setSelectedApp(app);
    setWithdrawReason("");
    setIsWithdrawModalOpen(true);
  };

  const handleConfirmWithdraw = async () => {
    if (!selectedApp) return;

    if (!withdrawReason.trim()) {
      window.Swal?.fire(
        "Reason Required",
        "Please provide a reason for withdrawing.",
        "warning"
      );
      return;
    }

    try {
      const response = await fetch(
        `/api/my-applications/${selectedApp.application_id}/withdraw`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reason: withdrawReason }),
        }
      );
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to withdraw application.");
      }

      setApplications(
        applications.map((a) =>
          a.application_id === selectedApp.application_id
            ? { ...a, status: "Withdrawn", reason: withdrawReason }
            : a
        )
      );
      window.Swal?.fire(
        "Success",
        "Application withdrawn successfully.",
        "success"
      );
    } catch (err) {
      window.Swal?.fire("Error", err.message, "error");
    } finally {
      setIsWithdrawModalOpen(false);
      setSelectedApp(null);
      setWithdrawReason("");
    }
  };

  const handleDelete = async (applicationId) => {
    window.Swal?.fire({
      title: "Are you sure?",
      html: "You won't be able to recover this application!<br/><strong>Note:</strong> The employer may still see your application after deleting.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "Yes, delete it!",
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const response = await fetch(
            `/api/my-applications/${applicationId}`,
            {
              method: "DELETE",
            }
          );

          const data = await response.json();
          if (!response.ok) {
            throw new Error(data.message || "Failed to delete application.");
          }

          setApplications(
            applications.filter((a) => a.application_id !== applicationId)
          );
          window.Swal?.fire(
            "Deleted!",
            "Your application has been deleted.",
            "success"
          );
        } catch (err) {
          window.Swal?.fire("Error", err.message, "error");
        }
      }
    });
  };

  return (
    <div className="min-vh-100 bg-light py-5 text-start">
      <div className="container">
        <div className="text-center mb-5">
          <h1
            className="fw-bold"
            style={{ color: "#1a2b4b", fontSize: "36px" }}
          >
            My Applications
          </h1>
          <p className="text-muted">
            Track your job applications and their status in one place.
          </p>
        </div>

        <div className="row g-4 justify-content-center">
          {loading ? (
            <div className="text-center py-5">Loading applications...</div>
          ) : error ? (
            <div className="alert alert-danger">Error: {error}</div>
          ) : applications.length > 0 ? (
            applications.map((app) => (
              <div className="col-md-6 col-lg-4" key={app.application_id}>
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  whileHover={{
                    y: -8,
                    boxShadow: "0px 10px 25px rgba(0,0,0,0.1)",
                  }}
                  transition={{ type: "spring", stiffness: 400, damping: 17 }}
                  className="card border-0 shadow-sm p-4 h-100 d-flex flex-column"
                  style={{ borderRadius: "16px", backgroundColor: "#fff" }}
                >
                  <div className="mb-3 d-flex justify-content-between align-items-center">
                    <span
                      className={`badge rounded-pill px-3 py-2`}
                      style={{
                        fontSize: "12px",
                        backgroundColor:
                          app.status === "Accepted"
                            ? "#e6fcf5"
                            : app.status === "Rejected"
                            ? "#fff5f5"
                            : app.status === "Withdrawn"
                            ? "#fff9db"
                            : "#f8f9fa",
                        color:
                          app.status === "Accepted"
                            ? "#087f5b"
                            : app.status === "Rejected"
                            ? "#c92a2a"
                            : app.status === "Withdrawn"
                            ? "#f59f00"
                            : "#495057",
                        border:
                          app.status === "Pending"
                            ? "1px solid #dee2e6"
                            : "none",
                      }}
                    >
                      {app.status}
                    </span>
                    {/* USE ISOLATED INFO TOOLTIP */}
                    {app.reason && <InfoTooltip reason={app.reason} />}
                  </div>

                  <h5 className="fw-bold mb-1" style={{ color: "#1a2b4b" }}>
                    {app.job_title}
                  </h5>
                  <p
                    className="small fw-bold mb-4"
                    style={{ color: "#5a46e5" }}
                  >
                    {app.company_name}
                  </p>

                  <div className="small text-muted mb-4">
                    <div className="mb-2 d-flex align-items-center">
                      <i className="bi bi-geo-alt me-2"></i>
                      {app.location}
                    </div>
                    <div className="mb-2 d-flex align-items-center">
                      <i className="bi bi-wallet2 me-2"></i>
                      {app.salary_range}
                    </div>
                    <div className="d-flex align-items-center">
                      <i className="bi bi-clock me-2"></i>
                      {app.employment_type_name}
                    </div>
                  </div>

                  <div className="mt-auto pt-3 border-top">
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <span className="text-muted" style={{ fontSize: "12px" }}>
                        Applied: {formatDate(app.application_date)}
                      </span>

                      <Link
                        to={`/job/${app.job_id}`}
                        className="text-decoration-none"
                      >
                        <motion.button
                          whileHover={{
                            backgroundColor: "#000000",
                            color: "#ffffff",
                            borderColor: "#000000",
                            scale: 1.05,
                          }}
                          whileTap={{
                            scale: 0.95,
                            backgroundColor: "#000000",
                            color: "#ffffff",
                          }}
                          transition={{ duration: 0.2 }}
                          className="btn btn-sm px-4 fw-bold border shadow-sm"
                          style={{
                            borderRadius: "8px",
                            fontSize: "12px",
                            backgroundColor: "#fff",
                            color: "#212529",
                            border: "1px solid #dee2e6",
                          }}
                        >
                          View Job
                        </motion.button>
                      </Link>
                    </div>

                    <div className="d-flex justify-content-end gap-2">
                      {/* WITHDRAW BUTTON WRAPPER */}
                      <ActionTooltip
                        title={
                          app.status === "Withdrawn"
                            ? "Application already withdrawn"
                            : app.status === "Rejected"
                            ? "Cannot withdraw a rejected application"
                            : ""
                        }
                      >
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          className="btn btn-sm btn-outline-warning fw-bold"
                          style={{
                            borderRadius: "8px",
                            fontSize: "12px",
                            ...((app.status === "Withdrawn" ||
                              app.status === "Rejected") && {
                              pointerEvents: "none",
                            }),
                          }}
                          onClick={() => handleWithdrawClick(app)}
                          disabled={
                            app.status === "Withdrawn" ||
                            app.status === "Rejected"
                          }
                        >
                          Withdraw
                        </motion.button>
                      </ActionTooltip>

                      {/* DELETE BUTTON WRAPPER */}
                      <ActionTooltip
                        title={
                          !["Withdrawn", "Rejected"].includes(app.status)
                            ? "Only withdrawn or rejected applications can be deleted"
                            : ""
                        }
                      >
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          className="btn btn-sm btn-outline-danger fw-bold"
                          style={{
                            borderRadius: "8px",
                            fontSize: "12px",
                            ...(!["Withdrawn", "Rejected"].includes(
                              app.status
                            ) && { pointerEvents: "none" }),
                          }}
                          onClick={() => handleDelete(app.application_id)}
                          disabled={
                            !["Withdrawn", "Rejected"].includes(app.status)
                          }
                        >
                          Delete
                        </motion.button>
                      </ActionTooltip>
                    </div>
                  </div>
                </motion.div>
              </div>
            ))
          ) : (
            <div className="col-12 text-center py-5">
              <div className="mb-4">
                <i className="bi bi-clipboard-x display-1 text-muted opacity-25"></i>
              </div>
              <h3 className="fw-bold text-secondary">No Applications Found</h3>
              <p className="text-muted">
                You haven't applied for any jobs yet. Go to the "Explore Jobs"
                page to get started!
              </p>
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {isWithdrawModalOpen && (
          <div
            className="modal d-block"
            style={{ backgroundColor: "rgba(0,0,0,0.5)", zIndex: 1060 }}
          >
            <div className="modal-dialog modal-dialog-centered">
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="modal-content border-0 shadow-lg p-4 rounded-4"
              >
                <div className="modal-header border-0 p-0 mb-3">
                  <h5 className="fw-bold m-0">Confirm Withdrawal</h5>
                  <button
                    type="button"
                    className="btn-close shadow-none"
                    onClick={() => setIsWithdrawModalOpen(false)}
                  ></button>
                </div>
                <div className="modal-body p-0 mb-4">
                  <p>
                    <strong>Note:</strong> Withdrawing your application cannot
                    be undone.
                  </p>
                  <p>
                    Are you sure you want to withdraw your application for{" "}
                    <strong>{selectedApp?.job_title}</strong>?
                  </p>
                  <div className="form-group">
                    <div className="d-flex justify-content-between">
                      <label
                        htmlFor="withdrawReason"
                        className="form-label small text-muted"
                      >
                        Reason for withdrawal*
                      </label>
                      <span
                        className="small text-muted"
                        style={{ fontSize: "0.75rem" }}
                      >
                        {withdrawReason.length} / {MAX_WITHDRAW_REASON}
                      </span>
                    </div>
                    <textarea
                      id="withdrawReason"
                      className="form-control"
                      rows="3"
                      value={withdrawReason}
                      onChange={(e) => setWithdrawReason(e.target.value)}
                      placeholder="e.g., Accepted another offer, no longer interested, etc."
                      maxLength={MAX_WITHDRAW_REASON}
                      required
                    ></textarea>
                  </div>
                </div>
                <div className="d-flex gap-2">
                  <button
                    type="button"
                    className="btn btn-light flex-grow-1 fw-bold py-2"
                    onClick={() => setIsWithdrawModalOpen(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn btn-warning flex-grow-1 fw-bold py-2"
                    onClick={handleConfirmWithdraw}
                  >
                    Confirm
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

export default MyApplications;
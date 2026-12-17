import React, { useState, useEffect, useCallback } from "react";

const AdminConsole = () => {
  const [activeTab, setActiveTab] = useState("Applicants"); 
  const [pendingTab, setPendingTab] = useState("Applicants"); 

  const [stats, setStats] = useState({
    totalUsers: 0,
    totalApplicants: 0,
    totalEmployers: 0,
    pendingCount: 0,
  });
  const [unpendingUsers, setUnpendingUsers] = useState([]);
  const [pendingUsers, setPendingUsers] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);

  const [searchInput, setSearchInput] = useState("");
  const [fromDateInput, setFromDateInput] = useState("");
  const [toDateInput, setToDateInput] = useState("");
  const [appliedFilters, setAppliedFilters] = useState({
    query: "",
    from: "",
    to: "",
  });

  const [unpendingPage, setUnpendingPage] = useState(1);
  const [unpendingTotalPages, setUnpendingTotalPages] = useState(1);
  const [pendingPage, setPendingPage] = useState(1);
  const [pendingTotalPages, setPendingTotalPages] = useState(1);
  const [auditPage, setAuditPage] = useState(1);
  const [auditTotalPages, setAuditTotalPages] = useState(1);

  const [editingUserId, setEditingUserId] = useState(null);
  const [selectedStatus, setSelectedStatus] = useState("");

  const [isLoading, setIsLoading] = useState(true);

  const fetchDashboardData = useCallback(async () => {
    setIsLoading(true);
    const params = new URLSearchParams({
      tab: activeTab.toLowerCase(),
      pending_tab: pendingTab.toLowerCase(),
      page: unpendingPage,
      pending_page: pendingPage,
      audit_page: auditPage,
      search: appliedFilters.query,
      start_date: appliedFilters.from,
      end_date: appliedFilters.to,
    });

    try {
      const response = await fetch(
        `/api/admin/dashboard?${params.toString()}`,
        {
          headers: {
            Accept: "application/json",
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to fetch dashboard data");
      }

      const data = await response.json();
      setStats(data.stats);
      setUnpendingUsers(data.unpending.users);
      setUnpendingTotalPages(data.unpending.totalPages);
      setPendingUsers(data.pending.users);
      setPendingTotalPages(data.pending.totalPages);
      setAuditLogs(data.auditTrail.logs);
      setAuditTotalPages(data.auditTrail.totalPages);

    } catch (error) {
      console.error("Error fetching admin data:", error);
      if (window.Swal) {
        window.Swal.fire("Error", "Could not load dashboard data.", "error");
      }
    } finally {
      setIsLoading(false);
    }
  }, [activeTab, pendingTab, unpendingPage, pendingPage, auditPage, appliedFilters]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const handleApplyFilters = () => {
    setUnpendingPage(1);
    setAuditPage(1);
    setAppliedFilters({
      query: searchInput,
      from: fromDateInput,
      to: toDateInput,
    });
  };

  const handleClearFilters = () => {
    setSearchInput("");
    setFromDateInput("");
    setToDateInput("");
    setUnpendingPage(1);
    setAuditPage(1);
    setAppliedFilters({ query: "", from: "", to: "" });
  };

  const handleStatusUpdate = async (userId, action, userName) => {
    try {
      const response = await fetch("/api/admin/update-status", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ user_id: userId, action: action }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to update status.");
      }

      if (window.Swal) {
        let actionMessage = "";
        let icon = "success";

        if (action === "Verified") {
            actionMessage = `${userName || 'The user'} has been verified.`;
        } else if (action === "Rejected") {
            actionMessage = `${userName || 'The user'} has been rejected.`;
            icon = "info"; 
        } else if (action === "Pending") {
            actionMessage = `${userName || 'The user'} has been set to pending application.`;
            icon = "info";
        } else {
             actionMessage = `Status for ${userName || 'User'} updated to ${action}.`;
        }

        window.Swal.fire(
            "Success", 
            actionMessage, 
            icon
        );
      }
      fetchDashboardData();
    } catch (error) {
      console.error("Error updating user status:", error);
      if (window.Swal) {
        window.Swal.fire("Error", error.toString(), "error");
      }
    }
  };

  const handleSaveStatus = (userId) => {
    const userToUpdate = unpendingUsers.find(u => u.user_id === userId);
    const nameToDisplay = userToUpdate ? (userToUpdate.full_name || userToUpdate.name) : "User";

    handleStatusUpdate(userId, selectedStatus, nameToDisplay);
    setEditingUserId(null);
  };
  
  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    const options = { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true };
    return new Date(dateString).toLocaleString(undefined, options);
  };

  return (
    <div className="min-vh-100 bg-light py-4 text-start">
      <div className="container-fluid px-5">
        <h6 className="fw-bold text-dark mb-4">Admin Console</h6>
        <div className="row g-4">
          <div className="col-lg-2">
            <div className="list-group border-0 shadow-sm rounded-3 overflow-hidden">
              <button
                className="list-group-item list-group-item-action active border-0 py-3 px-4 d-flex align-items-center gap-2"
                style={{ backgroundColor: "#1e293b" }}
              >
                <i className="bi bi-grid-1x2"></i>
                <span className="small fw-bold">Dashboard</span>
              </button>
            </div>
          </div>

          <div className="col-lg-10">
            <h4 className="fw-bold mb-4 text-dark">Dashboard Overview</h4>

            <div className="row g-3 mb-5">
              <div className="col-md-3">
                <div className="card border-0 shadow-sm p-4 rounded-3 h-100 bg-white">
                  <p className="small text-muted fw-bold mb-1">Total Users</p>
                  <h2 className="fw-bold mb-3">{stats.totalUsers}</h2>
                  <div className="text-muted mt-auto">
                    <i className="bi bi-people fs-4"></i>
                  </div>
                </div>
              </div>
              <div className="col-md-3">
                <div className="card border-0 shadow-sm p-4 rounded-3 h-100 bg-white">
                  <p className="small text-muted fw-bold mb-1">Applicants</p>
                  <h2 className="fw-bold mb-3">{stats.totalApplicants}</h2>
                  <div className="text-muted mt-auto">
                    <i className="bi bi-person-badge fs-4"></i>
                  </div>
                </div>
              </div>
              <div className="col-md-3">
                <div className="card border-0 shadow-sm p-4 rounded-3 h-100 bg-white">
                  <p className="small text-muted fw-bold mb-1">Employers</p>
                  <h2 className="fw-bold mb-3">{stats.totalEmployers}</h2>
                  <div className="text-muted mt-auto">
                    <i className="bi bi-building fs-4"></i>
                  </div>
                </div>
              </div>
              <div className="col-md-3">
                <div className="card border-0 shadow-sm p-4 rounded-3 h-100 bg-white">
                  <p className="small text-muted fw-bold mb-1">
                    Pending Approvals
                  </p>
                  <h2 className="fw-bold mb-3">{stats.pendingCount}</h2>
                  <div className="text-muted mt-auto">
                    <i className="bi bi-clock-history fs-4"></i>
                  </div>
                </div>
              </div>
            </div>

            <div className="card border-0 shadow-sm rounded-4 p-4 mb-5 bg-white">
              <h5 className="fw-bold mb-1">User Management</h5>
              <p className="text-muted small mb-4">Manage user accounts and view audit history</p>
              <div className="d-flex gap-2 mb-4">
                <button onClick={() => { setActiveTab("Applicants"); setUnpendingPage(1); }} className={`btn btn-sm px-3 fw-bold rounded-2 ${activeTab === "Applicants" ? "btn-dark" : "btn-outline-secondary"}`}>Applicants</button>
                <button onClick={() => { setActiveTab("Employers"); setUnpendingPage(1); }} className={`btn btn-sm px-3 fw-bold rounded-2 ${activeTab === "Employers" ? "btn-dark" : "btn-outline-secondary"}`}>Employers</button>
              </div>
              <div className="row g-2 mb-4 align-items-center">
                <div className="col-md-5"><div className="input-group bg-light rounded-3 px-2 border"><span className="input-group-text bg-transparent border-0"><i className="bi bi-search text-muted"></i></span><input type="text" className="form-control bg-transparent border-0 py-2 shadow-none small" placeholder="Search name or email" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} /></div></div>
                <div className="col-md-2"><input type="text" className="form-control bg-light border py-2 small text-muted" placeholder="From" value={fromDateInput} onFocus={(e) => (e.target.type = "date")} onBlur={(e) => (e.target.type = e.target.value ? "date" : "text")} onChange={(e) => setFromDateInput(e.target.value)} /></div>
                <div className="col-md-2"><input type="text" className="form-control bg-light border py-2 small text-muted" placeholder="To" value={toDateInput} onFocus={(e) => (e.target.type = "date")} onBlur={(e) => (e.target.type = e.target.value ? "date" : "text")} onChange={(e) => setToDateInput(e.target.value)} /></div>
                <div className="col-md-3 d-flex gap-2"><button className="btn btn-light border w-100 fw-bold py-2" onClick={handleClearFilters}>Clear</button><button className="btn btn-dark w-100 fw-bold py-2" onClick={handleApplyFilters} style={{ backgroundColor: "#1e293b" }}>Apply</button></div>
              </div>
              <div className="table-responsive mb-4">
                <table className="table align-middle">
                  <thead className="table-light"><tr className="small text-muted"><th className="border-0 ps-3">Full Name</th><th className="border-0">Email</th><th className="border-0">Phone Number</th><th className="border-0">Verification Doc</th>{activeTab === "Employers" && (<>
                          <th className="border-0">Business Title</th><th className="border-0">Business Website</th><th className="border-0">Year Founded</th><th className="border-0">Position Title</th></>)}<th className="border-0">Date Registered</th><th className="border-0">Status</th><th className="border-0 text-end pe-3">Action</th></tr></thead>
                  <tbody>
                    {isLoading ? (<tr><td colSpan={activeTab === "Employers" ? "11" : "7"} className="text-center py-5"><div className="spinner-border spinner-border-sm" /></td></tr>
                    ) : unpendingUsers.length > 0 ? (
                      unpendingUsers.map((user) => (
                        <tr key={user.user_id} className="small">
                          <td className="py-3 ps-3 fw-medium">{user.full_name || user.name}</td>
                          <td className="text-muted">{user.email}</td>
                          <td className="text-muted">{user.phone_number}</td>
                          <td className="text-muted"><a href={`http://127.0.0.1:5000/static/${user.verification_doc}`} target="_blank" rel="noopener noreferrer" className="btn btn-link p-0 text-primary text-decoration-none small">View Doc</a></td>
                          {activeTab === "Employers" && (<>
                              <td className="text-muted">{user.business_title}</td>
                              <td className="text-muted"><a href={user.business_website} target="_blank" rel="noopener noreferrer">{user.business_website}</a></td>
                              <td className="text-muted">{user.year_founded}</td>
                              <td className="text-muted">{user.position_title}</td></>)}
                          <td className="text-muted">{new Date(user.date_registered).toLocaleDateString()}</td>
                          <td className="text-muted">
                            {editingUserId === user.user_id ? (
                              <select className="form-select form-select-sm" value={selectedStatus} onChange={(e) => setSelectedStatus(e.target.value)} autoFocus>
                                <option value="Verified">Verified</option><option value="Pending">Pending</option><option value="Rejected">Rejected</option></select>
                            ) : (<span className={`badge ${user.status === "Verified" ? "bg-success-subtle text-success-emphasis" : "bg-danger-subtle text-danger-emphasis"}`}>{user.status}</span>)}</td>
                          <td className="text-end pe-3">
                            {editingUserId === user.user_id ? (
                              <div className="d-flex gap-2 justify-content-end"><button className="btn btn-sm btn-success" onClick={() => handleSaveStatus(user.user_id)}>Save</button><button className="btn btn-sm btn-secondary" onClick={() => setEditingUserId(null)}>Cancel</button></div>
                            ) : (<button className="btn btn-sm btn-light border" onClick={() => { setEditingUserId(user.user_id); setSelectedStatus(user.status); }}>Edit Status</button>)}</td>
                        </tr>))
                    ) : (<tr><td colSpan={activeTab === "Employers" ? "11" : "7"} className="text-center py-5 text-muted">No results.</td></tr>)}
                  </tbody>
                </table>
              </div>
              <div className="d-flex justify-content-center align-items-center gap-3"><button className="btn btn-link text-decoration-none text-muted p-0 fw-bold small" disabled={unpendingPage === 1} onClick={() => setUnpendingPage((p) => p - 1)}>Previous</button><div className="d-flex align-items-center justify-content-center rounded bg-dark text-white fw-bold small" style={{ width: "28px", height: "28px" }}>{unpendingPage}</div><button className="btn btn-link text-decoration-none text-muted p-0 fw-bold small" disabled={unpendingPage >= unpendingTotalPages} onClick={() => setUnpendingPage((p) => p + 1)}>Next</button></div>
            </div>

            <div className="card border-0 shadow-sm rounded-4 p-4 mb-5 bg-white">
              <h5 className="fw-bold mb-1">Pending Approvals</h5>
              <p className="text-muted small mb-4">Review new account requests</p>
              <div className="d-flex gap-2 mb-4"><button onClick={() => { setPendingTab("Applicants"); setPendingPage(1); }} className={`btn btn-sm px-3 fw-bold rounded-2 ${pendingTab === "Applicants" ? "btn-dark" : "btn-outline-secondary"}`}>Applicants</button><button onClick={() => { setPendingTab("Employers"); setPendingPage(1); }} className={`btn btn-sm px-3 fw-bold rounded-2 ${pendingTab === "Employers" ? "btn-dark" : "btn-outline-secondary"}`}>Employers</button></div>
              <div className="table-responsive">
                <table className="table align-middle">
                  <thead className="table-light"><tr className="small text-muted fw-bold"><th className="border-0 ps-3">Full Name</th><th className="border-0">Email</th><th className="border-0">Phone Number</th><th className="border-0">Verification Doc</th>{pendingTab === "Employers" && (<>
                          <th className="border-0">Business Title</th><th className="border-0">Business Website</th><th className="border-0">Year Founded</th><th className="border-0">Position Title</th></>)}<th className="border-0">Registered</th><th className="border-0">Status</th><th className="border-0 text-center">Actions</th></tr></thead>
                  <tbody>
                    {isLoading ? (<tr><td colSpan={pendingTab === "Employers" ? "11" : "7"} className="text-center py-5"><div className="spinner-border spinner-border-sm" /></td></tr>
                    ) : pendingUsers.length > 0 ? (
                      pendingUsers.map((user) => (
                        <tr className="small" key={user.user_id}>
                          <td className="fw-bold ps-3">{user.full_name}</td><td>{user.email}</td><td>{user.phone_number}</td>
                          <td><a href={`http://127.0.0.1:5000/static/${user.verification_doc}`} target="_blank" rel="noopener noreferrer" className="btn btn-link p-0 text-primary text-decoration-none small">View Doc</a></td>
                          {pendingTab === "Employers" && (<><td>{user.business_title}</td><td><a href={user.business_website} target="_blank" rel="noopener noreferrer">{user.business_website}</a></td><td>{user.year_founded}</td><td>{user.position_title}</td></>)}
                          <td>{new Date(user.date_registered).toLocaleDateString()}</td>
                          <td><span className={`badge bg-warning-subtle text-warning-emphasis`}>Pending</span></td>
                          <td className="text-center"><div className="d-flex gap-2 justify-content-center"><button className="btn btn-success btn-sm px-2 py-1" onClick={() => handleStatusUpdate(user.user_id, "Verified", user.full_name)}><i className="bi bi-check-lg"></i> Approve</button><button className="btn btn-danger btn-sm px-2 py-1" onClick={() => handleStatusUpdate(user.user_id, "Rejected", user.full_name)}><i className="bi bi-x-lg"></i> Reject</button></div></td>
                        </tr>))
                    ) : (<tr><td colSpan={pendingTab === "Employers" ? "11" : "7"} className="text-center py-4 text-muted small">No pending requests.</td></tr>)}
                  </tbody>
                </table>
              </div>
              {pendingUsers.length > 0 && (<div className="d-flex justify-content-center align-items-center gap-3 mt-4"><button className="btn btn-link text-decoration-none text-muted p-0 fw-bold small" disabled={pendingPage === 1} onClick={() => setPendingPage((p) => p - 1)}>Previous</button><div className="d-flex align-items-center justify-content-center rounded bg-dark text-white fw-bold small" style={{ width: "28px", height: "28px" }}>{pendingPage}</div><button className="btn btn-link text-decoration-none text-muted p-0 fw-bold small" disabled={pendingPage >= pendingTotalPages} onClick={() => setPendingPage((p) => p + 1)}>Next</button></div>)}
            </div>

            <div className="card border-0 shadow-sm rounded-4 p-4 mb-5 bg-white">
              <h5 className="fw-bold mb-1">User Status Audit Trail</h5>
              <p className="text-muted small mb-4">History of user status changes made by admins.</p>
              <div className="table-responsive mb-4">
                <table className="table align-middle">
                  <thead className="table-light">
                    <tr className="small text-muted">
                      <th className="border-0 ps-3">Full Name</th>
                      <th className="border-0">Email</th>
                      <th className="border-0">Date Registered</th>
                      <th className="border-0">User Type</th>
                      <th className="border-0">Updated Status</th>
                      <th className="border-0">Updated By</th>
                      <th className="border-0">Date Audited</th>
                    </tr>
                  </thead>
                  <tbody>
                  {isLoading ? (
                    <tr><td colSpan="7" className="text-center py-5"><div className="spinner-border spinner-border-sm" /></td></tr>
                  ) : auditLogs.length > 0 ? (
                    auditLogs.map((log) => (
                      <tr key={log.user_status_audit_id} className="small">
                        <td className="py-3 ps-3 fw-medium">{log.full_name}</td>
                        <td className="text-muted">{log.email}</td>
                        <td className="text-muted">{formatDate(log.date_registered)}</td>
                        <td className="text-muted">{log.user_type === 'A' ? 'Applicant' : 'Employer'}</td>
                        <td className="text-muted"><span className={`badge ${log.updated_status === "Verified" ? "bg-success-subtle text-success-emphasis" : log.updated_status === "Pending" ? "bg-warning-subtle text-warning-emphasis" : "bg-danger-subtle text-danger-emphasis"}`}>{log.updated_status}</span></td>
                        <td className="text-muted">{log.updated_by}</td>
                        <td className="text-muted">{formatDate(log.date_audited)}</td>
                      </tr>
                    ))
                  ) : (
                    <tr><td colSpan="7" className="text-center py-5 text-muted">No audit logs found.</td></tr>
                  )}
                  </tbody>
                </table>
              </div>
              <div className="d-flex justify-content-center align-items-center gap-3">
                <button className="btn btn-link text-decoration-none text-muted p-0 fw-bold small" disabled={auditPage === 1} onClick={() => setAuditPage(p => p - 1)}>Previous</button>
                <div className="d-flex align-items-center justify-content-center rounded bg-dark text-white fw-bold small" style={{ width: "28px", height: "28px" }}>{auditPage}</div>
                <button className="btn btn-link text-decoration-none text-muted p-0 fw-bold small" disabled={auditPage >= auditTotalPages} onClick={() => setAuditPage(p => p + 1)}>Next</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminConsole;
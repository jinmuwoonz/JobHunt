import React, { useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

const Register = ({ setCurrentUser }) => {
  const navigate = useNavigate();
  const formRef = useRef(null);

  const [role, setRole] = useState("Applicant");
  const [fileName, setFileName] = useState("No file chosen");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [adminUsername, setAdminUsername] = useState("");
  const [adminPassword, setAdminPassword] = useState("");

  // --- States for Character Counters ---
  const [businessName, setBusinessName] = useState("");
  const [businessDesc, setBusinessDesc] = useState("");
  const [businessWebsite, setBusinessWebsite] = useState("");
  const [positionTitle, setPositionTitle] = useState("");

  const handleFileChange = (e) => {
    const file = e.target.files && e.target.files[0];
    
    if (file) {
      if (file.type !== "application/pdf") {
        if (window.Swal) {
          window.Swal.fire({
            icon: 'error',
            title: 'Invalid File Type',
            text: 'Please upload a PDF for the verification document.',
            confirmButtonColor: '#d33'
          });
        } else {
          alert("Please upload a PDF for the verification document.");
        }
        
        e.target.value = null;
        setFileName("No file chosen");
        return;
      }

      const maxSizeInBytes = 10 * 1024 * 1024;

      if (file.size > maxSizeInBytes) {
        if (window.Swal) {
          window.Swal.fire({
            icon: 'error',
            title: 'File Too Large',
            text: 'Please upload a verification document smaller than 10MB.',
            confirmButtonColor: '#d33'
          });
        } else {
          alert("File is too large. Please upload a file smaller than 10MB.");
        }
        
        e.target.value = null;
        setFileName("No file chosen");
        return; 
      }

      setFileName(file.name);
    } else {
      setFileName("No file chosen");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const formData = new FormData(formRef.current);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (response.ok) {
        setCurrentUser(data.user);

        if (window.Swal) {
          window.Swal.fire({
            title: "Account Created!",
            text: "Welcome! You are now logged in and will be redirected.",
            icon: "success",
            timer: 2000,
            showConfirmButton: false,
            timerProgressBar: true,
          }).then(() => {
            const redirectUrl =
              data.user.user_type === "A" ? "/my-applications" : "/dashboard";
            navigate(redirectUrl);
          });
        } else {
          const redirectUrl =
            data.user.user_type === "A" ? "/my-applications" : "/dashboard";
          navigate(redirectUrl);
        }
      } else {
        let title = "Registration Failed";
        let icon = "error";

        if (response.status === 400) {
            title = "Invalid Input";
            icon = "warning"; 
        }

        if (window.Swal) {
          window.Swal.fire({
            title: title,
            text: data.message || "An error occurred.", 
            icon: icon,
            confirmButtonColor: "#5a46e5",
          });
        }
      }
    } catch (error) {
      console.error("Registration error:", error);
      if (window.Swal) {
        window.Swal.fire({
          title: "Error",
          text: "An unexpected error occurred. Please try again.",
          icon: "error",
          confirmButtonColor: "#5a46e5",
        });
      }
    }
  };

  const handleAdminLogin = async (e) => {
    e.preventDefault();

    try {
      const response = await fetch("/api/auth/admin-login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: adminUsername,
          password: adminPassword,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setCurrentUser(data.user);
        setIsAdminModalOpen(false);

        if (window.Swal) {
          window.Swal.fire({
            title: "Admin Access Granted",
            text: "Redirecting to Admin Console...",
            icon: "success",
            timer: 1500,
            showConfirmButton: false,
          });
        }

        navigate("/admin/dashboard");
      } else {
        if (window.Swal) {
          window.Swal.fire({
            title: "Login Failed",
            text: data.message || "Invalid credentials.",
            icon: "error",
            confirmButtonColor: "#5a46e5",
          });
        }
      }
    } catch (error) {
      console.error("Admin login error:", error);
      if (window.Swal) {
        window.Swal.fire({
          title: "Error",
          text: "An unexpected error occurred. Please try again.",
          icon: "error",
          confirmButtonColor: "#5a46e5",
        });
      }
    }
  };

  return (
    <div
      className="min-vh-100 py-5 d-flex align-items-center justify-content-center"
      style={{
        background: "linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)",
      }}
    >
      <div style={{ maxWidth: "650px", width: "95%" }}>
        <div className="text-end mb-2">
          <button
            type="button"
            onClick={() => setIsAdminModalOpen(true)}
            className="btn btn-link p-0 small text-decoration-underline text-muted fw-bold border-0 shadow-none"
          >
            Are you an admin?
          </button>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="card border-0 shadow-lg p-4 p-md-5 bg-white"
          style={{ borderRadius: "24px" }}
        >
          <div className="text-center mb-4">
            <h2 className="fw-bold mb-1">Create Account</h2>
            <p className="text-muted small">
              Join our professional community to start your journey.
            </p>
            <div
              style={{
                height: "3px",
                width: "40px",
                backgroundColor: "#5a46e5",
                margin: "auto",
              }}
            ></div>
          </div>

          <form ref={formRef} onSubmit={handleSubmit}>
            <div className="row g-3 mb-3 text-start">
              <div className="col-md-4">
                <label className="form-label small fw-bold text-secondary">
                  First Name <span className="text-danger">*</span>
                </label>
                <input
                  name="first_name"
                  type="text"
                  className="form-control bg-light border-0 py-2 px-3 shadow-none"
                  placeholder="First"
                  maxLength={50}
                  required
                />
              </div>
              <div className="col-md-4">
                <label className="form-label small fw-bold text-secondary">
                  Middle Name
                </label>
                <input
                  name="middle_name"
                  type="text"
                  className="form-control bg-light border-0 py-2 px-3 shadow-none"
                  placeholder="Middle"
                  maxLength={50} 
                />
              </div>
              <div className="col-md-4">
                <label className="form-label small fw-bold text-secondary">
                  Last Name <span className="text-danger">*</span>
                </label>
                <input
                  name="last_name"
                  type="text"
                  className="form-control bg-light border-0 py-2 px-3 shadow-none"
                  placeholder="Last"
                  maxLength={50} 
                  required
                />
              </div>
            </div>

            <div className="mb-3 text-start">
              <label className="form-label small fw-bold text-secondary">
                Email Address <span className="text-danger">*</span>
              </label>
              <input
                name="email"
                type="email"
                className="form-control bg-light border-0 py-2 px-3 shadow-none"
                placeholder="your.email@example.com"
                maxLength={150} 
                required
              />
            </div>

            <div className="mb-3 text-start">
              <label className="form-label small fw-bold text-secondary">
                Phone Number <span className="text-danger">*</span>
              </label>
              <input
                name="phone_number"
                type="tel"
                className="form-control bg-light border-0 py-2 px-3 shadow-none"
                placeholder="Enter your phone number"
                maxLength={20} 
                required
              />
            </div>

            <div className="mb-3 text-start">
              <label className="form-label small fw-bold text-secondary">
                Password <span className="text-danger">*</span>
              </label>
              <div className="position-relative">
                <input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  className="form-control bg-light border-0 py-2 ps-3 pe-5 shadow-none"
                  placeholder="Create a password"
                  required
                />
                <button
                  type="button"
                  className="btn position-absolute top-50 end-0 translate-middle-y border-0 bg-transparent text-secondary pe-3 shadow-none"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  <i
                    className={`bi ${showPassword ? "bi-eye-fill" : "bi-eye"}`}
                  ></i>
                </button>
              </div>
            </div>

            <div className="mb-3 text-start">
              <label className="form-label small fw-bold text-secondary">
                Confirm Password <span className="text-danger">*</span>
              </label>
              <div className="position-relative">
                <input
                  name="password2"
                  type={showConfirmPassword ? "text" : "password"}
                  className="form-control bg-light border-0 py-2 ps-3 pe-5 shadow-none"
                  placeholder="Confirm password"
                  required
                />
                <button
                  type="button"
                  className="btn position-absolute top-50 end-0 translate-middle-y border-0 bg-transparent text-secondary pe-3 shadow-none"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  <i
                    className={`bi ${
                      showConfirmPassword ? "bi-eye-fill" : "bi-eye"
                    }`}
                  ></i>
                </button>
              </div>
            </div>

            <div className="mb-4 text-start">
              <label className="form-label small fw-bold text-secondary d-block">
                Register as:
              </label>
              <div className="d-flex gap-4 p-3 bg-light rounded-3 shadow-sm border">
                <div className="form-check">
                  <input
                    className="form-check-input"
                    type="radio"
                    name="userType"
                    value="A"
                    id="applicant"
                    checked={role === "Applicant"}
                    onChange={() => setRole("Applicant")}
                  />
                  <label
                    className="form-check-label small fw-medium"
                    htmlFor="applicant"
                  >
                    Applicant
                  </label>
                </div>
                <div className="form-check">
                  <input
                    className="form-check-input"
                    type="radio"
                    name="userType"
                    value="E"
                    id="employer"
                    checked={role === "Employer"}
                    onChange={() => setRole("Employer")}
                  />
                  <label
                    className="form-check-label small fw-medium"
                    htmlFor="employer"
                  >
                    Employer
                  </label>
                </div>
              </div>
            </div>

            <AnimatePresence mode="wait">
              {role === "Employer" && (
                <motion.div
                  key="employer-fields"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.3 }}
                  className="text-start"
                >
                  <div className="mb-3">
                    <div className="d-flex justify-content-between">
                        <label className="form-label small fw-bold text-secondary">
                        Business Name <span className="text-danger">*</span>
                        </label>
                        <span className="small text-muted" style={{ fontSize: '0.75rem' }}>
                            {businessName.length} / 50
                        </span>
                    </div>
                    <input
                      name="business_title"
                      type="text"
                      className="form-control bg-light border-0 py-2 px-3 shadow-none"
                      placeholder="Enter your business name"
                      maxLength={50} 
                      required={role === "Employer"}
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                    />
                  </div>
                  <div className="mb-3">
                    <div className="d-flex justify-content-between">
                        <label className="form-label small fw-bold text-secondary">
                        Business Description <span className="text-danger">*</span>
                        </label>
                        <span className="small text-muted" style={{ fontSize: '0.75rem' }}>
                            {businessDesc.length} / 500
                        </span>
                    </div>
                    <textarea
                      name="business_desc"
                      className="form-control bg-light border-0 py-2 px-3 shadow-none"
                      rows="3"
                      placeholder="Describe your business"
                      maxLength={500} 
                      required={role === "Employer"}
                      value={businessDesc}
                      onChange={(e) => setBusinessDesc(e.target.value)}
                    ></textarea>
                  </div>
                  <div className="mb-3">
                    <div className="d-flex justify-content-between">
                        <label className="form-label small fw-bold text-secondary">
                            Business Website
                        </label>
                        <span className="small text-muted" style={{ fontSize: '0.75rem' }}>
                            {businessWebsite.length} / 100
                        </span>
                    </div>
                    <input
                        name="business_website"
                        type="url"
                        className="form-control bg-light border-0 py-2 px-3 shadow-none"
                        placeholder="https://your-company.com"
                        maxLength={100} 
                        value={businessWebsite}
                        onChange={(e) => setBusinessWebsite(e.target.value)}
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-secondary">
                        Year Founded <span className="text-danger">*</span>
                    </label>
                    <input
                        name="year_founded"
                        type="number"
                        className="form-control bg-light border-0 py-2 px-3 shadow-none"
                        placeholder="e.g., 2015"
                        min="1800"
                        max={new Date().getFullYear()}
                        required={role === "Employer"}
                    />
                  </div>
                  <div className="mb-3">
                    <div className="d-flex justify-content-between">
                        <label className="form-label small fw-bold text-secondary">
                        Position Title <span className="text-danger">*</span>
                        </label>
                        <span className="small text-muted" style={{ fontSize: '0.75rem' }}>
                            {positionTitle.length} / 50
                        </span>
                    </div>
                    <input
                      name="position_title"
                      type="text"
                      className="form-control bg-light border-0 py-2 px-3 shadow-none"
                      placeholder="Enter your position title"
                      maxLength={50} 
                      required={role === "Employer"}
                      value={positionTitle}
                      onChange={(e) => setPositionTitle(e.target.value)}
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="mb-4 pt-2 text-start">
              <label className="form-label small fw-bold text-secondary">
                Verification Document <span className="text-danger">*</span>
              </label>
              <div className="input-group border rounded-3 overflow-hidden bg-light">
                <button
                  type="button"
                  className="btn btn-dark btn-sm px-3 m-1 rounded-2 fw-bold shadow-none"
                  onClick={() =>
                    document
                      .querySelector('input[name="verification_doc"]')
                      .click()
                  }
                >
                  Choose File
                </button>
                <span className="input-group-text bg-transparent border-0 small text-muted flex-grow-1 text-start">
                  {fileName}
                </span>
                <input
                  name="verification_doc"
                  type="file"
                  className="d-none"
                  onChange={handleFileChange}
                  required
                  accept="application/pdf"
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn text-white w-100 py-2 fw-bold shadow-sm"
              style={{ backgroundColor: "#5a46e5", borderRadius: "10px" }}
            >
              Create Account
            </button>

            <div className="text-center mt-4 small">
              Already have an account?{" "}
              <Link
                to="/login"
                className="fw-bold text-primary text-decoration-none ms-1"
              >
                Sign In
              </Link>
            </div>
          </form>
        </motion.div>
      </div>

      <AnimatePresence>
        {isAdminModalOpen && (
          <div
            className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
            style={{
              backgroundColor: "rgba(0, 0, 0, 0.6)",
              backdropFilter: "blur(8px)",
              zIndex: 2000,
            }}
          >
            <div
              className="modal-dialog modal-dialog-centered"
              style={{ maxWidth: "420px", width: "90%" }}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="modal-content border-0 shadow-lg p-5 bg-white text-center"
                style={{ borderRadius: "28px" }}
              >
                <h2 className="fw-bold mb-1">Log In</h2>
                <p className="text-muted small">
                  Welcome back to your professional network.
                </p>
                <div
                  className="mx-auto mb-4"
                  style={{
                    height: "3px",
                    width: "40px",
                    backgroundColor: "#5a46e5",
                  }}
                ></div>

                <form onSubmit={handleAdminLogin} className="text-start">
                  <div className="mb-4">
                    <label className="form-label small fw-bold text-secondary">
                      Username
                    </label>
                    <input
                      type="text"
                      className="form-control bg-light border-0 py-2 px-3 shadow-none"
                      placeholder="Enter admin username"
                      value={adminUsername}
                      onChange={(e) => setAdminUsername(e.target.value)}
                      required
                    />
                  </div>

                  <div className="mb-5">
                    <label className="form-label small fw-bold text-secondary">
                      Password
                    </label>
                    <input
                      type="password"
                      className="form-control bg-light border-0 py-2 px-3 shadow-none"
                      placeholder="Enter admin password"
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    className="btn text-white w-100 py-2 fw-bold shadow-sm"
                    style={{ backgroundColor: "#5a46e5", borderRadius: "12px" }}
                  >
                    Log In
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsAdminModalOpen(false)}
                    className="btn btn-link w-100 text-muted small mt-3 text-decoration-none fw-bold"
                  >
                    Cancel
                  </button>
                </form>
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Register;
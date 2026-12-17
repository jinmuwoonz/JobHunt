import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

const Login = ({ setCurrentUser }) => {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);

  // Standard User States
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Admin Modal States
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [adminUsername, setAdminUsername] = useState("");
  const [adminPassword, setAdminPassword] = useState("");

  // --- STANDARD USER LOGIN ---
  const handleLogin = async (e) => {
    e.preventDefault();

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (response.ok) {
        if (window.Swal) {
          window.Swal.fire({
            title: "Login Successful!",
            text: `Welcome back, ${data.user.first_name}!`,
            icon: "success",
            confirmButtonColor: "#5a46e5",
          }).then(() => {
            setCurrentUser(data.user);
            if (data.user.user_type === "E") {
              // Employer
              navigate("/employer-dashboard");
            } else {
              // Applicant
              navigate("/my-applications");
            }
          });
        }
      } else {
        if (window.Swal) {
          window.Swal.fire({
            title: "Login Failed",
            text: data.message || "Invalid email or password.",
            icon: "error",
            confirmButtonColor: "#d33",
          });
        }
      }
    } catch (error) {
      console.error("Login error:", error);
      if (window.Swal) {
        window.Swal.fire({
          title: "Login Error",
          text: "An unexpected error occurred. Please try again later.",
          icon: "error",
          confirmButtonColor: "#d33",
        });
      }
    }
  };

  // --- ADMIN LOGIN ---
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
            title: "Login Successful!",
            text: data.message || `Welcome, ${data.user.username}!`,
            icon: "success",
            confirmButtonColor: "#5a46e5",
          }).then(() => {
            if (data.user.is_admin) {
              navigate("/admin/dashboard");
            }
          });
        } else {
          // Fallback for no Swal
          alert("Login successful!");
          if (data.user.is_admin) {
            navigate("/admin/dashboard");
          }
        }
      } else {
        setIsAdminModalOpen(false);
        if (window.Swal) {
          window.Swal.fire({
            title: "Login Failed",
            text: data.message || "Invalid Admin Credentials.",
            icon: "error",
            confirmButtonColor: "#d33",
          });
        } else {
          alert(data.message || "Invalid Admin Credentials.");
        }
      }
    } catch (error) {
      console.error("Admin login error:", error);
      if (window.Swal) {
        window.Swal.fire({
          title: "Login Error",
          text: "An unexpected error occurred during admin login.",
          icon: "error",
          confirmButtonColor: "#d33",
        });
      } else {
        alert("An unexpected error occurred during admin login.");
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
      <div style={{ maxWidth: "450px", width: "90%" }}>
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
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card border-0 shadow-lg p-4 p-md-5 bg-white text-center"
          style={{ borderRadius: "24px" }}
        >
          <h2 className="fw-bold mb-1">Sign in</h2>
          <p className="text-muted small">
            Welcome back to your professional network.
          </p>
          <div
            className="mx-auto mb-4"
            style={{ height: "3px", width: "40px", backgroundColor: "#5a46e5" }}
          ></div>

          <form onSubmit={handleLogin}>
            <div className="mb-3 text-start">
              <label className="form-label small fw-bold text-secondary">
                Email
              </label>
              <input
                type="email"
                className="form-control bg-light border-0 py-2 px-3 shadow-none"
                placeholder="Enter your registered email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="mb-2 text-start">
              <label className="form-label small fw-bold text-secondary">
                Password
              </label>
              <div className="position-relative">
                <input
                  type={showPassword ? "text" : "password"}
                  className="form-control bg-light border-0 py-2 ps-3 pe-5 mb-4 shadow-none"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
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

            <button
              type="submit"
              className="btn text-white w-100 py-2 fw-bold shadow-sm mb-4"
              style={{ backgroundColor: "#5a46e5", borderRadius: "10px" }}
            >
              Sign in
            </button>

            <div className="d-flex align-items-center mb-4">
              <hr className="flex-grow-1" />
              <span className="mx-3 text-muted small fw-bold">OR</span>
              <hr className="flex-grow-1" />
            </div>

            <p className="text-muted small mb-0">
              Don't have an account?{" "}
              <Link
                to="/signup"
                className="fw-bold text-primary text-decoration-none ms-1"
              >
                Sign Up
              </Link>
            </p>
          </form>
        </motion.div>
      </div>

      {/* --- ADMIN LOGIN POPUP (MODAL) --- */}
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
                {/* MATCHES image_984544.png */}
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

export default Login;

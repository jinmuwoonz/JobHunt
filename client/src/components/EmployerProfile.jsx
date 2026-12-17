import React, { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";

const EmployerProfile = ({ isPublicView }) => {
  const [profileData, setProfileData] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [draftData, setDraftData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const fileInputRef = useRef(null);
  const [previewImage, setPreviewImage] = useState(null);
  const [imageFile, setImageFile] = useState(null);

  const fetchProfileData = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/profile/");
      if (!response.ok) {
        throw new Error("Failed to fetch profile data.");
      }
      const data = await response.json();
      setProfileData(data);
    } catch (error) {
      console.error("Profile fetch error:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isPublicView) {
      fetchProfileData();
    } else {
      setIsLoading(false);
    }
  }, [fetchProfileData, isPublicView]);

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      const maxSizeInBytes = 10 * 1024 * 1024;

      if (file.size > maxSizeInBytes) {
        if (window.Swal) {
          window.Swal.fire({
            icon: 'error',
            title: 'File Too Large',
            text: 'Please upload an image smaller than 10MB.',
            confirmButtonColor: '#d33',
            confirmButtonText: 'OK'
          });
        } else {
          alert("File is too large. Please upload an image smaller than 10MB.");
        }
        
        e.target.value = null; 
        return; 
      }

      setImageFile(file);
      setPreviewImage(URL.createObjectURL(file));
    }
  };

  const stagePictureRemoval = () => {
    setDraftData((prev) => ({ ...prev, profile_picture: null }));
    setPreviewImage(null);
    setImageFile(null);
  };

  const openEditModal = () => {
    setDraftData({ ...profileData });
    setIsModalOpen(true);
    setPreviewImage(null);
    setImageFile(null);
  };

  const closeEditModal = () => {
    setIsModalOpen(false);
    setDraftData(null);
  };

  const updateDraftField = (field, value) =>
    setDraftData((prev) => ({ ...prev, [field]: value }));

  const handleSaveChanges = async (e) => {
    e.preventDefault();
    if (!draftData) return;

    if (!draftData.business_title || !draftData.year_founded || !draftData.position_title) {
        if (window.Swal) {
            window.Swal.fire({
                icon: 'warning',
                title: 'Missing Information',
                text: 'Please fill in all required fields (Business Name, Year, Position).',
            });
        } else {
            alert("Please fill in all required fields.");
        }
        return;
    }

    try {
      let draftDataForSave = { ...draftData };

      if (imageFile) {
        const formData = new FormData();
        formData.append("profile_picture", imageFile);
        const uploadResponse = await fetch("/api/profile/picture", {
          method: "POST",
          body: formData,
        });

        if (!uploadResponse.ok) {
          const errorData = await uploadResponse.json();
          throw new Error(errorData.message || "Failed to upload picture.");
        }

        const uploadResult = await uploadResponse.json();
        const relativeUrl = uploadResult.url.replace("/static/", "");
        draftDataForSave.profile_picture = relativeUrl;
      } 
      else {
        const pictureWasRemoved =
          profileData.profile_picture && !draftData.profile_picture;
        if (pictureWasRemoved) {
          const deleteResponse = await fetch("/api/profile/picture", {
            method: "DELETE",
          });
          if (!deleteResponse.ok) {
            const errorData = await deleteResponse.json();
            throw new Error(errorData.message || "Failed to remove picture.");
          }
        }
      }

      const response = await fetch("/api/profile/", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draftDataForSave),
      });

      if (!response.ok) {
        const errorData = await response.json();
        
        if (window.Swal) {
          await window.Swal.fire({
            icon: 'error',
            title: 'Update Failed',
            text: errorData.message || "Failed to save profile.",
            confirmButtonColor: '#d33'
          });
        } else {
          alert(errorData.message || "Failed to save profile.");
        }
        
        return; 
      }

      const updatedData = await response.json();
      setProfileData(updatedData);
      closeEditModal();

      if (window.Swal) {
        window.Swal.fire({
          icon: 'success',
          title: 'Profile Updated',
          showConfirmButton: false,
          timer: 1500
        });
      }
    } catch (error) {
      console.error("Profile save error:", error);
      if (window.Swal) {
         window.Swal.fire({
           icon: 'error',
           title: 'Error',
           text: error.message || "An unexpected error occurred.",
         });
      }
    }
  };

  const handleDeleteAccount = async () => {
    if (window.Swal) {
      const result = await window.Swal.fire({
        title: 'Are you sure?',
        text: "This action cannot be undone. All your posted jobs and data will be permanently deleted.",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Yes, delete it!'
      });

      if (!result.isConfirmed) return;
    } else {
      if (!window.confirm("Are you sure you want to delete your account? This cannot be undone.")) return;
    }

    try {
      const response = await fetch("/api/profile/", {
        method: "DELETE",
      });

      const data = await response.json();

      if (response.ok) {
        if (window.Swal) {
          await window.Swal.fire(
            'Deleted!',
            'Your account has been deleted.',
            'success'
          );
        }
        window.location.href = "/login";
      } else {
        if (window.Swal) {
          window.Swal.fire({
            title: 'Cannot Delete Account',
            text: data.error || data.message || "An error occurred.",
            icon: 'error',
            confirmButtonColor: '#d33'
          });
        } else {
          alert(data.error || data.message);
        }
      }
    } catch (error) {
      console.error("Delete account error:", error);
      if (window.Swal) {
        window.Swal.fire('Error', 'An unexpected error occurred.', 'error');
      }
    }
  };

  if (isLoading) {
    return (
      <div className="text-center p-5">
        <div className="spinner-border" />
      </div>
    );
  }

  if (!profileData && !isPublicView) {
    return (
      <div className="text-center p-5">Could not load employer profile.</div>
    );
  }

  const displayData = profileData || {};
  const currentPicture = displayData.profile_picture;
  const fullName = [
    displayData.first_name,
    displayData.middle_name,
    displayData.last_name,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="min-vh-100 bg-light py-5 text-start">
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileSelect}
        accept="image/*"
        className="d-none"
      />
      <div className="container" style={{ maxWidth: "900px" }}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card border-0 shadow-sm mb-4 overflow-hidden"
          style={{ borderRadius: "24px" }}
        >
          <div
            style={{
              height: "100px",
              background: "linear-gradient(90deg, #6366f1 0%, #d946ef 100%)",
            }}
          ></div>
          <div className="card-body px-4 pb-4 pt-0">
            <div
              className="d-flex align-items-end mb-3"
              style={{ marginTop: "-50px" }}
            >
              <div className="rounded-circle bg-white p-1 shadow-sm position-relative">
                <div
                  className="rounded-circle bg-light d-flex align-items-center justify-content-center overflow-hidden"
                  style={{
                    width: "120px",
                    height: "120px",
                    border: "4px solid white",
                    cursor: "default",
                  }}
                >
                  {currentPicture ? (
                    <img
                      src={`/static/${currentPicture}`}
                      alt="Profile"
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                      }}
                    />
                  ) : (
                    <i
                      className="bi bi-person-fill text-secondary opacity-50"
                      style={{ fontSize: "4rem" }}
                    ></i>
                  )}
                </div>
              </div>
              <div className="ms-4 mb-2 flex-grow-1">
                <h2 className="fw-bold mb-1 text-dark">{fullName}</h2>
                <span
                  className="badge px-3 py-2 rounded-pill small fw-bold"
                  style={{ backgroundColor: "#eef2ff", color: "#6366f1" }}
                >
                  Employer
                </span>
              </div>
              {!isPublicView && (
                <button
                  onClick={openEditModal}
                  className="btn btn-dark rounded-3 px-4 py-2 fw-bold btn-sm shadow-sm"
                >
                  <i className="bi bi-pencil me-2"></i>Edit Profile
                </button>
              )}
            </div>
          </div>
        </motion.div>

        <div
          className="card border-0 shadow-sm mb-4 p-4"
          style={{ borderRadius: "20px" }}
        >
          <div className="d-flex justify-content-between align-items-center mb-4">
            <h5 className="fw-bold mb-0 text-dark">Contact Information</h5>
          </div>
          <div className="row g-4">
            <div className="col-md-6">
              <label className="text-muted small d-block fw-bold mb-1">
                EMAIL
              </label>
              <span className="fw-medium text-dark">{displayData.email}</span>
            </div>
            <div className="col-md-6">
              <label className="text-muted small d-block fw-bold mb-1">
                PHONE
              </label>
              <span className="fw-medium text-dark">
                {displayData.phone_number}
              </span>
            </div>
          </div>
        </div>

        <div
          className="card border-0 shadow-sm mb-4 p-4"
          style={{ borderRadius: "20px" }}
        >
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h5 className="fw-bold mb-0 text-dark">About the Business</h5>
          </div>
          <p
            className="text-secondary mb-0 small"
            style={{ lineHeight: "1.6" }}
          >
            {displayData.business_description || "No information provided."}
          </p>
        </div>

        <div
          className="card border-0 shadow-sm mb-4 p-4"
          style={{ borderRadius: "20px" }}
        >
          <div className="d-flex justify-content-between align-items-center mb-4">
            <h5 className="fw-bold mb-0 text-dark">Business Information</h5>
          </div>
          <div className="row g-4">
            <div className="col-md-6">
              <label className="text-muted small d-block fw-bold mb-1">
                BUSINESS NAME
              </label>
              <span className="fw-medium text-dark">
                {displayData.business_title}
              </span>
            </div>
            <div className="col-md-6">
              <label className="text-muted small d-block fw-bold mb-1">
                FOUNDED
              </label>
              <span className="fw-medium text-dark">
                {displayData.year_founded}
              </span>
            </div>
            <div className="col-md-6">
              <label className="text-muted small d-block fw-bold mb-1">
                WEBSITE
              </label>
              <a
                href={displayData.business_website}
                target="_blank"
                rel="noopener noreferrer"
                className="fw-medium text-primary"
                style={{ cursor: "pointer" }}
              >
                {displayData.business_website}
              </a>
            </div>
            <div className="col-md-6">
              <label className="text-muted small d-block fw-bold mb-1">
                POSITION TITLE
              </label>
              <span className="fw-medium text-dark">
                {displayData.position_title}
              </span>
            </div>
          </div>
        </div>

        {!isPublicView && (
          <div
            className="card border-0 shadow-sm mb-5 p-4 border-danger border-start border-4"
            style={{ borderRadius: "20px" }}
          >
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
              <div>
                <h5 className="fw-bold text-danger mb-1">Delete Account</h5>
                <p className="text-muted small mb-0">
                  Once you delete your account, there is no going back. All jobs
                  will be removed.
                </p>
              </div>
              <button
                onClick={handleDeleteAccount}
                className="btn btn-outline-danger fw-bold px-4"
              >
                Delete Account
              </button>
            </div>
          </div>
        )}

        <AnimatePresence>
          {isModalOpen && !isPublicView && (
            <div
              className="modal d-block"
              style={{ backgroundColor: "rgba(0,0,0,0.6)", zIndex: 1060 }}
            >
              <div className="modal-dialog modal-dialog-centered modal-lg modal-dialog-scrollable">
                <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.9, opacity: 0 }}
                  className="modal-content border-0 shadow-lg"
                  style={{ borderRadius: "16px" }}
                >
                  <div className="modal-header border-0 px-4 pt-4">
                    <h5 className="fw-bold mb-0">Edit Profile</h5>
                    <button
                      type="button"
                      onClick={closeEditModal}
                      className="btn-close shadow-none"
                    ></button>
                  </div>
                  <div className="modal-body p-4 text-start">
                    <form onSubmit={handleSaveChanges}>
                        <h6 className="fw-bold text-dark mb-3 text-center">
                        Profile Picture
                        </h6>
                        <div className="d-flex flex-column align-items-center mb-4">
                        <div
                            className="rounded-circle bg-light d-flex align-items-center justify-content-center overflow-hidden"
                            style={{
                            width: "80px",
                            height: "80px",
                            border: "3px solid white",
                            }}
                        >
                            {previewImage ||
                            (draftData && draftData.profile_picture) ? (
                            <img
                                src={
                                previewImage ||
                                `/static/${draftData.profile_picture}`
                                }
                                alt="Preview"
                                style={{
                                width: "100%",
                                height: "100%",
                                objectFit: "cover",
                                }}
                            />
                            ) : (
                            <i
                                className="bi bi-person-fill text-secondary opacity-50"
                                style={{ fontSize: "2.5rem" }}
                            ></i>
                            )}
                        </div>
                        <div className="d-flex gap-2 mt-3">
                            {!previewImage ? (
                            <>
                                <button
                                type="button"
                                className="btn btn-sm btn-outline-dark"
                                onClick={() => fileInputRef.current.click()}
                                >
                                Upload
                                </button>
                                {draftData && draftData.profile_picture && (
                                <button
                                    type="button"
                                    className="btn btn-sm btn-outline-danger"
                                    onClick={stagePictureRemoval}
                                >
                                    Remove
                                </button>
                                )}
                            </>
                            ) : (
                            <>
                                <button
                                type="button"
                                className="btn btn-sm btn-outline-dark"
                                onClick={() => fileInputRef.current.click()}
                                >
                                Change
                                </button>
                                <button
                                type="button"
                                className="btn btn-sm btn-light"
                                onClick={() => {
                                    setPreviewImage(null);
                                    setImageFile(null);
                                }}
                                >
                                Cancel Upload
                                </button>
                            </>
                            )}
                        </div>
                        </div>
                        <hr className="mb-4" />
                        <h6 className="fw-bold text-dark mb-3">
                        Personal Information
                        </h6>
                        <div className="row g-3 mb-4">
                        <div className="col-md-4">
                            <label className="small fw-bold mb-1">
                            First Name{" "}
                            <i
                                className="bi bi-lock-fill text-muted ms-1"
                                style={{ fontSize: "0.7rem" }}
                            ></i>
                            </label>
                            <input
                            type="text"
                            className="form-control bg-secondary bg-opacity-10 border-0 py-2 px-3 text-muted"
                            value={draftData.first_name || ""}
                            readOnly
                            disabled
                            />
                        </div>
                        <div className="col-md-4">
                            <label className="small fw-bold mb-1">
                            Middle Name{" "}
                            <i
                                className="bi bi-lock-fill text-muted ms-1"
                                style={{ fontSize: "0.7rem" }}
                            ></i>
                            </label>
                            <input
                            type="text"
                            className="form-control bg-secondary bg-opacity-10 border-0 py-2 px-3 text-muted"
                            value={draftData.middle_name || ""}
                            readOnly
                            disabled
                            />
                        </div>
                        <div className="col-md-4">
                            <label className="small fw-bold mb-1">
                            Last Name{" "}
                            <i
                                className="bi bi-lock-fill text-muted ms-1"
                                style={{ fontSize: "0.7rem" }}
                            ></i>
                            </label>
                            <input
                            type="text"
                            className="form-control bg-secondary bg-opacity-10 border-0 py-2 px-3 text-muted"
                            value={draftData.last_name || ""}
                            readOnly
                            disabled
                            />
                        </div>
                        <div className="col-md-12">
                            <label className="small fw-bold mb-1">
                            Phone{" "}
                            <i
                                className="bi bi-lock-fill text-muted ms-1"
                                style={{ fontSize: "0.7rem" }}
                            ></i>
                            </label>
                            <input
                            type="tel"
                            className="form-control bg-secondary bg-opacity-10 border-0 py-2 px-3 text-muted"
                            value={draftData.phone_number || ""}
                            readOnly
                            disabled
                            />
                        </div>
                        </div>

                        <h6 className="fw-bold text-dark mb-3">
                        Business Information
                        </h6>
                        <div className="row mb-3 text-start">
                        <div className="col-md-6">
                            <div className="d-flex justify-content-between">
                                <label className="form-label small fw-bold">
                                Business Name <span className="text-danger">*</span>
                                </label>
                                <span className="small text-muted" style={{ fontSize: '0.75rem' }}>
                                    {(draftData.business_title || "").length} / 50
                                </span>
                            </div>
                            <input
                            type="text"
                            className="form-control bg-light border-0 py-2 px-3"
                            value={draftData.business_title || ""}
                            onChange={(e) =>
                                updateDraftField("business_title", e.target.value)
                            }
                            maxLength={50}
                            required
                            />
                        </div>
                        <div className="col-md-6">
                            <label className="form-label small fw-bold">
                            Founded Year <span className="text-danger">*</span>
                            </label>
                            <input
                            type="number"
                            className="form-control bg-light border-0 py-2 px-3"
                            value={draftData.year_founded || ""}
                            onChange={(e) =>
                                updateDraftField("year_founded", e.target.value)
                            }
                            min="1800"
                            max={new Date().getFullYear()}
                            required
                            />
                        </div>
                        </div>
                        <div className="row mb-3 text-start">
                        <div className="col-md-6">
                            <div className="d-flex justify-content-between">
                                <label className="form-label small fw-bold">
                                Website
                                </label>
                                <span className="small text-muted" style={{ fontSize: '0.75rem' }}>
                                    {(draftData.business_website || "").length} / 100
                                </span>
                            </div>
                            <input
                            type="url"
                            className="form-control bg-light border-0 py-2 px-3"
                            value={draftData.business_website || ""}
                            onChange={(e) =>
                                updateDraftField("business_website", e.target.value)
                            }
                            maxLength={100}
                            placeholder="https://example.com"
                            />
                        </div>
                        <div className="col-md-6">
                            <div className="d-flex justify-content-between">
                                <label className="form-label small fw-bold">
                                Position Title <span className="text-danger">*</span>
                                </label>
                                <span className="small text-muted" style={{ fontSize: '0.75rem' }}>
                                    {(draftData.position_title || "").length} / 50
                                </span>
                            </div>
                            <input
                            type="text"
                            className="form-control bg-light border-0 py-2 px-3"
                            value={draftData.position_title || ""}
                            onChange={(e) =>
                                updateDraftField("position_title", e.target.value)
                            }
                            maxLength={50}
                            required
                            />
                        </div>
                        </div>
                        <div className="mb-4 text-start">
                        <div className="d-flex justify-content-between">
                            <label className="form-label small fw-bold">
                                About Business
                            </label>
                            <span className="small text-muted" style={{ fontSize: '0.75rem' }}>
                                {(draftData.business_description || "").length} / 500
                            </span>
                        </div>
                        <textarea
                            className="form-control bg-light border-0 py-2 px-3"
                            rows="4"
                            value={draftData.business_description || ""}
                            onChange={(e) =>
                            updateDraftField(
                                "business_description",
                                e.target.value
                            )
                            }
                            maxLength={500}
                        />
                        </div>
                        
                        <div className="d-flex gap-2 justify-content-end mt-4 pt-3 border-top">
                            <button
                                type="button"
                                onClick={closeEditModal}
                                className="btn btn-light px-4 fw-bold"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className="btn btn-dark px-4 fw-bold shadow-sm"
                            >
                                Save Changes
                            </button>
                        </div>
                    </form>
                  </div>
                </motion.div>
              </div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default EmployerProfile;
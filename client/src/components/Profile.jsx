import React, { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";

const Profile = () => {
  const fileInputRef = useRef(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [profileData, setProfileData] = useState(null);
  const [draftData, setDraftData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [previewImage, setPreviewImage] = useState(null);
  const [imageFile, setImageFile] = useState(null);

  const MAX_ABOUT_ME = 500;
  const MAX_LOCATION = 50;
  const MAX_UI_INPUT = 100;
  const MAX_UI_DESC = 500;

  const fetchProfileData = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/profile/");
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to fetch profile data.");
      }
      const data = await response.json();
      data.skills = data.skills || [];
      data.education = data.education || [];
      data.experiences = data.experiences || [];
      setProfileData(data);
    } catch (error) {
      console.error("Profile fetch error:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfileData();
  }, [fetchProfileData]);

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
            confirmButtonColor: '#d33'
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
    setDraftData(null);
    setIsModalOpen(false);
  };

  const handleSaveChanges = async () => {
    if (!draftData) return;

    // --- VALIDATION START ---
    // Check Experience fields
    if (draftData.experiences && draftData.experiences.length > 0) {
        for (const exp of draftData.experiences) {
            if (!exp.title?.trim() || !exp.company?.trim()) {
                if (window.Swal) {
                    window.Swal.fire({
                        icon: 'warning',
                        title: 'Missing Information',
                        text: 'Please fill in Role and Company for all experience entries.',
                    });
                } else {
                    alert("Please fill in Role and Company for all experience entries.");
                }
                return;
            }
        }
    }

    // Check Education fields
    if (draftData.education && draftData.education.length > 0) {
        for (const edu of draftData.education) {
            if (!edu.degree?.trim() || !edu.school?.trim()) {
                 if (window.Swal) {
                    window.Swal.fire({
                        icon: 'warning',
                        title: 'Missing Information',
                        text: 'Please fill in Degree and Institution for all education entries.',
                    });
                } else {
                    alert("Please fill in Degree and Institution for all education entries.");
                }
                return;
            }
        }
    }
    // --- VALIDATION END ---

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
        throw new Error(errorData.message || "Failed to save profile.");
      }
      const updatedData = await response.json();
      updatedData.skills = updatedData.skills || [];
      updatedData.education = updatedData.education || [];
      updatedData.experiences = updatedData.experiences || [];

      setProfileData(updatedData);
      closeEditModal();
      
      if(window.Swal) {
          window.Swal.fire({
              icon: 'success',
              title: 'Profile Updated',
              showConfirmButton: false,
              timer: 1500
          });
      }

    } catch (error) {
      console.error("Profile save error:", error);
    }
  };

  const handleDeleteAccount = async () => {
    if (window.Swal) {
        const result = await window.Swal.fire({
            title: 'Are you sure?',
            text: "This action cannot be undone. All your data and files will be permanently deleted.",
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
            // Force a full page navigation to the login page to clear all client-side state.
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
        if(window.Swal){
            window.Swal.fire('Error', 'An unexpected error occurred.', 'error');
        }
    }
  };

  const updateDraftField = (field, value) =>
    setDraftData((prev) => ({ ...prev, [field]: value }));
  const updateDraftArray = (arrayName, index, field, value) => {
    const newArray = [...(draftData[arrayName] || [])];
    newArray[index] = { ...newArray[index], [field]: value };
    setDraftData((prev) => ({ ...prev, [arrayName]: newArray }));
  };
  const addDraftItem = (arrayName, newItem) =>
    setDraftData((prev) => ({
      ...prev,
      [arrayName]: [...(prev[arrayName] || []), newItem],
    }));
  const removeDraftItem = (arrayName, index) =>
    setDraftData((prev) => ({
      ...prev,
      [arrayName]: prev[arrayName].filter((_, i) => i !== index),
    }));

  if (isLoading) {
    return (
      <div className="text-center p-5">
        <div className="spinner-border" />
      </div>
    );
  }

  if (!profileData) {
    return <div className="text-center p-5">Could not load profile.</div>;
  }

  const currentPicture = profileData.profile_picture;
  const fullName = [
    profileData.first_name,
    profileData.middle_name,
    profileData.last_name,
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
                  className="badge text-primary px-3 py-2 rounded-pill small fw-bold"
                  style={{ backgroundColor: "#e9e6ff", color: "#5a46e5" }}
                >
                  Applicant
                </span>
              </div>
              <button
                onClick={openEditModal}
                className="btn btn-dark rounded-3 px-4 py-2 fw-bold btn-sm shadow-sm"
              >
                <i className="bi bi-pencil me-2"></i>Edit Profile
              </button>
            </div>
            <p className="text-muted mb-0 small">{profileData.about}</p>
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
              <span className="fw-medium text-dark">{profileData.email}</span>
            </div>
            <div className="col-md-6">
              <label className="text-muted small d-block fw-bold mb-1">
                PHONE
              </label>
              <span className="fw-medium text-dark">
                {profileData.phone_number}
              </span>
            </div>
            <div className="col-md-6">
              <label className="text-muted small d-block fw-bold mb-1">
                LOCATION
              </label>
              <span className="fw-medium text-dark">
                {profileData.location}
              </span>
            </div>
          </div>
        </div>

        <>
          <div
            className="card border-0 shadow-sm mb-4 p-4"
            style={{ borderRadius: "20px" }}
          >
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0 text-dark">About Me</h5>
            </div>
            <p
              className="text-secondary mb-0 small"
              style={{ lineHeight: "1.6" }}
            >
              {profileData.about || "No information provided."}
            </p>
          </div>

          <div
            className="card border-0 shadow-sm mb-4 p-4"
            style={{ borderRadius: "20px" }}
          >
            <div className="d-flex justify-content-between align-items-center mb-4">
              <h5 className="fw-bold mb-0 text-dark">Skills</h5>
            </div>
            <div className="d-flex flex-wrap gap-2">
              {profileData.skills && profileData.skills.length > 0 ? (
                profileData.skills.map((skill, i) => (
                  <span
                    key={i}
                    className="badge bg-white text-dark border px-3 py-2 fw-medium shadow-sm"
                    style={{ borderRadius: "8px", fontSize: "13px" }}
                  >
                    {skill}
                  </span>
                ))
              ) : (
                <span className="text-muted small">No skills listed.</span>
              )}
            </div>
          </div>

          <div
            className="card border-0 shadow-sm mb-4 p-4"
            style={{ borderRadius: "20px" }}
          >
            <div className="d-flex justify-content-between align-items-center mb-4">
              <h5 className="fw-bold mb-0 text-dark">Experience</h5>
            </div>
            {profileData.experiences && profileData.experiences.length > 0 ? (
              profileData.experiences.map((exp, i) => (
                <div key={i} className="mb-4 border-start ps-3 ms-2">
                  <h6 className="fw-bold mb-0 text-dark">{exp.title}</h6>
                  <p className="small text-muted mb-1">
                    {exp.company} • {exp.period}
                  </p>
                  <p className="small text-secondary">{exp.desc}</p>
                </div>
              ))
            ) : (
              <span className="text-muted small">No experience listed.</span>
            )}
          </div>

          <div
            className="card border-0 shadow-sm mb-5 p-4"
            style={{ borderRadius: "20px" }}
          >
            <div className="d-flex justify-content-between align-items-center mb-4">
              <h5 className="fw-bold mb-0 text-dark">Education</h5>
            </div>
            {profileData.education && profileData.education.length > 0 ? (
              profileData.education.map((edu, i) => (
                <div key={i} className="mb-3">
                  <h6 className="fw-bold mb-0 text-dark">{edu.degree}</h6>
                  <p className="small text-muted">
                    {edu.school} • {edu.year}
                  </p>
                </div>
              ))
            ) : (
              <span className="text-muted small">No education listed.</span>
            )}
          </div>
        </>

        <div
          className="card border-0 shadow-sm mb-5 p-4 border-danger border-start border-4"
          style={{ borderRadius: "20px" }}
        >
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
            <div>
                <h5 className="fw-bold text-danger mb-1">Delete Account</h5>
                <p className="text-muted small mb-0">
                    Once you delete your account, there is no going back. Please be certain.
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

      </div>

      <AnimatePresence>
        {isModalOpen && draftData && (
          <div
            className="modal d-block"
            style={{ backgroundColor: "rgba(0,0,0,0.6)", zIndex: 1060 }}
          >
            <div className="modal-dialog modal-dialog-centered modal-lg modal-dialog-scrollable">
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                className="modal-content border-0 shadow-lg"
                style={{ borderRadius: "16px" }}
              >
                <div className="modal-header border-0 px-4 pt-4">
                  <h5 className="fw-bold m-0 text-dark">Edit Profile</h5>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={closeEditModal}
                  ></button>
                </div>
                <div className="modal-body p-4 text-start">
                  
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
                            className="btn btn-sm btn-outline-dark"
                            onClick={() => fileInputRef.current.click()}
                          >
                            Upload
                          </button>
                          {draftData && draftData.profile_picture && (
                            <button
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
                            className="btn btn-sm btn-outline-dark"
                            onClick={() => fileInputRef.current.click()}
                          >
                            Change
                          </button>
                          <button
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
                      <label className="small fw-bold mb-1">First Name <i className="bi bi-lock-fill text-muted ms-1" style={{fontSize: '0.7rem'}}></i></label>
                      <input
                        type="text"
                        className="form-control bg-secondary bg-opacity-10 border-0 py-2 px-3 text-muted"
                        value={draftData.first_name || ""}
                        readOnly
                        disabled
                        title="Name cannot be changed"
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="small fw-bold mb-1">Middle Name <i className="bi bi-lock-fill text-muted ms-1" style={{fontSize: '0.7rem'}}></i></label>
                      <input
                        type="text"
                        className="form-control bg-secondary bg-opacity-10 border-0 py-2 px-3 text-muted"
                        value={draftData.middle_name || ""}
                        readOnly
                        disabled
                        title="Name cannot be changed"
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="small fw-bold mb-1">Last Name <i className="bi bi-lock-fill text-muted ms-1" style={{fontSize: '0.7rem'}}></i></label>
                      <input
                        type="text"
                        className="form-control bg-secondary bg-opacity-10 border-0 py-2 px-3 text-muted"
                        value={draftData.last_name || ""}
                        readOnly
                        disabled
                        title="Name cannot be changed"
                      />
                    </div>
                    
                    <div className="col-md-6">
                      <label className="small fw-bold mb-1">Phone <i className="bi bi-lock-fill text-muted ms-1" style={{fontSize: '0.7rem'}}></i></label>
                      <input
                        type="text"
                        className="form-control bg-secondary bg-opacity-10 border-0 py-2 px-3 text-muted"
                        value={draftData.phone_number || ""}
                        readOnly
                        disabled
                        title="Phone number cannot be changed"
                      />
                    </div>
                    <div className="col-md-6">
                      <div className="d-flex justify-content-between">
                          <label className="small fw-bold mb-1">Location</label>
                          <span className="small text-muted" style={{fontSize: '0.75rem'}}>
                            {(draftData.location || "").length} / {MAX_LOCATION}
                          </span>
                      </div>
                      <input
                        type="text"
                        className="form-control bg-light border-0 py-2 px-3"
                        value={draftData.location || ""}
                        maxLength={MAX_LOCATION}
                        onChange={(e) =>
                          updateDraftField("location", e.target.value)
                        }
                      />
                    </div>
                  </div>

                  <div className="d-flex justify-content-between align-items-end mb-1">
                    <h6 className="fw-bold text-dark mt-4 mb-2">About Me</h6>
                    <span className="small text-muted" style={{fontSize: '0.75rem'}}>
                        {draftData.about ? draftData.about.length : 0} / {MAX_ABOUT_ME}
                    </span>
                  </div>
                  <textarea
                    className="form-control bg-light border-0 py-2 px-3 mb-4"
                    rows="5"
                    value={draftData.about || ""}
                    maxLength={MAX_ABOUT_ME}
                    onChange={(e) => updateDraftField("about", e.target.value)}
                  />

                  <h6 className="fw-bold text-dark mt-4 mb-3">Skills</h6>
                  <div className="mb-4">
                    <div className="d-flex flex-wrap gap-2 mb-3">
                      {(draftData.skills || []).map((skill, index) => (
                        <div
                          key={index}
                          className="badge d-flex align-items-center bg-primary bg-opacity-10 text-primary border border-primary-subtle rounded-pill ps-3 pe-2 py-2"
                        >
                          <span className="fw-medium">{skill}</span>
                          <button
                            className="btn-close ms-2"
                            style={{ fontSize: "8px" }}
                            onClick={() => removeDraftItem("skills", index)}
                          ></button>
                        </div>
                      ))}
                    </div>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const newSkill = e.target.skill.value;
                        if (newSkill) {
                          addDraftItem("skills", newSkill);
                          e.target.skill.value = "";
                        }
                      }}
                      className="input-group"
                    >
                      <input
                        type="text"
                        name="skill"
                        className="form-control"
                        placeholder="Add a new skill..."
                        maxLength={50}
                      />
                      <button
                        type="submit"
                        className="btn btn-outline-secondary"
                      >
                        Add
                      </button>
                    </form>
                  </div>

                  <h6 className="fw-bold text-dark mt-4 mb-3">Experience</h6>
                  <div className="mb-4">
                    {(draftData.experiences || []).map((exp, index) => (
                      <div
                        key={index}
                        className="p-3 bg-light rounded-3 mb-3 border position-relative"
                      >
                        <button
                          className="btn-close position-absolute top-0 end-0 p-2"
                          style={{ fontSize: "10px" }}
                          onClick={() => removeDraftItem("experiences", index)}
                        ></button>
                        <div className="row g-2">
                          <div className="col-md-6">
                            <label className="small fw-bold mb-1">Role <span className="text-danger">*</span></label>
                            <input
                              type="text"
                              className="form-control"
                              value={exp.title || ""}
                              maxLength={MAX_UI_INPUT} 
                              onChange={(e) =>
                                updateDraftArray(
                                  "experiences",
                                  index,
                                  "title",
                                  e.target.value
                                )
                              }
                            />
                          </div>
                          <div className="col-md-6">
                            <label className="small fw-bold mb-1">
                              Company <span className="text-danger">*</span>
                            </label>
                            <input
                              type="text"
                              className="form-control"
                              value={exp.company || ""}
                              maxLength={MAX_UI_INPUT}
                              onChange={(e) =>
                                updateDraftArray(
                                  "experiences",
                                  index,
                                  "company",
                                  e.target.value
                                )
                              }
                            />
                          </div>
                          <div className="col-md-6">
                            <label className="small fw-bold mb-1">Period</label>
                            <input
                              type="text"
                              className="form-control"
                              value={exp.period || ""}
                              placeholder="e.g., Jan 2020 - Present"
                              maxLength={MAX_UI_INPUT}
                              onChange={(e) =>
                                updateDraftArray(
                                  "experiences",
                                  index,
                                  "period",
                                  e.target.value
                                )
                              }
                            />
                          </div>
                          <div className="col-12">
                            <div className="d-flex justify-content-between">
                                <label className="small fw-bold mb-1">
                                Description
                                </label>
                                <span className="small text-muted" style={{fontSize: '0.65rem'}}>
                                    {(exp.desc || "").length} / {MAX_UI_DESC}
                                </span>
                            </div>
                            <textarea
                              className="form-control"
                              rows="2"
                              value={exp.desc || ""}
                              maxLength={MAX_UI_DESC}
                              onChange={(e) =>
                                updateDraftArray(
                                  "experiences",
                                  index,
                                  "desc",
                                  e.target.value
                                )
                              }
                            ></textarea>
                          </div>
                        </div>
                      </div>
                    ))}
                    <button
                      className="btn btn-outline-primary w-100 mt-2"
                      onClick={() =>
                        addDraftItem("experiences", {
                          title: "",
                          company: "",
                          period: "",
                          desc: "",
                        })
                      }
                    >
                      + Add Experience
                    </button>
                  </div>

                  <h6 className="fw-bold text-dark mt-4 mb-3">Education</h6>
                  <div>
                    {(draftData.education || []).map((edu, index) => (
                      <div
                        key={index}
                        className="p-3 bg-light rounded-3 mb-3 border position-relative"
                      >
                        <button
                          className="btn-close position-absolute top-0 end-0 p-2"
                          style={{ fontSize: "10px" }}
                          onClick={() => removeDraftItem("education", index)}
                        ></button>
                        <div className="row g-2">
                          <div className="col-12">
                            <label className="small fw-bold mb-1">
                              Degree/Course <span className="text-danger">*</span>
                            </label>
                            <input
                              type="text"
                              className="form-control"
                              value={edu.degree || ""}
                              maxLength={MAX_UI_INPUT}
                              onChange={(e) =>
                                updateDraftArray(
                                  "education",
                                  index,
                                  "degree",
                                  e.target.value
                                )
                              }
                            />
                          </div>
                          <div className="col-md-8">
                            <label className="small fw-bold mb-1">
                              Institution <span className="text-danger">*</span>
                            </label>
                            <input
                              type="text"
                              className="form-control"
                              value={edu.school || ""}
                              maxLength={MAX_UI_INPUT}
                              onChange={(e) =>
                                updateDraftArray(
                                  "education",
                                  index,
                                  "school",
                                  e.target.value
                                )
                              }
                            />
                          </div>
                          <div className="col-md-4">
                            <label className="small fw-bold mb-1">Year</label>
                            <input
                              type="text"
                              className="form-control"
                              value={edu.year || ""}
                              placeholder="e.g., 2015-2019"
                              maxLength={MAX_UI_INPUT}
                              onChange={(e) =>
                                updateDraftArray(
                                  "education",
                                  index,
                                  "year",
                                  e.target.value
                                )
                              }
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                    <button
                      className="btn btn-outline-primary w-100 mt-2"
                      onClick={() =>
                        addDraftItem("education", {
                          degree: "",
                          school: "",
                          year: "",
                        })
                      }
                    >
                      + Add Education
                    </button>
                  </div>

                  <div className="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
                    <button
                      className="btn btn-light px-4 fw-bold rounded-3"
                      onClick={closeEditModal}
                    >
                      Cancel
                    </button>
                    <button
                      className="btn btn-dark px-4 fw-bold rounded-3"
                      onClick={handleSaveChanges}
                    >
                      Save Changes
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Profile;
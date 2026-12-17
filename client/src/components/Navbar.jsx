import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import 'bootstrap/dist/js/bootstrap.bundle.min';
import { motion, AnimatePresence } from 'framer-motion';
  
  const typeIconMap = {
    Welcome: { icon: 'bi-gift', color: 'text-success' },
    Job: { icon: 'bi-briefcase', color: 'text-primary' },
    Applicant: { icon: 'bi-person-plus', color: 'text-info' },
    Application: { icon: 'bi-file-earmark-text', color: 'text-warning' },
    Default: { icon: 'bi-bell', color: 'text-secondary' },
  };

const Navbar = ({ currentUser, setCurrentUser }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const notifDropdownRef = useRef(null);

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isNotifOpen, setIsNotifOpen] = useState(false);

  const isActive = (path) => location.pathname === path;

  useEffect(() => {
    const fetchNotifications = async () => {
      if (!currentUser || currentUser.is_admin) return;
      try {
        const response = await fetch('/api/notifications/');
        if (response.ok) {
          const data = await response.json();
          setNotifications(data);
          setUnreadCount(data.filter(n => !n.is_read).length);
        } else {
          console.error('Failed to fetch notifications.');
        }
      } catch (error) {
        console.error('Error fetching notifications:', error);
      }
    };
    fetchNotifications();

    // Polling for new notifications every 30 seconds
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [currentUser]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notifDropdownRef.current && !notifDropdownRef.current.contains(event.target)) {
        setIsNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/log-out');
    } catch (error) {
      console.error('Logout API call failed:', error);
    } finally {
      if (window.Swal) {
        window.Swal.fire({
          title: 'Logged Out',
          text: 'You have been successfully logged out.',
          icon: 'info',
          confirmButtonColor: '#5a46e5',
        }).then(() => {
          setCurrentUser(null);
          setNotifications([]);
          setUnreadCount(0);
          navigate('/');
        });
      } else {
        setCurrentUser(null);
        setNotifications([]);
        setUnreadCount(0);
        navigate('/');
      }
    }
  };

  const handleMarkAsRead = async (notifId) => {
    try {
        const response = await fetch(`/api/notifications/${notifId}/read`, { method: 'PUT' });
        if (response.ok) {
            setNotifications(prev => prev.map(n => n.notif_id === notifId ? { ...n, is_read: 1 } : n));
            setUnreadCount(prev => prev > 0 ? prev - 1 : 0);
        }
    } catch (error) {
        console.error("Failed to mark notification as read:", error);
    }
  };

  const handleDeleteNotif = async (notifId) => {
    try {
        const response = await fetch(`/api/notifications/${notifId}`, { method: 'DELETE' });
        if (response.ok) {
            const deletedNotif = notifications.find(n => n.notif_id === notifId);
            setNotifications(prev => prev.filter(n => n.notif_id !== notifId));
            if (deletedNotif && !deletedNotif.is_read) {
                setUnreadCount(prev => prev > 0 ? prev - 1 : 0);
            }
        }
    } catch (error) {
        console.error("Failed to delete notification:", error);
    }
  };

  const getUserRoleName = () => {
    if (currentUser?.is_admin) return 'Admin';
    if (currentUser?.user_type === 'E') return 'Employer';
    if (currentUser?.user_type === 'A') return 'Applicant';
    return '';
  };
  
  if (currentUser?.is_admin) {
    return (
      <nav className="navbar navbar-light bg-white sticky-top py-3 border-bottom shadow-sm">
        <div className="container-fluid d-flex justify-content-between px-5">
            <Link className="navbar-brand d-flex align-items-center fw-bold text-decoration-none" to="/admin/dashboard">
                <div className="d-flex align-items-center justify-content-center rounded-circle me-2" 
                    style={{ width: '35px', height: '35px', backgroundColor: '#5a46e5' }}>
                    <i className="bi bi-shield-lock text-white" style={{ fontSize: '16px' }}></i>
                </div>
                <span style={{ color: '#1a2b4b', fontSize: '22px', letterSpacing: '-0.5px' }}>JobHunt Admin</span>
            </Link>
            <div className="dropdown">
                <div className="rounded-circle bg-light d-flex align-items-center justify-content-center border" style={{ width: '40px', height: '40px', cursor: 'pointer' }} data-bs-toggle="dropdown" aria-expanded="false">
                    <i className="bi bi-person-gear text-secondary fs-5"></i>
                </div>
                <ul className="dropdown-menu dropdown-menu-end shadow border-0 mt-2 p-2" style={{ borderRadius: '12px', minWidth: '180px' }}>
                    <li className="px-3 py-2 border-bottom mb-2 text-start">
                        <p className="mb-0 small fw-bold text-dark">Hi, {currentUser.username || 'Admin'}!</p>
                        <p className="mb-0 text-muted" style={{ fontSize: '11px' }}>Administrator</p>
                    </li>
                    <li>
                        <button onClick={handleLogout} className="dropdown-item text-danger fw-bold rounded-3 small">
                            <i className="bi bi-box-arrow-right me-2"></i>Logout
                        </button>
                    </li>
                </ul>
            </div>
        </div>
      </nav>
    );
  }

  return (
    <nav className="navbar navbar-expand-lg navbar-light bg-white sticky-top py-3 border-bottom shadow-sm">
      <div className="container">
        <Link className="navbar-brand d-flex align-items-center fw-bold text-decoration-none" to="/">
          <div className="d-flex align-items-center justify-content-center rounded-circle me-2" style={{ width: '35px', height: '35px', backgroundColor: '#5a46e5' }}>
            <i className="bi bi-search text-white" style={{ fontSize: '16px' }}></i>
          </div>
          <span style={{ color: '#1a2b4b', fontSize: '22px', letterSpacing: '-0.5px' }}>JobHunt</span>
        </Link>

        <div className="collapse navbar-collapse justify-content-center">
          <ul className="navbar-nav gap-4">
            {!currentUser ? (
              <>
                <li className="nav-item"><Link className={`nav-link fw-medium ${isActive('/') ? 'text-primary' : 'text-secondary'}`} to="/">Home</Link></li>
                <li className="nav-item"><Link className={`nav-link fw-medium ${isActive('/explore') ? 'text-primary' : 'text-secondary'}`} to="/explore">Explore Jobs</Link></li>
                <li className="nav-item"><Link className={`nav-link fw-medium ${isActive('/about') ? 'text-primary' : 'text-secondary'}`} to="/about">About</Link></li>
              </>
            ) : currentUser.user_type === 'E' ? (
              <>
                <li className="nav-item"><Link className={`nav-link fw-medium ${isActive('/employer-dashboard') ? 'text-primary' : 'text-secondary'}`} to="/employer-dashboard">Dashboard</Link></li>
                <li className="nav-item"><Link className={`nav-link fw-medium ${isActive('/employer/jobs') ? 'text-primary' : 'text-secondary'}`} to="/employer/jobs">My Jobs</Link></li>
                <li className="nav-item"><Link className={`nav-link fw-medium ${isActive('/employer/post-job') ? 'text-primary' : 'text-secondary'}`} to="/employer/post-job">Post a Job</Link></li>
              </>
            ) : (
              <>
                <li className="nav-item"><Link className={`nav-link fw-medium ${isActive('/explore') ? 'text-primary' : 'text-secondary'}`} to="/explore">Explore Jobs</Link></li>
                <li className="nav-item"><Link className={`nav-link fw-medium ${isActive('/my-applications') ? 'text-primary' : 'text-secondary'}`} to="/my-applications">My Applications</Link></li>
              </>
            )}
          </ul>
        </div>

        <div className="d-flex align-items-center">
          {!currentUser ? (
            <div className="d-flex gap-2">
              <Link to="/login" className="text-decoration-none"><button className="btn px-4 py-2 fw-bold text-dark" style={{ fontSize: '14px', border: '2px solid #b3d7ff', borderRadius: '10px', backgroundColor: 'transparent' }}>Login</button></Link>
              <Link to="/signup" className="text-decoration-none"><button className="btn text-white px-4 py-2 fw-bold shadow-sm" style={{ backgroundColor: '#2d50b2', borderRadius: '10px', fontSize: '14px' }}>Sign Up</button></Link>
            </div>
          ) : (
            <div className='d-flex align-items-center gap-3'>
              <div className="position-relative" ref={notifDropdownRef}>
                <div 
                    className="rounded-circle bg-light d-flex align-items-center justify-content-center border" 
                    style={{ width: '40px', height: '40px', cursor: 'pointer' }}
                    onClick={() => setIsNotifOpen(prev => !prev)}>
                    <i className="bi bi-bell text-secondary fs-5"></i>
                    {unreadCount > 0 && 
                        <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger" style={{ fontSize: '10px' }}>
                            {unreadCount}
                            <span className="visually-hidden">unread messages</span>
                        </span>
                    }
                </div>
                <AnimatePresence>
                {isNotifOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        className="dropdown-menu dropdown-menu-end shadow border-0 mt-2 p-2 show" 
                        style={{ borderRadius: '12px', width: '350px', position: 'absolute', right: 0, top: '100%' }}>
                        <div className="d-flex justify-content-between align-items-center px-3 py-2 border-bottom mb-2">
                            <h6 className="fw-bold mb-0">Notifications</h6>
                        </div>
                        <div className='overflow-auto' style={{ maxHeight: '400px' }}>
                        {notifications.length > 0 ? (
                            notifications.map(notif => (
                                <div key={notif.notif_id} className={`p-2 rounded-3 mb-1 d-flex align-items-start gap-3 ${!notif.is_read ? 'bg-light' : ''}`}>
                                    <div className={`mt-1 ${typeIconMap[notif.type]?.color || typeIconMap.Default.color}`}>
                                        <i className={`bi ${typeIconMap[notif.type]?.icon || typeIconMap.Default.icon}`}></i>
                                    </div>
                                    <div className='flex-grow-1'>
                                        <p className="mb-1 small">{notif.message}</p>
                                        <small className="text-muted">{(notif.date_sent)}</small>
                                    </div>
                                    <div className='d-flex gap-2'>
                                        {!notif.is_read && (
                                            <button className='btn btn-sm btn-link p-0 text-success' onClick={() => handleMarkAsRead(notif.notif_id)} data-bs-toggle="tooltip" title="Mark as read">
                                                <i className="bi bi-check-circle"></i>
                                            </button>
                                        )}
                                        <button className='btn btn-sm btn-link p-0 text-danger' onClick={() => handleDeleteNotif(notif.notif_id)} data-bs-toggle="tooltip" title="Delete">
                                            <i className="bi bi-trash"></i>
                                        </button>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className='text-center p-4'>
                                <p className='text-muted small'>You have no new notifications.</p>
                            </div>
                        )}
                        </div>
                    </motion.div>
                )}
                </AnimatePresence>
              </div>

              <div className="dropdown">
                <div className="rounded-circle bg-light d-flex align-items-center justify-content-center border" style={{ width: '40px', height: '40px', cursor: 'pointer' }} data-bs-toggle="dropdown" aria-expanded="false">
                  <i className="bi bi-person text-secondary fs-5"></i>
                </div>
                <ul className="dropdown-menu dropdown-menu-end shadow border-0 mt-2 p-2" style={{ borderRadius: '12px', minWidth: '180px' }}>
                  <li className="px-3 py-2 border-bottom mb-2 text-start">
                    <p className="mb-0 small fw-bold text-dark">Hi, {currentUser.first_name || currentUser.username}!</p>
                    <p className="mb-0 text-muted" style={{ fontSize: '11px' }}>{getUserRoleName()}</p>
                  </li>
                  <li><Link className={`dropdown-item fw-medium rounded-3 small mb-1 ${isActive('/profile') ? 'bg-light text-primary' : ''}`} to="/profile"><i className="bi bi-person-circle me-2"></i>Profile</Link></li>
                  <li><button onClick={handleLogout} className="dropdown-item text-danger fw-bold rounded-3 small"><i className="bi bi-box-arrow-right me-2"></i>Logout</button></li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
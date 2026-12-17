import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';

// Helper to format date
const formatDate = (dateString) => {
  const options = { year: 'numeric', month: 'long', day: 'numeric' };
  return new Date(dateString).toLocaleDateString(undefined, options);
};

const ExploreJobs = () => {
  const [jobs, setJobs] = useState([]);
  const [jobTypes, setJobTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [jobsResponse, typesResponse] = await Promise.all([
          fetch('/api/jobs/'),
          fetch('/api/jobs/types')
        ]);

        if (!jobsResponse.ok) throw new Error('Failed to fetch jobs.');
        const jobsData = await jobsResponse.json();
        setJobs(jobsData);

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

  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      const companyName = job.business_title || `${job.first_name} ${job.last_name}`;
      const matchesSearch = 
        job.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
        companyName.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesTab = activeFilter === 'All' || job.employment_type === activeFilter;
      
      return matchesSearch && matchesTab;
    });
  }, [jobs, searchTerm, activeFilter]);

  return (
    <div className="min-vh-100 d-flex flex-column" style={{ backgroundColor: '#f8f9fa' }}>
      <div className="container py-5 flex-grow-1">
        
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center mb-5">
          <h1 className="fw-bold display-5">Search and Filter Jobs</h1>
          <p className="text-muted">Find the perfect role for you based on your skills and interests.</p>
        </motion.div>

        <div className="bg-white p-4 shadow-sm mb-5 border" style={{ borderRadius: '20px' }}>
          <div className="row g-3 align-items-end">
            <div className="col-lg-5">
              <label className="form-label small fw-bold">Job Title / Company</label>
              <div className="input-group border rounded-3 overflow-hidden">
                <span className="input-group-text bg-white border-0"><i className="bi bi-search text-muted"></i></span>
                <input 
                  type="text" 
                  className="form-control border-0 py-2" 
                  placeholder="Type to search..." 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
            <div className="col-lg-7">
              <label className="form-label small fw-bold">Job Type</label>
              <div className="d-flex flex-wrap gap-2">
                <button 
                  onClick={() => setActiveFilter('All')} 
                  className={`btn btn-sm rounded-pill px-3 py-1 transition-all ${activeFilter === 'All' ? 'btn-dark' : 'btn-light border text-muted'}`}
                >
                  All
                </button>
                {jobTypes.map(f => (
                  <button 
                    key={f.job_type_id} 
                    onClick={() => setActiveFilter(f.job_type_id)} 
                    className={`btn btn-sm rounded-pill px-3 py-1 transition-all ${activeFilter === f.job_type_id ? 'btn-dark' : 'btn-light border text-muted'}`}
                  >
                    {f.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {loading && <div className="text-center py-5">Loading jobs...</div>}
        {error && <div className="alert alert-danger">Error: {error}</div>}

        {!loading && !error && (
          <div className="row g-4">
            <AnimatePresence mode='popLayout'>
              {filteredJobs.length > 0 ? (
                filteredJobs.map((job) => (
                  <motion.div 
                    key={job.job_id}
                    layout
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    whileHover={{ y: -10, transition: { duration: 0.3 } }}
                    transition={{ duration: 0.2 }}
                    className="col-md-6 col-lg-4"
                  >
                    <div 
                      className="card border-0 shadow-sm p-4 h-100 transition-all" 
                      style={{ borderRadius: '16px' }}
                    >
                      <h5 className="fw-bold mb-1">{job.title}</h5>
                      <p className="small fw-bold mb-3" style={{ color: '#5a46e5' }}>
                        {job.business_title || `${job.first_name} ${job.last_name}`}
                      </p>
                      
                      <div className="d-flex flex-column gap-2 text-muted small mb-4">
                        <span><i className="bi bi-geo-alt me-2 text-primary"></i>{job.location}</span>
                        <span><i className="bi bi-wallet2 me-2 text-primary"></i>{job.salary_range}</span>
                        <span><i className="bi bi-clock me-2 text-primary"></i>{job.employment_type_name}</span>
                      </div>

                      <div className="d-flex justify-content-between align-items-center mt-auto pt-3 border-top">
                        <span className="text-muted" style={{ fontSize: '12px' }}>
                          Posted: {formatDate(job.date_posted)}
                        </span>
                        
                        <Link to={`/job/${job.job_id}`}>
                          <motion.button 
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            className="btn btn-sm btn-outline-dark fw-bold px-3"
                          >
                            View Job
                          </motion.button>
                        </Link>
                      </div>
                    </div>
                  </motion.div>
                ))
              ) : (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="col-12 text-center py-5">
                  <i className="bi bi-search display-1 text-muted opacity-25"></i>
                  <h4 className="mt-3 text-muted">No jobs found matching your criteria.</h4>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
};

export default ExploreJobs;
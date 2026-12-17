import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom'; // Import Link for navigation

const HowItWorks = () => {
  const steps = [
    {
      num: "01",
      title: "Create Your Account",
      text: "Sign up as an applicant or employer in seconds. Choose your role and get started with your personalized dashboard.",
      color: "#0d6efd"
    },
    {
      num: "02",
      title: "Browse or Post Jobs",
      text: "Explore job opportunities with smart filters or post openings to attract the right talent immediately.",
      color: "#6610f2"
    },
    {
      num: "03",
      title: "Connect & Succeed",
      text: "Apply seamlessly or review applications efficiently. Schedule interviews and make hiring happen.",
      color: "#20c997"
    }
  ];

  return (
    <section className="py-5 bg-light">
      <div className="container py-5">
        <div className="row align-items-center">
          {/* Left Column */}
          <div className="col-lg-5 mb-5 mb-lg-0">
            <h2 className="fw-bold mb-4" style={{ fontSize: '36px' }}>How It Works</h2>
            <p className="text-muted mb-4" style={{ fontSize: '18px' }}>
              Get started in three simple steps. Our process is designed to be as effortless as possible.
            </p>
            
            {/* UPDATED: Wrapped button with Link to navigate to Explore Jobs */}
            <Link to="/explore" className="text-decoration-none">
              <button className="btn btn-dark rounded-3 px-4 py-2 d-flex align-items-center gap-2 shadow-sm">
                Get Started <i className="bi bi-arrow-right"></i>
              </button>
            </Link>
          </div>

          {/* Right Column (Steps) */}
          <div className="col-lg-6 offset-lg-1">
            <div className="d-flex flex-column gap-4">
              {steps.map((item, idx) => (
                <motion.div 
                  key={idx}
                  initial={{ opacity: 0, x: 50 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.2 }}
                  viewport={{ once: true }}
                  className="bg-white p-4 rounded-4 shadow-sm d-flex align-items-start gap-4"
                  style={{ borderRadius: '20px' }}
                >
                  <div className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold shadow-sm" 
                       style={{ width: '50px', height: '50px', backgroundColor: item.color, flexShrink: 0 }}>
                    {item.num}
                  </div>
                  <div>
                    <h5 className="fw-bold mb-1" style={{ color: '#1a202c' }}>{item.title}</h5>
                    <p className="text-muted mb-0 small" style={{ lineHeight: '1.5' }}>{item.text}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>
      
    </section>
  );
};

export default HowItWorks;
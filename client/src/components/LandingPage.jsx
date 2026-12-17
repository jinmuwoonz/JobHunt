import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom'; // Import Link for navigation

const LandingPage = () => {
  return (
    <section className="position-relative d-flex align-items-center justify-content-center"
      style={{
        minHeight: '80vh',
        background: `linear-gradient(rgba(0, 0, 0, 0.4), rgba(0, 0, 0, 0.4)), url('https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1600&q=80')`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <div className="container text-center text-white">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          {/* Headline - Exact Figma Font Size Style */}
          <h1 className="fw-bold mb-0" style={{ fontSize: '72px', letterSpacing: '-1px' }}>
            Find Your Dream Job
          </h1>
          <h1 className="fw-bold mb-4" style={{ fontSize: '72px', color: '#9283ff' }}>
            Without the Hassle
          </h1>

          <p className="mx-auto mb-5 opacity-75" style={{ maxWidth: '800px', fontSize: '18px', fontWeight: '400' }}>
            Connect talent with opportunity through clean design and intuitive navigation. 
            Built for applicants, employers, and seamless hiring experiences.
          </p>

          {/* Button Group */}
          <div className="d-flex justify-content-center gap-3">
            {/* Get Started Button - Links to Explore Page */}
            <Link to="/explore" className="text-decoration-none">
              <motion.button
                whileHover={{ scale: 1.05 }}
                className="btn text-dark fw-bold px-5 py-2 border-0"
                style={{ 
                  backgroundColor: 'rgba(255, 255, 255, 0.9)', 
                  borderRadius: '10px' 
                }}
              >
                Get Started
              </motion.button>
            </Link>

            {/* Explore Jobs Button - Links to Explore Page */}
            <Link to="/explore" className="text-decoration-none">
              <motion.button
                whileHover={{ scale: 1.05 }}
                className="btn text-white fw-bold px-5 py-2 d-flex align-items-center gap-2 border-0"
                style={{ 
                  backgroundColor: '#5a46e5', 
                  borderRadius: '10px',
                  boxShadow: '0px 10px 20px rgba(90, 70, 229, 0.3)' 
                }}
              >
                Explore Jobs <i className="bi bi-arrow-right"></i>
              </motion.button>
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default LandingPage;
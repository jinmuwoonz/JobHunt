import React from 'react';
import { motion } from 'framer-motion';

import danielPic from '../assets/images/daniel_avatar.jpg';
import bobbyPic from '../assets/images/bobby_avatar.jpg';
import rhonPic from '../assets/images/rhon_avatar.jpg';
import markPic from '../assets/images/mark_avatar.jpg';

const About = () => {
  const developers = [
    { name: "Daniel Atega", role: "Lead Backend Developer", img: danielPic },
    { name: "Bobby Daga", role: "UI Designer/Frontend Developer", img: bobbyPic },
    { name: "Rhon Marino", role: "Backend Developer", img: rhonPic },
    { name: "Mark Reyes", role: "Frontend Developer", img: markPic }
  ];

  return (
    <div className="min-vh-100 d-flex flex-column bg-white">
      <div className="container py-5 flex-grow-1">
        {/* Header */}
        <div className="text-center mb-5 pt-4">
          <h1 className="display-4 fw-bold">About <span style={{ color: '#5a46e5' }}>Us</span></h1>
          <div style={{ height: '4px', width: '60px', backgroundColor: '#5a46e5', margin: '10px auto' }}></div>
          <p className="text-muted mx-auto mt-4" style={{ maxWidth: '700px' }}>
            We are a leading provider of job matching solutions, connecting talented applicants 
            with forward-thinking employers. Our platform is built on simplicity, clarity, and trust.
          </p>
        </div>

        {/* Mission Section */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="row align-items-center bg-light p-5 rounded-4 mb-5 shadow-sm border mx-0"
          style={{ borderRadius: '24px' }}
        >
          <div className="col-lg-7">
            <h2 className="fw-bold mb-3">Our Mission</h2>
            <div style={{ height: '3px', width: '40px', backgroundColor: '#5a46e5', marginBottom: '20px' }}></div>
            
            {/* Updated Mission Content */}
            <p className="text-secondary" style={{ lineHeight: '1.7' }}>
              Providing a reliable, user-friendly, and accessible online job platform. Our mission 
              is to simplify the job search process by connecting job seekers with employers through 
              an organized and transparent system that supports efficient job matching and application management.
            </p>
            <p className="text-secondary" style={{ lineHeight: '1.7' }}>
              We aim to empower students, fresh graduates, and professionals by giving them equal access 
              to career opportunities, while also helping employers identify qualified candidates quickly 
              and effectively. Through continuous improvement and the use of modern technology, JobHunt 
              strives to bridge the gap between talent and opportunity, contributing to career growth 
              and workforce development.
            </p>
          </div>
          <div className="col-lg-5 text-center mt-4 mt-lg-0">
             {/* Updated: Changed Icon to Building Image */}
             <div className="overflow-hidden shadow-lg" style={{ borderRadius: '24px' }}>
                <img 
                  src="https://images.pexels.com/photos/302769/pexels-photo-302769.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1" 
                  alt="Modern office building" 
                  className="img-fluid"
                  style={{ width: '100%', height: 'auto', display: 'block' }}
                />
             </div>
          </div>
        </motion.div>

        {/* Developers Section */}
        <div className="text-center mt-5 pt-5 mb-5">
          <h2 className="fw-bold">Meet the Developers</h2>
          <p className="text-muted mb-5">The brilliant minds behind our platform</p>
          
          <div className="row g-4 justify-content-center">
            {developers.map((dev, i) => (
              <motion.div 
                key={i}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="col-md-3"
              >
                <img src={dev.img} alt={dev.name} className='rounded-circle bg-light mb-3 mx-auto shadow-sm border' style={{ width: '160px', height: '160px', objectFit: 'cover' }} />
                <h5 className="fw-bold mb-0">{dev.name}</h5>
                <p className="small" style={{ color: '#5a46e5' }}>{dev.role}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default About;
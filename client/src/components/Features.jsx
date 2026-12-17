import React from 'react';
import { motion } from 'framer-motion';

const Features = () => {
  const cards = [
    {
      title: "For Applicants",
      text: "Browse jobs, apply easily, and track your applications in one centralized dashboard",
      icon: "bi-people",
      color: "#0d6efd",
      img: "https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=400"
    },
    {
      title: "For Employers",
      text: "Post jobs, review qualified candidates, and manage your entire hiring process efficiently",
      icon: "bi-briefcase",
      color: "#6610f2",
      img: "https://images.unsplash.com/photo-1557804506-669a67965ba0?auto=format&fit=crop&w=400"
    },
    {
      title: "Seamless Experience",
      text: "Clean interface, intuitive navigation, and efficient workflow designed for modern hiring",
      icon: "bi-lightning-charge",
      color: "#20c997",
      img: "https://images.unsplash.com/photo-1497215728101-856f4ea42174?auto=format&fit=crop&w=400"
    }
  ];

  return (
    <section className="py-5 bg-white">
      <div className="container py-5 text-center">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-5"
        >
          <h2 className="fw-bold" style={{ fontSize: '32px', color: '#1a202c' }}>Why Choose Our Platform</h2>
          <p className="text-muted">Experience hiring simplified through modern design and powerful features.</p>
        </motion.div>

        <div className="row g-4">
          {cards.map((card, idx) => (
            <div key={idx} className="col-md-4">
              <motion.div 
                whileHover={{ y: -10 }}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                viewport={{ once: true }}
                className="card border-0 shadow-sm h-100 overflow-visible" 
                style={{ borderRadius: '16px' }}
              >
                <img src={card.img} className="card-img-top" alt={card.title} 
                     style={{ height: '200px', objectFit: 'cover', borderRadius: '16px 16px 0 0' }} />
                
                <div className="card-body text-start p-4 position-relative">
                  {/* Floating Icon */}
                  <div className="position-absolute translate-middle-y end-0 me-4 d-flex align-items-center justify-content-center shadow-sm" 
                       style={{ 
                         top: '0', 
                         width: '45px', 
                         height: '45px', 
                         backgroundColor: card.color, 
                         borderRadius: '10px' 
                       }}>
                    <i className={`bi ${card.icon} text-white fs-5`}></i>
                  </div>

                  <h5 className="fw-bold mt-2" style={{ color: '#1a202c' }}>{card.title}</h5>
                  <p className="text-muted small mb-0" style={{ lineHeight: '1.6' }}>{card.text}</p>
                </div>
              </motion.div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Features;
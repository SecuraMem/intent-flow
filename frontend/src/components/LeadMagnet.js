import React, { useState, useEffect } from 'react';
import './LeadMagnet.css';

const LeadMagnet = ({ industry = 'B2B SaaS', agencyBranding = {} }) => {
    const [leadMagnetData, setLeadMagnetData] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [formData, setFormData] = useState({});
    const [isSubmitted, setIsSubmitted] = useState(false);

    useEffect(() => {
        generateLeadMagnet();
    }, [industry, agencyBranding]);

    const generateLeadMagnet = async () => {
        setIsLoading(true);
        setError(null);
        
        try {
            const response = await fetch('http://localhost:3001/api/generate-lead-magnet', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    industry,
                    targetAudience: 'Marketing professionals and business owners',
                    agencyBranding: {
                        name: agencyBranding.name || 'IntentFlow Partner Agency',
                        primaryColor: agencyBranding.primaryColor || '#667eea',
                        email: agencyBranding.email || 'hello@agency.com',
                        phone: agencyBranding.phone || '(555) 123-4567',
                        ...agencyBranding
                    }
                })
            });

            if (!response.ok) {
                throw new Error('Failed to generate lead magnet');
            }

            const results = await response.json();
            setLeadMagnetData(results);
        } catch (err) {
            setError(err.message);
            console.error('Lead Magnet Generation Error:', err);
        } finally {
            setIsLoading(false);
        }
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        // Simulate form submission
        console.log('Form submitted:', formData);
        setIsSubmitted(true);
        
        // In a real implementation, this would trigger the automation sequence
        setTimeout(() => {
            alert('Thank you! Your free SKP audit will be delivered within 72 hours.');
        }, 1000);
    };

    if (isLoading) {
        return (
            <div className="lead-magnet loading">
                <div className="loading-spinner"></div>
                <p>Generating your white-label lead magnet...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="lead-magnet error">
                <h3>Generation Error</h3>
                <p>{error}</p>
                <button onClick={generateLeadMagnet} className="retry-btn">Retry Generation</button>
            </div>
        );
    }

    if (!leadMagnetData) {
        return (
            <div className="lead-magnet no-data">
                <p>No lead magnet data available.</p>
            </div>
        );
    }

    if (isSubmitted) {
        return (
            <div className="lead-magnet success">
                <div className="success-content">
                    <div className="success-icon">✅</div>
                    <h2>Audit Request Submitted!</h2>
                    <p>Thank you for your interest in our {industry} SKP audit.</p>
                    
                    <div className="next-steps">
                        <h3>What happens next:</h3>
                        <div className="automation-flow">
                            {leadMagnetData.automationTriggers.map((trigger, index) => (
                                <div key={index} className="automation-step">
                                    <div className="step-icon">{index + 1}</div>
                                    <div className="step-content">
                                        <h4>{trigger.action}</h4>
                                        <span className="step-timing">{trigger.delay}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="contact-info">
                        <h3>Questions? Contact us:</h3>
                        <p>📧 {leadMagnetData.agencyCustomization.contactEmail}</p>
                        <p>📞 {leadMagnetData.agencyCustomization.phoneNumber}</p>
                    </div>

                    <button 
                        className="reset-form-btn"
                        onClick={() => {
                            setIsSubmitted(false);
                            setFormData({});
                        }}
                    >
                        Submit Another Request
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="lead-magnet" style={{ '--primary-color': leadMagnetData.agencyCustomization.primaryColor }}>
            {/* Hero Section */}
            <div className="hero-section">
                <div className="agency-branding">
                    {leadMagnetData.agencyCustomization.logo && (
                        <img 
                            src={leadMagnetData.agencyCustomization.logo} 
                            alt={leadMagnetData.agencyCustomization.agencyName}
                            className="agency-logo"
                        />
                    )}
                    <h1 className="agency-name">{leadMagnetData.agencyCustomization.agencyName}</h1>
                </div>

                <div className="hero-content">
                    <h1 className="hero-headline">{leadMagnetData.landingPageContent.headline}</h1>
                    <p className="hero-subheadline">{leadMagnetData.landingPageContent.subheadline}</p>
                    
                    <div className="value-proposition">
                        <h2>{leadMagnetData.title}</h2>
                        <p>{leadMagnetData.description}</p>
                    </div>
                </div>
            </div>

            {/* Pain Points Section */}
            <div className="pain-points-section">
                <h3>Sound Familiar?</h3>
                <div className="pain-points-grid">
                    {leadMagnetData.landingPageContent.painPoints.map((point, index) => (
                        <div key={index} className="pain-point">
                            <span className="pain-icon">😤</span>
                            <p>{point}</p>
                        </div>
                    ))}
                </div>
            </div>

            {/* Form Section */}
            <div className="form-section">
                <div className="form-container">
                    <div className="form-header">
                        <h3>Get Your Free {industry} SKP Audit</h3>
                        <p className="urgency-text">{leadMagnetData.landingPageContent.urgency}</p>
                    </div>

                    <form onSubmit={handleSubmit} className="lead-form">
                        {leadMagnetData.formFields.map((field, index) => (
                            <div key={index} className="form-group">
                                <label htmlFor={field.name}>
                                    {field.label} {field.required && <span className="required">*</span>}
                                </label>
                                
                                {field.type === 'select' ? (
                                    <select 
                                        id={field.name}
                                        name={field.name}
                                        required={field.required}
                                        value={formData[field.name] || ''}
                                        onChange={handleInputChange}
                                    >
                                        <option value="">Select {field.label}</option>
                                        {field.options.map((option, optIndex) => (
                                            <option key={optIndex} value={option}>{option}</option>
                                        ))}
                                    </select>
                                ) : field.type === 'textarea' ? (
                                    <textarea
                                        id={field.name}
                                        name={field.name}
                                        placeholder={`Enter ${field.label.toLowerCase()}`}
                                        required={field.required}
                                        value={formData[field.name] || ''}
                                        onChange={handleInputChange}
                                        rows="3"
                                    />
                                ) : (
                                    <input
                                        type={field.type}
                                        id={field.name}
                                        name={field.name}
                                        placeholder={`Enter ${field.label.toLowerCase()}`}
                                        required={field.required}
                                        value={formData[field.name] || ''}
                                        onChange={handleInputChange}
                                    />
                                )}
                            </div>
                        ))}

                        <button type="submit" className="submit-btn">
                            Get My Free SKP Audit
                        </button>
                    </form>
                </div>

                {/* Deliverables Preview */}
                <div className="deliverables-preview">
                    <h3>What You'll Receive:</h3>
                    <ul className="deliverables-list">
                        {leadMagnetData.deliverables.map((deliverable, index) => (
                            <li key={index}>
                                <span className="deliverable-icon">✅</span>
                                {deliverable}
                            </li>
                        ))}
                    </ul>
                </div>
            </div>

            {/* Benefits Section */}
            <div className="benefits-section">
                <h3>Why This Audit Is Essential</h3>
                <div className="benefits-grid">
                    {leadMagnetData.landingPageContent.benefits.map((benefit, index) => (
                        <div key={index} className="benefit-card">
                            <span className="benefit-icon">🎯</span>
                            <p>{benefit}</p>
                        </div>
                    ))}
                </div>
            </div>

            {/* Social Proof */}
            <div className="social-proof-section">
                <h3>Trusted by Industry Leaders</h3>
                <div className="social-proof-grid">
                    {leadMagnetData.landingPageContent.socialProof.map((proof, index) => (
                        <div key={index} className="proof-item">
                            <span className="proof-icon">🏆</span>
                            <p>{proof}</p>
                        </div>
                    ))}
                </div>
            </div>

            {/* Final CTA */}
            <div className="final-cta">
                <h3>Ready to Dominate Your {industry} Knowledge Space?</h3>
                <p>Join the agencies that are using SKP analytics to generate $44K+ in additional revenue per client.</p>
                <button 
                    className="cta-button"
                    onClick={() => document.querySelector('.form-section').scrollIntoView({ behavior: 'smooth' })}
                >
                    Claim Your Free Audit Now
                </button>
            </div>

            {/* Footer */}
            <div className="lead-magnet-footer">
                <div className="footer-content">
                    <p>© 2024 {leadMagnetData.agencyCustomization.agencyName}. All rights reserved.</p>
                    <p>Powered by IntentFlow SKP Analytics Platform</p>
                    <div className="footer-contact">
                        <span>{leadMagnetData.agencyCustomization.contactEmail}</span>
                        <span>{leadMagnetData.agencyCustomization.phoneNumber}</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LeadMagnet;
import { useState, useEffect } from 'react';
import api from '../services/api';
import SEO from '../components/SEO';
import { FiMail, FiPhone, FiMapPin, FiSend, FiCheckCircle, FiClock } from 'react-icons/fi';

const Contact = () => {
  const [submitted, setSubmitted] = useState(false);
  const [contactInfo, setContactInfo] = useState({
    phone: '',
    email: '',
    address: 'Main Road, Near Tower Chowk',
    city: 'Gaya',
    state: 'Bihar',
    businessHours: 'Mon - Sun (7 AM - 10 PM)'
  });

  useEffect(() => {
    const fetchPublicSettings = async () => {
      try {
        const res = await api.get('/public');
        if (res.data.success && res.data.data?.contact) {
          const c = res.data.data.contact;
          setContactInfo({
            phone: c.phone || '',
            email: c.email || '',
            address: c.address || 'Main Road, Near Tower Chowk',
            city: c.city || 'Gaya',
            state: c.state || 'Bihar',
            businessHours: c.businessHours || 'Mon - Sun (7 AM - 10 PM)'
          });
        }
      } catch (err) {
        console.error('Error fetching public store settings on Contact page:', err);
      }
    };
    fetchPublicSettings();
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="py-12 md:py-16 bg-gray-50 min-h-[85vh]">
      <SEO
        title="Contact Us"
        description="Get in touch with Gaya Jii Mart support for order inquiries, vendor registration, and general questions."
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-100/80 px-3.5 py-1 rounded-full border border-emerald-200">
            Get In Touch
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mt-3 tracking-tight">
            Contact Gaya Jii Mart
          </h1>
          <p className="text-gray-500 text-xs sm:text-sm mt-2">
            Have questions, feedback, or need help with an order in Gaya? We're here for you.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start max-w-6xl mx-auto">
          
          {/* Contact Details Card */}
          <div className="lg:col-span-5 bg-emerald-950 text-white p-8 rounded-3xl space-y-8 shadow-md border border-emerald-900">
            <div>
              <h2 className="text-2xl font-bold mb-2">Contact Information</h2>
              <p className="text-xs text-emerald-200">
                Reach out to our local customer support team directly.
              </p>
            </div>

            <div className="space-y-6 text-xs sm:text-sm">
              <div className="flex items-start gap-4">
                <div className="p-3 bg-emerald-900 rounded-xl text-amber-400 shrink-0 border border-emerald-800">
                  <FiPhone className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-semibold text-emerald-200 text-xs">Phone Support</h4>
                  <p className="text-base font-bold text-white mt-0.5">{contactInfo.phone || 'Contact phone pending'}</p>
                  <p className="text-[11px] text-emerald-400">{contactInfo.businessHours}</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="p-3 bg-emerald-900 rounded-xl text-amber-400 shrink-0 border border-emerald-800">
                  <FiMail className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-semibold text-emerald-200 text-xs">Email Address</h4>
                  <p className="text-base font-bold text-white mt-0.5">{contactInfo.email || 'Contact email pending'}</p>
                  <p className="text-[11px] text-emerald-400">Fast response within 24 hours</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="p-3 bg-emerald-900 rounded-xl text-amber-400 shrink-0 border border-emerald-800">
                  <FiMapPin className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-semibold text-emerald-200 text-xs">Hub Location</h4>
                  <p className="text-sm font-semibold text-white mt-0.5">{contactInfo.address}</p>
                  <p className="text-xs text-emerald-300">{contactInfo.city}, {contactInfo.state}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Contact Form Card */}
          <div className="lg:col-span-7 bg-white p-6 sm:p-8 rounded-3xl border border-gray-200 shadow-2xs">
            {submitted ? (
              <div className="text-center py-12 space-y-4">
                <FiCheckCircle className="w-16 h-16 text-emerald-600 mx-auto" />
                <h3 className="text-2xl font-bold text-gray-900">Thank You!</h3>
                <p className="text-gray-500 text-xs sm:text-sm max-w-md mx-auto">
                  Your message has been received. Our support team will get back to you shortly.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="px-6 py-2.5 bg-emerald-600 text-white font-bold rounded-xl text-xs hover:bg-emerald-700 transition-all shadow-xs"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <h3 className="text-xl font-bold text-gray-900">Send Us a Message</h3>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="contact-name" className="block text-xs font-semibold text-gray-700 mb-1">Your Name</label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      placeholder="e.g. Rahul Kumar"
                      className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-emerald-600 focus:bg-white transition-all"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-info" className="block text-xs font-semibold text-gray-700 mb-1">Phone / Email</label>
                    <input
                      id="contact-info"
                      type="text"
                      required
                      placeholder="e.g. 9876543210"
                      className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-emerald-600 focus:bg-white transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-subject" className="block text-xs font-semibold text-gray-700 mb-1">Subject</label>
                  <input
                    id="contact-subject"
                    type="text"
                    required
                    placeholder="Order inquiry, feedback, seller inquiry..."
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-emerald-600 focus:bg-white transition-all"
                  />
                </div>

                <div>
                  <label htmlFor="contact-msg" className="block text-xs font-semibold text-gray-700 mb-1">Message</label>
                  <textarea
                    id="contact-msg"
                    rows={4}
                    required
                    placeholder="How can we help you?"
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-emerald-600 focus:bg-white transition-all"
                  ></textarea>
                </div>

                <button
                  type="submit"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs sm:text-sm transition-all shadow-xs"
                >
                  <FiSend className="w-4 h-4" />
                  <span>Send Message</span>
                </button>
              </form>
            )}
          </div>

        </div>

      </div>
    </div>
  );
};

export default Contact;

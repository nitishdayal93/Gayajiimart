import { useEffect } from 'react';

const StructuredData = () => {
  useEffect(() => {
    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'LocalBusiness',
      'name': 'Gaya Jii Mart',
      'image': 'https://gayajiimart.com/logo.png',
      '@id': 'https://gayajiimart.com',
      'url': 'https://gayajiimart.com',
      'telephone': '+91-9876543210',
      'priceRange': '₹',
      'address': {
        '@type': 'PostalAddress',
        'streetAddress': 'Main Road, Tower Chowk',
        'addressLocality': 'Gaya',
        'addressRegion': 'Bihar',
        'postalCode': '823001',
        'addressCountry': 'IN'
      },
      'openingHoursSpecification': {
        '@type': 'OpeningHoursSpecification',
        'dayOfWeek': [
          'Monday',
          'Tuesday',
          'Wednesday',
          'Thursday',
          'Friday',
          'Saturday',
          'Sunday'
        ],
        'opens': '07:00',
        'closes': '22:00'
      },
      'sameAs': [
        'https://facebook.com/gayajiimart',
        'https://instagram.com/gayajiimart'
      ]
    };

    let script = document.getElementById('json-ld-organization');
    if (!script) {
      script = document.createElement('script');
      script.id = 'json-ld-organization';
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.text = JSON.stringify(jsonLd);
  }, []);

  return null;
};

export default StructuredData;

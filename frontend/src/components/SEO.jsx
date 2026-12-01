import { useEffect } from 'react';

const SEO = ({ title, description, canonical, type = 'website', noindex = false }) => {
  useEffect(() => {
    // Set document title
    const defaultTitle = 'Gaya Jii Mart — Gaya Ka Apna Online Mart';
    document.title = title ? `${title} | Gaya Jii Mart` : defaultTitle;

    // Set meta description
    const metaDescription = document.querySelector('meta[name="description"]');
    const defaultDesc = 'Shop everyday essentials, groceries, electronics, fresh produce, and fashion online at Gaya Jii Mart with fast local delivery in Gaya, Bihar.';
    
    if (metaDescription) {
      metaDescription.setAttribute('content', description || defaultDesc);
    } else {
      const meta = document.createElement('meta');
      meta.name = 'description';
      meta.content = description || defaultDesc;
      document.head.appendChild(meta);
    }

    // Set Robots meta tag (noindex for checkout/cart/account)
    let metaRobots = document.querySelector('meta[name="robots"]');
    if (noindex) {
      if (metaRobots) {
        metaRobots.setAttribute('content', 'noindex, nofollow');
      } else {
        const meta = document.createElement('meta');
        meta.name = 'robots';
        meta.content = 'noindex, nofollow';
        document.head.appendChild(meta);
      }
    } else {
      if (metaRobots) {
        metaRobots.setAttribute('content', 'index, follow');
      }
    }

    // Set Canonical link
    const canonicalUrl = canonical || (typeof window !== 'undefined' ? window.location.origin + window.location.pathname : '');
    let linkCanonical = document.querySelector('link[rel="canonical"]');
    if (linkCanonical) {
      linkCanonical.setAttribute('href', canonicalUrl);
    } else if (canonicalUrl) {
      const link = document.createElement('link');
      link.rel = 'canonical';
      link.href = canonicalUrl;
      document.head.appendChild(link);
    }

    // Set OpenGraph title
    let ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) {
      ogTitle.setAttribute('content', title ? `${title} | Gaya Jii Mart` : defaultTitle);
    } else {
      const meta = document.createElement('meta');
      meta.setAttribute('property', 'og:title');
      meta.content = title ? `${title} | Gaya Jii Mart` : defaultTitle;
      document.head.appendChild(meta);
    }

    // Set OpenGraph description
    let ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) {
      ogDesc.setAttribute('content', description || defaultDesc);
    } else {
      const meta = document.createElement('meta');
      meta.setAttribute('property', 'og:description');
      meta.content = description || defaultDesc;
      document.head.appendChild(meta);
    }

    // Set OpenGraph type & url
    let ogType = document.querySelector('meta[property="og:type"]');
    if (ogType) {
      ogType.setAttribute('content', type);
    } else {
      const meta = document.createElement('meta');
      meta.setAttribute('property', 'og:type');
      meta.content = type;
      document.head.appendChild(meta);
    }

    let ogUrl = document.querySelector('meta[property="og:url"]');
    if (ogUrl) {
      ogUrl.setAttribute('content', canonicalUrl);
    } else if (canonicalUrl) {
      const meta = document.createElement('meta');
      meta.setAttribute('property', 'og:url');
      meta.content = canonicalUrl;
      document.head.appendChild(meta);
    }

  }, [title, description, canonical, type, noindex]);

  return null;
};

export default SEO;

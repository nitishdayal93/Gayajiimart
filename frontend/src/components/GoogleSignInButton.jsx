import { useEffect, useRef, useState } from 'react';
import { FcGoogle } from 'react-icons/fc';
import { FiAlertCircle } from 'react-icons/fi';

/**
 * Reusable Google Sign-In Component using official Google Identity Services (GSI)
 *
 * @param {Object} props
 * @param {Function} props.onSuccess - Callback receiving { credential, idToken }
 * @param {Function} props.onError - Callback receiving error message
 * @param {string} [props.text='signin_with'] - 'signin_with', 'signup_with', 'continue_with'
 * @param {string} [props.theme='outline'] - 'outline', 'filled_blue', 'filled_black'
 * @param {boolean} [props.disabled=false]
 */
export default function GoogleSignInButton({
  onSuccess,
  onError,
  text = 'signin_with',
  theme = 'outline',
  disabled = false,
}) {
  const buttonRef = useRef(null);
  const [scriptLoaded, setScriptLoaded] = useState(false);
  const [loadError, setLoadError] = useState(null);

  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

  // Load Google Identity Services script
  useEffect(() => {
    if (window.google?.accounts?.id) {
      setScriptLoaded(true);
      return;
    }

    const existingScript = document.getElementById('google-gsi-client');
    if (existingScript) {
      existingScript.addEventListener('load', () => setScriptLoaded(true));
      existingScript.addEventListener('error', () => setLoadError('Failed to load Google Identity Services'));
      return;
    }

    const script = document.createElement('script');
    script.id = 'google-gsi-client';
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => setScriptLoaded(true);
    script.onerror = () => setLoadError('Unable to load Google Identity Services. Check network connectivity.');
    document.body.appendChild(script);
  }, []);

  // Initialize and render Google button
  useEffect(() => {
    if (!scriptLoaded || !buttonRef.current || !window.google?.accounts?.id) {
      return;
    }

    if (!clientId || clientId.includes('your_google_client_id')) {
      // Configuration notice mode
      return;
    }

    try {
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: (response) => {
          if (response?.credential) {
            onSuccess({
              credential: response.credential,
              idToken: response.credential,
            });
          } else {
            onError?.('Google did not return credentials. Please try again.');
          }
        },
        auto_select: false,
        cancel_on_tap_outside: true,
      });

      // Render official Google button
      window.google.accounts.id.renderButton(buttonRef.current, {
        type: 'standard',
        shape: 'rectangular',
        theme: theme,
        text: text,
        size: 'large',
        logo_alignment: 'left',
        width: buttonRef.current.offsetWidth || 340,
      });
    } catch (err) {
      console.error('Google GSI initialization error:', err);
      setLoadError(err.message || 'Failed to initialize Google Sign-In');
    }
  }, [scriptLoaded, clientId, onSuccess, onError, text, theme]);

  // Handle fallback click when client ID is not yet provisioned in Google Cloud Console
  const handleFallbackClick = () => {
    if (!clientId || clientId.includes('your_google_client_id')) {
      onError?.(
        'Google Sign-In setup: Please set VITE_GOOGLE_CLIENT_ID in your frontend .env with your Google Cloud Console Client ID.'
      );
      return;
    }
    if (window.google?.accounts?.id) {
      window.google.accounts.id.prompt();
    }
  };

  if (!clientId || clientId.includes('your_google_client_id')) {
    return (
      <div className="w-full">
        <button
          type="button"
          onClick={handleFallbackClick}
          disabled={disabled}
          className="w-full flex items-center justify-center gap-3 py-2.5 px-4 bg-white hover:bg-slate-50 border border-gray-300 rounded-xl text-slate-700 font-semibold text-xs transition shadow-2xs hover:shadow-xs active:scale-[0.99] disabled:opacity-50"
        >
          <FcGoogle className="w-5 h-5 flex-shrink-0" />
          <span>Sign in with Google</span>
        </button>
      </div>
    );
  }

  return (
    <div className="w-full flex justify-center">
      {loadError ? (
        <div className="w-full p-2.5 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-xs text-red-700">
          <FiAlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{loadError}</span>
        </div>
      ) : (
        <div ref={buttonRef} className="w-full flex justify-center min-h-[44px]" />
      )}
    </div>
  );
}


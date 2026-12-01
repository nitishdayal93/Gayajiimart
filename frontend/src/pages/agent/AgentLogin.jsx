import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import Logo from '../../components/Logo';
import { useAuth } from '../../context/AuthContext';
import SEO from '../../components/SEO';
import {
  FiTruck,
  FiPhone,
  FiArrowRight,
  FiAlertCircle,
  FiCheckCircle,
  FiRefreshCw,
  FiEdit2,
  FiShield,
  FiLock,
} from 'react-icons/fi';

const INDIAN_PHONE_REGEX = /^[6-9]\d{9}$/;

export default function AgentLogin() {
  const [phone, setPhone] = useState('');
  const [step, setStep] = useState(1); // 1 = Mobile Input, 2 = 6-Digit OTP Verification
  const [otp, setOtp] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [localError, setLocalError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const { requestAgentOtp, verifyAgentOtp, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const timerRef = useRef(null);

  const from = location.state?.from?.pathname || '/agent/dashboard';

  // If already logged in as active Delivery Agent, navigate to dashboard
  useEffect(() => {
    if (user && user.role === 'DELIVERY_AGENT' && user.status === 'active') {
      navigate('/agent/dashboard', { replace: true });
    }
  }, [user, navigate]);

  // Manage 60-second cooldown timer
  useEffect(() => {
    if (cooldown > 0) {
      timerRef.current = setInterval(() => {
        setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
      }, 1000);
    }
    return () => clearInterval(timerRef.current);
  }, [cooldown]);

  const handlePhoneChange = (e) => {
    const cleaned = e.target.value.replace(/\D/g, '').slice(0, 10);
    setPhone(cleaned);
    setLocalError('');
  };

  // Step 1: Request Agent Mobile OTP
  const handleRequestOtp = async (e) => {
    if (e) e.preventDefault();
    setLocalError('');
    setSuccessMsg('');

    const cleanedPhone = phone.trim();
    if (!cleanedPhone || !INDIAN_PHONE_REGEX.test(cleanedPhone)) {
      setLocalError('Please enter a valid 10-digit registered agent mobile number starting with 6, 7, 8, or 9.');
      return;
    }

    setIsLoading(true);
    try {
      const fullPhone = `+91${cleanedPhone}`;
      const res = await requestAgentOtp({ phone: fullPhone, channel: 'sms' });
      setStep(2);
      setCooldown(res.cooldownSeconds || 60);
      setSuccessMsg(`OTP sent via SMS to +91 ${cleanedPhone.slice(0, 5)} ${cleanedPhone.slice(5)}`);
    } catch (err) {
      setLocalError(err.message || 'Authorization failed. This mobile number is not registered or approved for delivery agent access.');
    } finally {
      setIsLoading(false);
    }
  };

  // Step 2: Verify Agent Mobile OTP
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setLocalError('');

    const cleanOtp = otp.trim();
    if (!cleanOtp || cleanOtp.length !== 6) {
      setLocalError('Please enter the 6-digit verification code.');
      return;
    }

    setIsLoading(true);
    try {
      const fullPhone = `+91${phone.trim()}`;
      await verifyAgentOtp({
        phone: fullPhone,
        otp: cleanOtp,
      });
      navigate(from, { replace: true });
    } catch (err) {
      setLocalError(err.message || 'OTP verification failed. Please check your code or contact store admin.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleChangePhone = () => {
    setStep(1);
    setOtp('');
    setLocalError('');
    setSuccessMsg('');
  };

  const isPhoneValid = INDIAN_PHONE_REGEX.test(phone.trim());

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden">
      <SEO
        title="Delivery Partner Portal | Gaya Jii Mart"
        description="Delivery agent mobile number OTP authentication for Gaya Jii Mart logistics fleet."
      />

      {/* Subtle Ambient Background */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-96 bg-gradient-to-b from-emerald-500/10 via-amber-500/5 to-transparent blur-3xl pointer-events-none" />

      {/* Brand Header */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center relative z-10 px-4">
        <div className="inline-flex justify-center mb-3">
          <Logo variant="dark" size="lg" />
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold uppercase tracking-wider mb-2">
          <FiTruck className="w-3.5 h-3.5" />
          <span>Delivery Partner Portal</span>
        </div>

        <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
          {step === 1 ? 'Delivery Agent Sign In' : 'Verify Mobile OTP'}
        </h1>
        <p className="mt-1 text-xs text-slate-400">
          {step === 1
            ? 'Sign in securely with your admin-registered mobile number and OTP'
            : `Enter the 6-digit OTP sent to +91 ${phone.slice(0, 5)} ${phone.slice(5)}`}
        </p>
      </div>

      {/* Main Card */}
      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md relative z-10 px-4">
        <div className="bg-slate-900 text-white p-6 sm:p-8 rounded-3xl border border-slate-800 shadow-2xl relative overflow-hidden">
          
          {/* Subtle Top Ambient Bar */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-400 to-[#FF5A0A]"></div>

          {/* Feedback Alerts */}
          {localError && (
            <div className="mb-5 p-3.5 bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs rounded-2xl flex items-start gap-2.5">
              <FiAlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="leading-snug">{localError}</span>
            </div>
          )}

          {successMsg && !localError && (
            <div className="mb-5 p-3.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs rounded-2xl flex items-start gap-2.5">
              <FiCheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="leading-snug">{successMsg}</span>
            </div>
          )}

          {/* Step 1: Mobile Input Form */}
          {step === 1 && (
            <form onSubmit={handleRequestOtp} className="space-y-4">
              {/* Demo Mode Testing Helper */}
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-xs">
                <div className="flex items-center justify-between font-bold mb-1">
                  <span className="flex items-center gap-1.5 text-emerald-400">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                    Testing / Demo Mode
                  </span>
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full font-mono font-bold">
                    OTP: 123456
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 leading-tight mb-2">
                  Admin-approved Delivery Agent number click karke fill karein:
                </p>
                <button
                  type="button"
                  onClick={() => { setPhone('9811009977'); setLocalError(''); }}
                  className="px-2.5 py-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg text-[11px] transition-colors cursor-pointer"
                >
                  ⚡ Fill Agent (9811009977)
                </button>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  Registered Mobile Number
                </label>
                <div className="relative flex rounded-xl border border-slate-700 bg-slate-950 overflow-hidden focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/20 transition-all">
                  <div className="pl-3.5 pr-2.5 flex items-center gap-1.5 border-r border-slate-800 bg-slate-900/60 text-xs font-bold text-emerald-400 select-none">
                    <span role="img" aria-label="India flag">🇮🇳</span>
                    <span>+91</span>
                  </div>
                  <input
                    type="tel"
                    inputMode="tel"
                    autoFocus
                    value={phone}
                    onChange={handlePhoneChange}
                    placeholder="Enter 10-digit number"
                    maxLength={10}
                    className="w-full px-3.5 py-2.5 bg-transparent text-sm font-bold text-white focus:outline-none placeholder:text-slate-600 tracking-wider"
                    required
                  />
                  <div className="pr-3.5 flex items-center pointer-events-none text-slate-500">
                    <FiPhone className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
                  <FiShield className="w-3 h-3 text-emerald-400" />
                  <span>Only admin-created delivery agent numbers are authorized</span>
                </p>
              </div>

              <button
                type="submit"
                disabled={isLoading || !isPhoneValid}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl text-sm font-black transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 cursor-pointer disabled:cursor-not-allowed mt-3"
              >
                {isLoading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <span>Send Login OTP</span>
                    <FiArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}

          {/* Step 2: 6-Digit OTP Verification Form */}
          {step === 2 && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-slate-950 border border-slate-800 rounded-xl text-xs">
                <div>
                  <span className="text-slate-400 block text-[10px]">OTP sent to</span>
                  <span className="font-extrabold text-emerald-400 block">
                    +91 {phone.slice(0, 5)} {phone.slice(5)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleChangePhone}
                  className="flex items-center gap-1 text-slate-400 hover:text-white font-bold transition cursor-pointer shrink-0"
                >
                  <FiEdit2 className="w-3.5 h-3.5" />
                  <span>Change</span>
                </button>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5 text-center">
                  Enter 6-Digit Security OTP
                </label>
                <div className="text-center mb-2">
                  <button
                    type="button"
                    onClick={() => { setOtp('123456'); setLocalError(''); }}
                    className="inline-block px-3 py-1 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 rounded-xl text-xs font-bold cursor-pointer transition-colors"
                  >
                    💡 Demo Test OTP: <strong className="text-emerald-400">123456</strong> (Click to auto-fill)
                  </button>
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  autoFocus
                  maxLength={6}
                  value={otp}
                  onChange={(e) => {
                    setOtp(e.target.value.replace(/\D/g, '').slice(0, 6));
                    setLocalError('');
                  }}
                  placeholder="• • • • • •"
                  className="w-full py-3 px-4 text-center tracking-[0.5em] text-2xl font-black text-emerald-400 bg-slate-950 border border-slate-700 rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-slate-900 transition-all placeholder:tracking-normal placeholder:text-sm placeholder:font-normal placeholder:text-slate-700"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={isLoading || otp.length !== 6}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl text-sm font-black transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 cursor-pointer disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <span>Verify &amp; Enter Dashboard</span>
                    <FiArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              {/* Resend Cooldown */}
              <div className="pt-2 text-center text-xs">
                {cooldown > 0 ? (
                  <p className="text-slate-400 font-medium">
                    Resend code available in <span className="font-bold text-emerald-400">{cooldown}s</span>
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleRequestOtp()}
                    disabled={isLoading}
                    className="inline-flex items-center gap-1.5 text-emerald-400 font-bold hover:underline cursor-pointer disabled:opacity-50"
                  >
                    <FiRefreshCw className="w-3.5 h-3.5" />
                    <span>Resend OTP via SMS</span>
                  </button>
                )}
              </div>
            </form>
          )}

          {/* Security note */}
          <div className="mt-6 pt-5 border-t border-slate-800 text-center">
            <p className="text-[11px] text-slate-500 flex items-center justify-center gap-1.5">
              <FiLock className="w-3.5 h-3.5 text-emerald-400/80" />
              <span>TLS 1.3 End-to-End Encrypted Agent Session</span>
            </p>
          </div>
        </div>

        {/* Back to Customer Store */}
        <div className="mt-4 text-center">
          <Link to="/" className="text-xs text-slate-400 hover:text-white transition">
            ← Back to Gaya Jii Mart Store
          </Link>
        </div>
      </div>
    </div>
  );
}

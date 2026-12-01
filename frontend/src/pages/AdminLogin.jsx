import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import SEO from '../components/SEO';
import {
  FiShield,
  FiPhone,
  FiArrowRight,
  FiAlertCircle,
  FiCheckCircle,
  FiRefreshCw,
  FiEdit2,
  FiLock,
} from 'react-icons/fi';

const INDIAN_PHONE_REGEX = /^[6-9]\d{9}$/;

export default function AdminLogin() {
  const [phone, setPhone] = useState('');
  const [step, setStep] = useState(1); // 1 = Mobile Input, 2 = 6-Digit Code Verification
  const [otp, setOtp] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [localError, setLocalError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const { requestAdminOtp, verifyAdminOtp, user } = useAuth();
  const navigate = useNavigate();
  const timerRef = useRef(null);

  // If already logged in as Admin, redirect to dashboard
  useEffect(() => {
    if (user && ['admin', 'ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
      navigate('/admin/dashboard', { replace: true });
    }
  }, [user, navigate]);

  // Manage cooldown timer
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

  // Step 1: Request Admin Mobile OTP
  const handleRequestOtp = async (e) => {
    if (e) e.preventDefault();
    setLocalError('');
    setSuccessMsg('');

    const cleanedPhone = phone.trim();
    if (!cleanedPhone || !INDIAN_PHONE_REGEX.test(cleanedPhone)) {
      setLocalError('Please enter a valid 10-digit authorized administrator mobile number.');
      return;
    }

    setIsLoading(true);
    try {
      const fullPhone = `+91${cleanedPhone}`;
      const res = await requestAdminOtp({ phone: fullPhone, channel: 'sms' });
      setStep(2);
      setCooldown(res.cooldownSeconds || 60);
      setSuccessMsg(`Admin security code sent via SMS to +91 ${cleanedPhone.slice(0, 5)} ${cleanedPhone.slice(5)}`);
    } catch (err) {
      setLocalError(err.message || 'Authorization failed. This mobile number is not authorized for administrator access.');
    } finally {
      setIsLoading(false);
    }
  };

  // Step 2: Verify Admin Mobile OTP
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
      await verifyAdminOtp({
        phone: fullPhone,
        otp: cleanOtp,
      });
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      setLocalError(err.message || 'Admin authentication failed. Invalid or expired code.');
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
    <div className="py-12 sm:py-16 px-4 bg-slate-950 flex items-center justify-center min-h-screen">
      <SEO title="Admin Console Login — Gaya Jii Mart" noindex={true} />

      <div className="max-w-md w-full">
        {/* Security Shield Card */}
        <div className="bg-slate-900 text-white p-6 sm:p-8 rounded-3xl border border-slate-800 shadow-2xl relative overflow-hidden">
          
          {/* Subtle Top Ambient Bar */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#FF5A0A] via-[#E7B0DE] to-[#400849]"></div>

          {/* Header */}
          <div className="text-center mb-6">
            <div className="flex justify-center mb-3">
              <Logo variant="dark" size="lg" />
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-800/80 border border-slate-700 text-[11px] font-bold text-amber-400 mb-2">
              <FiShield className="w-3.5 h-3.5" />
              <span>Restricted Store Admin Portal</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              {step === 1 ? 'Admin Two-Factor Auth' : 'Verify Admin Security Code'}
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              {step === 1
                ? 'Only the pre-configured store administrator mobile number may authenticate'
                : `Enter the 6-digit code sent to +91 ${phone.slice(0, 5)} ${phone.slice(5)}`}
            </p>
          </div>

          {/* Alerts */}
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

          {/* Step 1: Admin Mobile Input */}
          {step === 1 && (
            <form onSubmit={handleRequestOtp} className="space-y-4">
              {/* Demo Mode Testing Helper */}
              <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-2xl text-xs">
                <div className="flex items-center justify-between font-bold mb-1">
                  <span className="flex items-center gap-1.5 text-amber-400">
                    <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
                    Testing / Demo Mode
                  </span>
                  <span className="text-[10px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full font-mono font-bold">
                    OTP: 123456
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 leading-tight mb-2">
                  Configured Single Admin Mobile number click karke fill karein:
                </p>
                <button
                  type="button"
                  onClick={() => { setPhone('9999999999'); setLocalError(''); }}
                  className="px-2.5 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg text-[11px] transition-colors cursor-pointer"
                >
                  ⚡ Fill Admin (9999999999)
                </button>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  Authorized Admin Mobile Number
                </label>
                <div className="relative flex rounded-xl border border-slate-700 bg-slate-950 overflow-hidden focus-within:border-amber-500 focus-within:ring-2 focus-within:ring-amber-500/20 transition-all">
                  <div className="pl-3.5 pr-2.5 flex items-center gap-1.5 border-r border-slate-800 bg-slate-900/60 text-xs font-bold text-amber-400 select-none">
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
                <p className="text-[11px] text-slate-500 mt-1">
                  Enforces server-side ADMIN_PHONE authorization validation
                </p>
              </div>

              <button
                type="submit"
                disabled={isLoading || !isPhoneValid}
                className="w-full py-3 bg-[#FF5A0A] hover:bg-[#E04D05] disabled:opacity-50 text-white rounded-xl text-sm font-black transition-all flex items-center justify-center gap-2 shadow-lg shadow-[#FF5A0A]/20 cursor-pointer disabled:cursor-not-allowed mt-2"
              >
                {isLoading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <span>Request Admin Security Code</span>
                    <FiArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}

          {/* Step 2: 6-Digit Admin OTP */}
          {step === 2 && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-slate-950 border border-slate-800 rounded-xl text-xs">
                <div>
                  <span className="text-slate-400 block text-[10px]">Verifying Administrator</span>
                  <span className="font-extrabold text-amber-400 truncate max-w-[220px] block">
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
                  Enter 6-Digit Admin Security Code
                </label>
                <div className="text-center mb-2">
                  <button
                    type="button"
                    onClick={() => { setOtp('123456'); setLocalError(''); }}
                    className="inline-block px-3 py-1 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 rounded-xl text-xs font-bold cursor-pointer transition-colors"
                  >
                    💡 Demo Test Code: <strong className="text-amber-400">123456</strong> (Click to auto-fill)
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
                  className="w-full py-3 px-4 text-center tracking-[0.5em] text-2xl font-black text-amber-400 bg-slate-950 border border-slate-700 rounded-xl focus:outline-none focus:border-amber-500 focus:bg-slate-900 transition-all placeholder:tracking-normal placeholder:text-sm placeholder:font-normal placeholder:text-slate-700"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={isLoading || otp.length !== 6}
                className="w-full py-3 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 rounded-xl text-sm font-black transition-all flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 cursor-pointer disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <div className="w-5 h-5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <span>Verify &amp; Enter Console</span>
                    <FiArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              {/* Resend Cooldown */}
              <div className="pt-2 text-center text-xs">
                {cooldown > 0 ? (
                  <p className="text-slate-400 font-medium">
                    Resend code available in <span className="font-bold text-amber-400">{cooldown}s</span>
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleRequestOtp()}
                    disabled={isLoading}
                    className="inline-flex items-center gap-1.5 text-amber-400 font-bold hover:underline cursor-pointer disabled:opacity-50"
                  >
                    <FiRefreshCw className="w-3.5 h-3.5" />
                    <span>Resend Security Code via SMS</span>
                  </button>
                )}
              </div>
            </form>
          )}

          {/* Footer security note */}
          <div className="mt-6 pt-5 border-t border-slate-800 text-center">
            <p className="text-[11px] text-slate-500 flex items-center justify-center gap-1.5">
              <FiLock className="w-3.5 h-3.5 text-amber-400/80" />
              <span>TLS 1.3 End-to-End Encrypted Admin Session</span>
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

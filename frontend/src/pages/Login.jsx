import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import SEO from '../components/SEO';
import {
  FiPhone,
  FiArrowRight,
  FiAlertCircle,
  FiCheckCircle,
  FiRefreshCw,
  FiEdit2,
  FiUser,
  FiShield,
} from 'react-icons/fi';

const INDIAN_PHONE_REGEX = /^[6-9]\d{9}$/;

export default function Login() {
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [step, setStep] = useState(1); // 1 = Mobile Input, 2 = 6-Digit OTP Verification
  const [otp, setOtp] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [localError, setLocalError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const { requestOtp, verifyOtp } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const timerRef = useRef(null);

  const from = location.state?.from?.pathname || '/';

  // Manage 60-second resend cooldown timer
  useEffect(() => {
    if (cooldown > 0) {
      timerRef.current = setInterval(() => {
        setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
      }, 1000);
    }
    return () => clearInterval(timerRef.current);
  }, [cooldown]);

  const handlePhoneChange = (e) => {
    // Only allow numeric input up to 10 digits
    const cleaned = e.target.value.replace(/\D/g, '').slice(0, 10);
    setPhone(cleaned);
    setLocalError('');
  };

  // Step 1: Request Mobile OTP
  const handleRequestOtp = async (e) => {
    if (e) e.preventDefault();
    setLocalError('');
    setSuccessMsg('');

    const cleanedPhone = phone.trim();
    if (!cleanedPhone || !INDIAN_PHONE_REGEX.test(cleanedPhone)) {
      setLocalError('Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.');
      return;
    }

    setIsLoading(true);
    try {
      const fullPhone = `+91${cleanedPhone}`;
      const res = await requestOtp({ phone: fullPhone, channel: 'sms' });
      setStep(2);
      setCooldown(res.cooldownSeconds || 60);
      setSuccessMsg(`OTP sent successfully via SMS to +91 ${cleanedPhone.slice(0, 5)} ${cleanedPhone.slice(5)}`);
    } catch (err) {
      setLocalError(err.message || 'Failed to send OTP. Please check your number and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Step 2: Verify Mobile OTP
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
      await verifyOtp({
        phone: fullPhone,
        otp: cleanOtp,
        name: name.trim() || undefined,
      });
      navigate(from, { replace: true });
    } catch (err) {
      setLocalError(err.message || 'OTP verification failed. Please check your code.');
    } finally {
      setIsLoading(false);
    }
  };

  // Switch back to Step 1
  const handleChangePhone = () => {
    setStep(1);
    setOtp('');
    setLocalError('');
    setSuccessMsg('');
  };

  const isPhoneValid = INDIAN_PHONE_REGEX.test(phone.trim());

  return (
    <main className="py-12 sm:py-16 px-4 bg-[#F8EEF6] min-h-[85vh] flex items-center justify-center">
      <SEO
        title="Customer Login — Gaya Jii Mart"
        description="Sign in quickly and securely to your Gaya Jii Mart customer account using your mobile number and OTP."
      />

      <div className="max-w-md w-full">
        {/* Main Card */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-[#E7B0DE] shadow-xl">
          
          {/* Header */}
          <div className="text-center mb-6">
            <div className="flex justify-center mb-3">
              <Logo variant="light" size="lg" />
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-[#400849] tracking-tight">
              {step === 1 ? 'Customer Login' : 'Verify Mobile Number'}
            </h1>
            <p className="text-xs text-[#400849]/70 mt-1">
              {step === 1
                ? 'Sign in or register in seconds with Mobile OTP'
                : `Enter the 6-digit verification code sent to +91 ${phone.slice(0, 5)} ${phone.slice(5)}`}
            </p>
          </div>

          {/* Feedback Alerts */}
          {localError && (
            <div className="mb-5 p-3.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-2xl flex items-start gap-2.5">
              <FiAlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-500" />
              <span className="leading-snug">{localError}</span>
            </div>
          )}

          {successMsg && !localError && (
            <div className="mb-5 p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-2xl flex items-start gap-2.5">
              <FiCheckCircle className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
              <span className="leading-snug">{successMsg}</span>
            </div>
          )}

          {/* Step 1: Mobile Number Input Form */}
          {step === 1 && (
            <form onSubmit={handleRequestOtp} className="space-y-4">
              {/* Demo Mode Testing Helper */}
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-2xl text-xs">
                <div className="flex items-center justify-between font-bold mb-1">
                  <span className="flex items-center gap-1.5 text-amber-900">
                    <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
                    Testing / Demo Mode
                  </span>
                  <span className="text-[10px] bg-amber-200 text-amber-950 px-2 py-0.5 rounded-full font-mono font-bold">
                    OTP: 123456
                  </span>
                </div>
                <p className="text-[11px] text-amber-800 leading-tight mb-2">
                  Real SMS ki zaroorat nahi hai. Demo number use karein:
                </p>
                <button
                  type="button"
                  onClick={() => { setPhone('9876543210'); setLocalError(''); }}
                  className="px-2.5 py-1 bg-amber-200/80 hover:bg-amber-300/80 text-amber-950 font-bold rounded-lg text-[11px] transition-colors cursor-pointer"
                >
                  ⚡ Fill Demo Customer (9876543210)
                </button>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#400849] mb-1.5">
                  Mobile Number
                </label>
                <div className="relative flex rounded-xl border border-[#E7B0DE] bg-[#F8EEF6] overflow-hidden focus-within:border-[#400849] focus-within:ring-2 focus-within:ring-[#400849]/10 transition-all">
                  <div className="pl-3.5 pr-2.5 flex items-center gap-1.5 border-r border-[#E7B0DE] bg-white/50 text-xs font-bold text-[#400849] select-none">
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
                    className="w-full px-3.5 py-2.5 bg-transparent text-sm font-bold text-[#400849] focus:outline-none placeholder:text-[#400849]/35 tracking-wider"
                    required
                  />
                  <div className="pr-3.5 flex items-center pointer-events-none text-[#400849]/40">
                    <FiPhone className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-[11px] text-[#400849]/60 mt-1 flex items-center gap-1">
                  <FiShield className="w-3 h-3 text-[#FF5A0A]" />
                  <span>A 6-digit OTP will be sent to your number via SMS</span>
                </p>
              </div>

              {/* Optional Name for new customer registration */}
              <div>
                <label className="block text-xs font-bold text-[#400849] mb-1.5">
                  Full Name <span className="text-[10px] font-normal text-[#400849]/50">(Optional for new customers)</span>
                </label>
                <div className="relative">
                  <FiUser className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#400849]/40 w-4 h-4" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Rahul Kumar"
                    className="w-full pl-10 pr-3 py-2.5 bg-[#F8EEF6] border border-[#E7B0DE] rounded-xl text-xs font-medium text-[#400849] focus:outline-none focus:border-[#400849]"
                  />
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading || !isPhoneValid}
                className="w-full py-3 bg-[#FF5A0A] hover:bg-[#E04D05] disabled:opacity-50 text-white rounded-xl text-sm font-black transition-all flex items-center justify-center gap-2 shadow-lg shadow-[#FF5A0A]/20 cursor-pointer disabled:cursor-not-allowed mt-3"
              >
                {isLoading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <span>Send OTP</span>
                    <FiArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}

          {/* Step 2: 6-Digit OTP Verification Form */}
          {step === 2 && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-[#F8EEF6] border border-[#E7B0DE] rounded-xl text-xs">
                <div>
                  <span className="text-[#400849]/60 block text-[10px]">OTP sent to</span>
                  <span className="font-extrabold text-[#400849] block">
                    +91 {phone.slice(0, 5)} {phone.slice(5)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleChangePhone}
                  className="flex items-center gap-1 text-[#FF5A0A] font-bold hover:underline cursor-pointer shrink-0"
                >
                  <FiEdit2 className="w-3.5 h-3.5" />
                  <span>Change</span>
                </button>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#400849] mb-1.5 text-center">
                  Enter 6-Digit OTP
                </label>
                <div className="text-center mb-2">
                  <button
                    type="button"
                    onClick={() => { setOtp('123456'); setLocalError(''); }}
                    className="inline-block px-3 py-1 bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-950 rounded-xl text-xs font-bold cursor-pointer transition-colors"
                  >
                    💡 Demo Test OTP: <strong className="text-[#FF5A0A]">123456</strong> (Click to auto-fill)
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
                  className="w-full py-3 px-4 text-center tracking-[0.5em] text-2xl font-black text-[#400849] bg-[#F8EEF6] border border-[#E7B0DE] rounded-xl focus:outline-none focus:border-[#400849] focus:bg-white transition-all placeholder:tracking-normal placeholder:text-sm placeholder:font-normal placeholder:text-[#400849]/30"
                  required
                />
              </div>

              {/* Verify Button */}
              <button
                type="submit"
                disabled={isLoading || otp.length !== 6}
                className="w-full py-3 bg-[#FF5A0A] hover:bg-[#E04D05] disabled:opacity-50 text-white rounded-xl text-sm font-black transition-all flex items-center justify-center gap-2 shadow-lg shadow-[#FF5A0A]/20 cursor-pointer disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <span>Verify &amp; Login</span>
                    <FiArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              {/* Resend OTP Section */}
              <div className="pt-2 text-center text-xs">
                {cooldown > 0 ? (
                  <p className="text-[#400849]/60 font-medium">
                    Resend OTP available in <span className="font-bold text-[#FF5A0A]">{cooldown}s</span>
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleRequestOtp()}
                    disabled={isLoading}
                    className="inline-flex items-center gap-1.5 text-[#FF5A0A] font-bold hover:underline cursor-pointer disabled:opacity-50"
                  >
                    <FiRefreshCw className="w-3.5 h-3.5" />
                    <span>Resend OTP via SMS</span>
                  </button>
                )}
              </div>
            </form>
          )}

          {/* Footer note */}
          <div className="mt-6 pt-5 border-t border-[#E7B0DE]/40 text-center">
            <p className="text-[11px] text-[#400849]/60">
              By proceeding, you agree to Gaya Jii Mart's{' '}
              <Link to="/about" className="text-[#FF5A0A] font-bold hover:underline">
                Terms of Service
              </Link>{' '}
              &amp; Privacy Policy.
            </p>
          </div>
        </div>

        {/* Staff portal links */}
        <div className="mt-4 flex items-center justify-center gap-4 text-xs text-[#400849]/60 font-semibold">
          <Link to="/agent/login" className="hover:text-[#400849] hover:underline">
            Delivery Partner Login →
          </Link>
          <span>•</span>
          <Link to="/admin/login" className="hover:text-[#400849] hover:underline">
            Store Admin →
          </Link>
        </div>
      </div>
    </main>
  );
}

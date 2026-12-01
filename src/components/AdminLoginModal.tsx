import { Eye, EyeOff, Lock, Phone, ShieldCheck, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';

interface AdminLoginModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (token: string, maskedMobile: string) => void;
}

export function AdminLoginModal({ open, onClose, onAuthenticated }: AdminLoginModalProps) {
  const [maskedMobile, setMaskedMobile] = useState('92XXXXXX17');
  const [useRegisteredMasked, setUseRegisteredMasked] = useState(true);
  const [manualMobile, setManualMobile] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    setErrorMsg('');
    fetch('/api/admin/config')
      .then((res) => res.json())
      .then((data) => {
        if (data?.maskedMobile) {
          setMaskedMobile(data.maskedMobile);
        }
      })
      .catch(() => {
        // fallback remains masked
      });
  }, [open]);

  const formatMaskedInputPreview = (digits: string): string => {
    if (!digits) return '';
    if (digits.length <= 2) return digits;
    if (digits.length <= 8) return `${digits.slice(0, 2)}${'X'.repeat(digits.length - 2)}`;
    return `${digits.slice(0, 2)}${'X'.repeat(6)}${digits.slice(8, 10)}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!password) {
      setErrorMsg('Please enter the admin password.');
      return;
    }
    if (!useRegisteredMasked && manualMobile.replace(/\D/g, '').length < 10) {
      setErrorMsg('Please enter the 10-digit registered admin mobile number.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          useRegisteredMasked,
          mobile: useRegisteredMasked ? undefined : manualMobile,
          password,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setErrorMsg(data.error || 'Authentication failed.');
        return;
      }
      setPassword('');
      setManualMobile('');
      onAuthenticated(data.token, data.maskedMobile || maskedMobile);
    } catch {
      setErrorMsg('Unable to reach authentication server.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-login-title"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-md rounded-2xl bg-white shadow-2xl overflow-hidden border border-slate-200"
          >
            <div className="bg-[#0B1F3A] text-white px-6 py-5 flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-300">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Protected Reseller Portal</span>
                </div>
                <h2 id="admin-login-title" className="font-display text-xl font-bold">
                  Reseller Admin Login
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close admin login modal"
                className="w-9 h-9 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {errorMsg && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {errorMsg}
                </div>
              )}

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">
                    Admin Mobile Number
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setUseRegisteredMasked((v) => !v);
                      setErrorMsg('');
                    }}
                    className="text-xs font-medium text-orange-600 hover:underline"
                  >
                    {useRegisteredMasked ? 'Enter number manually' : `Use ${maskedMobile}`}
                  </button>
                </div>

                {useRegisteredMasked ? (
                  <div className="flex items-center justify-between min-h-[46px] px-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="flex items-center gap-2.5">
                      <Phone className="w-4 h-4 text-[#0B1F3A]" />
                      <span className="font-mono text-sm font-semibold text-slate-900 tracking-wider">
                        {maskedMobile}
                      </span>
                    </div>
                    <span className="text-[11px] font-medium text-emerald-700">
                      Registered Admin
                    </span>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={10}
                        value={manualMobile}
                        onChange={(e) =>
                          setManualMobile(e.target.value.replace(/\D/g, '').slice(0, 10))
                        }
                        placeholder="Enter 10-digit admin mobile"
                        className="w-full min-h-[46px] pl-10 pr-24 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500"
                      />
                      {manualMobile && (
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 font-mono text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                          {formatMaskedInputPreview(manualMobile)}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Digits remain masked on screen for privacy.
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Admin Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter admin password"
                    className="w-full min-h-[46px] pl-10 pr-12 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[48px] rounded-xl bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white font-semibold text-sm transition-colors"
              >
                {submitting ? 'Verifying Credentials...' : 'Unlock Reseller Admin Panel'}
              </button>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

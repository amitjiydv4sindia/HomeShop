import {
  Building2,
  Camera,
  CheckCircle2,
  MapPin,
  Plus,
  ShieldCheck,
  Smartphone,
  Trash2,
  User,
} from 'lucide-react';
import { useRef, useState } from 'react';
import type { SavedAddress, UserProfile } from '../types';

const POPULAR_BANKS = [
  'State Bank of India',
  'HDFC Bank',
  'ICICI Bank',
  'Axis Bank',
  'Kotak Mahindra Bank',
  'Punjab National Bank',
];

function maskUpiDisplay(upi: string): string {
  const trimmed = upi.trim();
  const idx = trimmed.indexOf('@');
  if (idx <= 0) return '****';
  const local = trimmed.slice(0, idx);
  const handle = trimmed.slice(idx);
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}${'*'.repeat(Math.max(4, local.length - visible.length))}${handle}`;
}

function maskAccountDisplay(acct: string): string {
  const clean = acct.replace(/\s+/g, '');
  if (clean.length <= 4) return 'XXXX';
  return `${'X'.repeat(clean.length - 4)}${clean.slice(-4)}`;
}

interface ProfileViewProps {
  profile: UserProfile;
  onUpdateProfile: (next: UserProfile) => void;
}

export function ProfileView({ profile, onUpdateProfile }: ProfileViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [fullName, setFullName] = useState(profile.fullName);
  const [mobile, setMobile] = useState(profile.mobile);
  const [email, setEmail] = useState(profile.email);
  const [personalSaved, setPersonalSaved] = useState(false);

  // New Address Form
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrLine1, setAddrLine1] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('');
  const [addrPincode, setAddrPincode] = useState('');

  // UPI Linking
  const [upiInput, setUpiInput] = useState('');
  const [upiError, setUpiError] = useState('');
  const [upiVerifying, setUpiVerifying] = useState(false);

  // Bank Linking
  const [bankHolder, setBankHolder] = useState(profile.bankAccount?.accountHolderName || '');
  const [bankName, setBankName] = useState(profile.bankAccount?.bankName || '');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState(profile.bankAccount?.ifscCode || '');
  const [bankError, setBankError] = useState('');
  const [bankSuccess, setBankSuccess] = useState(false);

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateProfile({ ...profile, avatarDataUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSavePersonal = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      ...profile,
      fullName: fullName.trim(),
      mobile: mobile.replace(/\D/g, '').slice(0, 10),
      email: email.trim(),
    });
    setPersonalSaved(true);
    window.setTimeout(() => setPersonalSaved(false), 2500);
  };

  const handleAddAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrLine1.trim() || !addrCity.trim() || !/^\d{6}$/.test(addrPincode)) return;
    const newAddr: SavedAddress = {
      id: `addr-${Date.now()}`,
      label: addrLabel.trim() || 'Home',
      fullName: fullName.trim() || 'HomeShop Customer',
      mobile: mobile.trim() || '9876543210',
      line1: addrLine1.trim(),
      city: addrCity.trim(),
      state: addrState.trim() || 'India',
      pincode: addrPincode,
      isDefault: profile.addresses.length === 0,
    };
    onUpdateProfile({
      ...profile,
      addresses: [...profile.addresses, newAddr],
    });
    setAddrLine1('');
    setAddrCity('');
    setAddrState('');
    setAddrPincode('');
    setShowAddrForm(false);
  };

  const handleDeleteAddress = (id: string) => {
    onUpdateProfile({
      ...profile,
      addresses: profile.addresses.filter((a) => a.id !== id),
    });
  };

  const handleSetDefaultAddress = (id: string) => {
    onUpdateProfile({
      ...profile,
      addresses: profile.addresses.map((a) => ({ ...a, isDefault: a.id === id })),
    });
  };

  const handleVerifyUpi = (e: React.FormEvent) => {
    e.preventDefault();
    setUpiError('');
    const clean = upiInput.trim();
    if (!/^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9]{2,}$/.test(clean)) {
      setUpiError('Enter a valid UPI ID such as username@okicici or mobile@ybl');
      return;
    }
    setUpiVerifying(true);
    window.setTimeout(() => {
      onUpdateProfile({
        ...profile,
        upiAccount: {
          maskedUpiId: maskUpiDisplay(clean),
          verifiedAt: new Date().toISOString(),
        },
      });
      setUpiInput('');
      setUpiVerifying(false);
    }, 350);
  };

  const handleLinkBank = (e: React.FormEvent) => {
    e.preventDefault();
    setBankError('');
    setBankSuccess(false);
    const digits = accountNumber.replace(/\D/g, '');
    const cleanIfsc = ifscCode.trim().toUpperCase();
    if (!bankHolder.trim() || !bankName.trim()) {
      setBankError('Account holder name and bank name are required.');
      return;
    }
    if (digits.length < 9 || digits.length > 18) {
      setBankError('Account number must be between 9 and 18 digits.');
      return;
    }
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(cleanIfsc)) {
      setBankError('Enter a valid 11-character IFSC code (e.g. HDFC0001204).');
      return;
    }

    onUpdateProfile({
      ...profile,
      bankAccount: {
        accountHolderName: bankHolder.trim(),
        bankName: bankName.trim(),
        maskedAccountNumber: maskAccountDisplay(digits),
        ifscCode: cleanIfsc,
        verifiedAt: new Date().toISOString(),
      },
    });
    setAccountNumber('');
    setBankSuccess(true);
    window.setTimeout(() => setBankSuccess(false), 3000);
  };

  return (
    <section className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#0B1F3A]">
          My Profile & Payout / Refund Account
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Manage your avatar, saved delivery addresses, and verified UPI/Bank account for instant
          refunds and cashback.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Avatar & Personal Details */}
        <div className="lg:col-span-1 space-y-6">
          <div className="rounded-2xl bg-white border border-slate-200/90 p-5 space-y-5">
            <div className="flex flex-col items-center text-center">
              <div className="relative">
                <div className="w-24 h-24 rounded-full bg-[#0B1F3A] text-white overflow-hidden flex items-center justify-center ring-4 ring-orange-100">
                  {profile.avatarDataUrl ? (
                    <img
                      src={profile.avatarDataUrl}
                      alt={profile.fullName || 'User Avatar'}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-10 h-10 text-orange-300" />
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Upload or capture profile photo"
                  className="absolute -bottom-1 -right-1 w-9 h-9 rounded-full bg-orange-500 hover:bg-orange-600 text-white flex items-center justify-center shadow-md transition-colors"
                >
                  <Camera className="w-4 h-4" />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="user"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </div>
              <h2 className="font-display text-base font-bold text-slate-900 mt-3">
                {profile.fullName || 'HomeShop Shopper'}
              </h2>
              <p className="text-xs text-slate-500">
                {profile.email || 'Add your email & delivery details'}
              </p>
              {profile.avatarDataUrl && (
                <button
                  type="button"
                  onClick={() => onUpdateProfile({ ...profile, avatarDataUrl: '' })}
                  className="mt-2 text-xs text-slate-500 hover:text-red-600 underline"
                >
                  Remove photo
                </button>
              )}
            </div>

            <form onSubmit={handleSavePersonal} className="space-y-3 pt-2 border-t border-slate-100">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  maxLength={10}
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                  placeholder="10-digit mobile"
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
              <button
                type="submit"
                className="w-full min-h-[44px] rounded-xl bg-[#0B1F3A] hover:bg-orange-500 text-white text-sm font-semibold transition-colors"
              >
                {personalSaved ? 'Profile Saved ✓' : 'Save Personal Details'}
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: Bank/UPI Linking & Saved Addresses */}
        <div className="lg:col-span-2 space-y-6">
          {/* UPI & Bank Linking */}
          <div className="rounded-2xl bg-white border border-slate-200/90 p-5 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
                  Refund & Cashback Account Linking
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Sensitive IDs and account numbers are automatically masked once linked.
                </p>
              </div>
              <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
            </div>

            {/* UPI ID Linking */}
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-orange-500" />
                  <h3 className="text-sm font-semibold text-slate-900">Instant UPI Linking</h3>
                </div>
                {profile.upiAccount && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Linked: <span className="font-mono">{profile.upiAccount.maskedUpiId}</span>
                  </span>
                )}
              </div>

              <form onSubmit={handleVerifyUpi} className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={upiInput}
                  onChange={(e) => setUpiInput(e.target.value)}
                  placeholder="username@upi (e.g. rahul@okicici)"
                  className="flex-1 min-h-[44px] px-3 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
                <button
                  type="submit"
                  disabled={upiVerifying}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold whitespace-nowrap transition-colors"
                >
                  {upiVerifying ? 'Verifying...' : 'Verify & Link UPI'}
                </button>
              </form>
              {upiError && <p className="text-xs text-red-600 font-medium">{upiError}</p>}
            </div>

            {/* Bank Account Linking */}
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#0B1F3A]" />
                  <h3 className="text-sm font-semibold text-slate-900">Bank Account Details</h3>
                </div>
                {profile.bankAccount && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {profile.bankAccount.bankName} ·{' '}
                    <span className="font-mono">{profile.bankAccount.maskedAccountNumber}</span>
                  </span>
                )}
              </div>

              <form onSubmit={handleLinkBank} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Account Holder Name
                  </label>
                  <input
                    type="text"
                    value={bankHolder}
                    onChange={(e) => setBankHolder(e.target.value)}
                    placeholder="Name as on bank passbook"
                    className="w-full min-h-[42px] px-3 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Bank Name</label>
                  <input
                    type="text"
                    list="popular-banks-list"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    placeholder="Select or type bank name"
                    className="w-full min-h-[42px] px-3 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                  <datalist id="popular-banks-list">
                    {POPULAR_BANKS.map((b) => (
                      <option key={b} value={b} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Account Number
                  </label>
                  <input
                    type="password"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, ''))}
                    placeholder={
                      profile.bankAccount
                        ? profile.bankAccount.maskedAccountNumber
                        : 'Enter 9–18 digit account number'
                    }
                    className="w-full min-h-[42px] px-3 rounded-xl bg-white border border-slate-200 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">IFSC Code</label>
                  <input
                    type="text"
                    maxLength={11}
                    value={ifscCode}
                    onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                    placeholder="e.g. HDFC0001204"
                    className="w-full min-h-[42px] px-3 rounded-xl bg-white border border-slate-200 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div className="sm:col-span-2 flex items-center justify-between gap-3 pt-1">
                  <div>
                    {bankError && <p className="text-xs text-red-600 font-medium">{bankError}</p>}
                    {bankSuccess && (
                      <p className="text-xs text-emerald-700 font-medium">
                        Bank account verified and masked safely!
                      </p>
                    )}
                  </div>
                  <button
                    type="submit"
                    className="min-h-[44px] px-5 py-2 rounded-xl bg-[#0B1F3A] hover:bg-orange-500 text-white text-sm font-semibold whitespace-nowrap transition-colors"
                  >
                    {profile.bankAccount ? 'Update Bank Account' : 'Link Bank Account'}
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Saved Delivery Addresses */}
          <div className="rounded-2xl bg-white border border-slate-200/90 p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
                Saved Delivery Addresses
              </h2>
              <button
                type="button"
                onClick={() => setShowAddrForm((v) => !v)}
                className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-orange-50 text-orange-700 hover:bg-orange-100 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Add Address</span>
              </button>
            </div>

            {showAddrForm && (
              <form
                onSubmit={handleAddAddress}
                className="rounded-xl bg-slate-50 border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3"
              >
                <input
                  type="text"
                  value={addrLabel}
                  onChange={(e) => setAddrLabel(e.target.value)}
                  placeholder="Label (Home, Office)"
                  className="min-h-[40px] px-3 rounded-lg bg-white border border-slate-200 text-sm"
                />
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={addrPincode}
                  onChange={(e) => setAddrPincode(e.target.value.replace(/\D/g, ''))}
                  placeholder="6-digit Pincode"
                  className="min-h-[40px] px-3 rounded-lg bg-white border border-slate-200 text-sm tabular-nums"
                />
                <input
                  type="text"
                  required
                  value={addrLine1}
                  onChange={(e) => setAddrLine1(e.target.value)}
                  placeholder="House / Street / Area"
                  className="sm:col-span-2 min-h-[40px] px-3 rounded-lg bg-white border border-slate-200 text-sm"
                />
                <input
                  type="text"
                  required
                  value={addrCity}
                  onChange={(e) => setAddrCity(e.target.value)}
                  placeholder="City"
                  className="min-h-[40px] px-3 rounded-lg bg-white border border-slate-200 text-sm"
                />
                <input
                  type="text"
                  required
                  value={addrState}
                  onChange={(e) => setAddrState(e.target.value)}
                  placeholder="State"
                  className="min-h-[40px] px-3 rounded-lg bg-white border border-slate-200 text-sm"
                />
                <div className="sm:col-span-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddrForm(false)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-orange-500 text-white text-xs font-semibold"
                  >
                    Save Address
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-2.5">
              {profile.addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 p-3.5"
                >
                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-orange-500 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {addr.label}{' '}
                        {addr.isDefault && (
                          <span className="text-xs font-medium text-emerald-700">· Default</span>
                        )}
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {addr.line1}, {addr.city}, {addr.state} — {addr.pincode}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {!addr.isDefault && (
                      <button
                        type="button"
                        onClick={() => handleSetDefaultAddress(addr.id)}
                        className="text-xs font-medium text-navy-800 hover:underline"
                      >
                        Set Default
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(addr.id)}
                      aria-label={`Delete ${addr.label} address`}
                      className="p-1.5 text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

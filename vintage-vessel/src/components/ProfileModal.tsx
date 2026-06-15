import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Phone, User as UserIcon, Save, Heart, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { db, UserProfile, getUser, deleteUser } from '../lib/firebase';
import { doc, setDoc } from 'firebase/firestore';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ProfileModal({ isOpen, onClose }: ProfileModalProps) {
  const { user, setUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState<'male' | 'female' | 'others'>('male');

  useEffect(() => {
    if (user) {
      setName(user.name);
      setPhone(user.phone);
      setGender(user.gender);
    }
  }, [user, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setError(null);
    setSuccess(null);
    setLoading(true);

    if (phone.length < 10) {
      setError("Please enter a valid phone number.");
      setLoading(false);
      return;
    }

    if (!name.trim()) {
      setError("Please enter your name.");
      setLoading(false);
      return;
    }

    try {
      const isPhoneChanged = phone !== user.phone;
      const now = new Date().toISOString();

      if (isPhoneChanged) {
        // 1. Check if the new phone number is already taken
        const existing = await getUser(phone);
        if (existing) {
          setError("This phone number is already registered by another user.");
          setLoading(false);
          return;
        }

        // 2. Create the new document with copied data
        const updatedProfile: UserProfile = {
          name,
          phone,
          gender,
          favorites: user.favorites || [],
          createdAt: user.createdAt || now,
          updatedAt: now
        };

        await setDoc(doc(db, "users", phone), updatedProfile);
        
        // 3. Delete the old document
        await deleteUser(user.phone);

        // 4. Update local state & storage
        localStorage.setItem('userPhone', phone);
        setUser(updatedProfile);
      } else {
        // Phone hasn't changed, just update existing details
        const updatedProfile: UserProfile = {
          ...user,
          name,
          gender,
          updatedAt: now
        };

        await setDoc(doc(db, "users", user.phone), updatedProfile);
        setUser(updatedProfile);
      }

      setSuccess("Profile updated successfully!");
      setTimeout(() => {
        onClose();
        setSuccess(null);
      }, 1500);

    } catch (err: any) {
      console.error(err);
      setError("Failed to update profile. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && user && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-stone-900/60 backdrop-blur-md"
          />
          
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative w-full max-w-md bg-white rounded-[32px] overflow-hidden shadow-2xl border border-stone-200"
          >
            {/* Header */}
            <div className="p-8 pb-6 bg-[#FDF9F3] border-b border-stone-100">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-2xl bg-[#D44D27] flex items-center justify-center text-white shadow-lg shadow-orange-200/50">
                  <UserIcon className="w-6 h-6" />
                </div>
                <button 
                  onClick={onClose}
                  className="p-2 rounded-full hover:bg-stone-200/50 transition-colors"
                >
                  <X className="w-5 h-5 text-stone-400" />
                </button>
              </div>
              
              <h2 className="text-2xl font-serif font-black text-stone-900">
                Your Registry Profile
              </h2>
              <p className="text-sm text-stone-500 mt-1">
                Modify your identity, gender details, or registry phone credentials on the system.
              </p>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-8 space-y-5">
              {error && (
                <motion.div 
                  initial={{ opacity: 0, x: -10 }} 
                  animate={{ opacity: 1, x: 0 }}
                  className="p-3 bg-red-50 border border-red-100 rounded-xl flex items-center gap-3 text-red-600 text-sm"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {error}
                </motion.div>
              )}

              {success && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }} 
                  animate={{ opacity: 1, scale: 1 }}
                  className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl flex items-center gap-3 text-emerald-600 text-sm"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  {success}
                </motion.div>
              )}

              {/* Full Name */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-black uppercase tracking-widest text-stone-400 ml-1">Full Name</label>
                <div className="relative">
                  <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                  <input
                    required
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Shravan Gowda"
                    className="w-full bg-stone-50 border border-stone-200 rounded-2xl py-3.5 pl-11 pr-4 focus:ring-2 focus:ring-[#D44D27]/20 focus:border-[#D44D27] outline-none transition-all text-sm"
                  />
                </div>
              </div>

              {/* Phone Number */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-black uppercase tracking-widest text-stone-400 ml-1">Phone Number</label>
                <div className="relative">
                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                  <input
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                    placeholder="10-digit phone number"
                    className="w-full bg-stone-50 border border-stone-200 rounded-2xl py-3.5 pl-11 pr-4 focus:ring-2 focus:ring-[#D44D27]/20 focus:border-[#D44D27] outline-none transition-all text-sm"
                  />
                </div>
                <p className="text-[9px] text-stone-400 italic ml-1">
                  Changing your phone number migrates your favorites and registry data automatically.
                </p>
              </div>

              {/* Gender Preference */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-black uppercase tracking-widest text-stone-400 ml-1">Gender</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setGender('male')}
                    className={`py-3 rounded-2xl border transition-all text-[11px] font-bold uppercase tracking-tight ${
                      gender === 'male' 
                        ? "bg-[#D44D27] border-[#D44D27] text-white shadow-md shadow-orange-100" 
                        : "bg-white border-stone-200 text-stone-600 hover:border-stone-300"
                    }`}
                  >
                    Male
                  </button>
                  <button
                    type="button"
                    onClick={() => setGender('female')}
                    className={`py-3 rounded-2xl border transition-all text-[11px] font-bold uppercase tracking-tight ${
                      gender === 'female' 
                        ? "bg-[#D44D27] border-[#D44D27] text-white shadow-md shadow-orange-100" 
                        : "bg-white border-stone-200 text-stone-600 hover:border-stone-300"
                    }`}
                  >
                    Female
                  </button>
                  <button
                    type="button"
                    onClick={() => setGender('others')}
                    className={`py-3 rounded-2xl border transition-all text-[11px] font-bold uppercase tracking-tight ${
                      gender === 'others' 
                        ? "bg-[#D44D27] border-[#D44D27] text-white shadow-md shadow-orange-100" 
                        : "bg-white border-stone-200 text-stone-600 hover:border-stone-300"
                    }`}
                  >
                    Others
                  </button>
                </div>
              </div>

              {/* Action Button */}
              <button
                disabled={loading}
                className="w-full bg-stone-900 text-white rounded-2xl py-4 font-black uppercase tracking-widest text-xs shadow-xl shadow-stone-200 hover:bg-stone-800 transition-all flex items-center justify-center gap-2 group disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    Save Profile Details
                  </>
                )}
              </button>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

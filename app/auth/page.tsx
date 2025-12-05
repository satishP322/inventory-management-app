'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Warehouse } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/authContext';

type AuthMode = 'signin' | 'signup';

export default function Auth() {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    shopName: '',
  });

  const [formError, setFormError] = useState<string>(''); 

  const { signIn, signUp, isLoading } = useAuth();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(''); 

    if (mode === 'signin') {
      const result = await signIn({ email: formData.email, password: formData.password });

      if (result.success) {
        toast({ title: 'Welcome back!', description: 'Signed in successfully' });
        router.replace('/dashboard');
      } else {
        setFormError(result.error || 'Invalid email or password'); 
      }
    } else {
      const result = await signUp({
        email: formData.email,
        password: formData.password,
        firstName: formData.firstName,
        lastName: formData.lastName,
        shopName: formData.shopName,
      });

      if (result.success) {
        if (formData.shopName) {
          localStorage.setItem('shopName', formData.shopName);
        }
        toast({ title: 'Account created!', description: result.message });
        setMode('signin');
        setFormData({ ...formData, password: '' });
      } else {
        setFormError(result.error || 'Failed to create account'); 
      }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 via-white to-purple-100 p-4">
      <div className="w-full max-w-md bg-white/90 backdrop-blur-xl border border-purple-100 rounded-3xl shadow-xl p-8 sm:p-10">

        {/* Logo + Title */}
        <div className="text-center mb-10">
          <div className="mx-auto w-14 h-14 bg-purple-600 rounded-xl flex items-center justify-center shadow-lg">
            <Warehouse className="w-5 h-5 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-800 mt-4 tracking-tight">StockFlow</h1>
          <p className="text-sm text-gray-500">Track better. Sell smarter</p>
        </div>

        {/* Toggle */}
        <div className="flex mb-8 bg-gray-100 rounded-full p-1">
          <button
            type="button"
            onClick={() => { setMode('signin'); setFormError(''); }}
            className={`flex-1 py-2 text-sm font-medium rounded-full transition-all ${mode === 'signin' ? 'bg-white shadow text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
          >Sign In</button>

          <button
            type="button"
            onClick={() => { setMode('signup'); setFormError(''); }}
            className={`flex-1 py-2 text-sm font-medium rounded-full transition-all ${mode === 'signup' ? 'bg-white shadow text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
          >Sign Up</button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">

          {/* SIGN UP EXTRA FIELDS */}
          {mode === 'signup' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>First Name</Label>
                <Input value={formData.firstName} onChange={e => setFormData({ ...formData, firstName: e.target.value })} placeholder="John" />
              </div>
              <div>
                <Label>Last Name</Label>
                <Input value={formData.lastName} onChange={e => setFormData({ ...formData, lastName: e.target.value })} placeholder="Doe" />
              </div>
              <div className="sm:col-span-2">
                <Label>Shop Name</Label>
                <Input value={formData.shopName} onChange={e => setFormData({ ...formData, shopName: e.target.value })} placeholder="My Retail Store" />
              </div>
            </div>
          )}

          {/* EMAIL */}
          <div>
            <Label>Email</Label>
            <Input
              type="email"
              value={formData.email}
              onChange={e => setFormData({ ...formData, email: e.target.value })}
              required
            />
          </div>

          {/* PASSWORD */}
          <div>
            <Label>Password</Label>
            <Input
              type="password"
              value={formData.password}
              onChange={e => setFormData({ ...formData, password: e.target.value })}
              minLength={mode === 'signup' ? 8 : 6}
              required
            />
            {mode === 'signup' && (
              <p className="text-xs text-gray-400 mt-1">Minimum 8 characters</p>
            )}
          </div>

          {/* ❌ Inline Error Display */}
          {formError && (
            <p className="text-sm text-red-500 font-medium bg-red-50 border border-red-200 px-3 py-2 rounded-lg">
              {formError}
            </p>
          )}

          {/* SUBMIT BUTTON */}
          <Button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 bg-purple-600 hover:bg-purple-700 text-white font-semibold rounded-xl shadow-md transition-all"
          >
            {isLoading
              ? (mode === 'signin' ? 'Signing in...' : 'Creating account...')
              : (mode === 'signin' ? 'Sign In' : 'Create Account')}
          </Button>
        </form>

      </div>
    </div>
  );
}

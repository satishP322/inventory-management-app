'use client';

import { useState } from 'react';
import { Bell, Mail, User, TestTube } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/contexts/authContext';
import { toast } from '@/hooks/use-toast';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL;

interface NotificationPreferences {
  emailEnabled: boolean;
  email: string;
  lowStockThresholdPercent: number;
}

export default function Settings() {
  const { user } = useAuth();

  // Use default state directly; removed API fetch
  const [preferences, setPreferences] = useState<NotificationPreferences>({
    emailEnabled: true,
    email: user?.email || '',
    lowStockThresholdPercent: 100,
  });
  const [isTesting, setIsTesting] = useState(false);

  const handleTestAlert = async () => {
    if (!preferences.email) {
      toast({ title: "Please enter an email", variant: "destructive" });
      return;
    }

    setIsTesting(true);

    try {
      const payload = {
        email: preferences.email,
        message: "This is a test low stock alert",
      };

      const url = `${API_BASE}/sendTestAlert?data=${encodeURIComponent(JSON.stringify(payload))}`;

      const res = await fetch(url, { method: "POST" });

      if (!res.ok) throw new Error("Failed to send test alert");

      const json = await res.json();

      if (json.success) {
        toast({ title: "Test alert sent", description: `Alert sent to ${preferences.email}` });
      } else {
        toast({ title: "Error sending test alert", description: json.message, variant: "destructive" });
      }
    } catch (error) {
      console.error("Test Alert Error:", error);
      toast({ title: "Error sending test alert", variant: "destructive" });
    } finally {
      setIsTesting(false);
    }
  };

  const inputClasses =
    'w-full border-2 rounded-lg px-3 py-2 text-lg focus:outline-none focus:ring-4 focus:ring-primary';
  const readOnlyClasses =
    'w-full border border-gray-400 rounded-lg px-3 py-2 text-black-800 bg-gray-200 cursor-not-allowed';
  const cardClasses = 'bg-white shadow-lg border border-gray-300 rounded-xl p-6 space-y-4';

  return (
    <div className="max-w-3xl mx-0 space-y-8">
      <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
      <p className="text-gray-600">Manage your account and notification preferences</p>

      {/* Account Info */}
      <div className={cardClasses}>
        <div className="flex items-center gap-3 mb-3">
          <User className="w-7 h-7 text-green-600" />
          <h2 className="text-xl font-semibold">Account</h2>
        </div>
        <div className="space-y-4">
          <div>
            <Label>Name</Label>
            <Input
              value={`${user?.given_name || ''} ${user?.lastName || ''}`}
              disabled
              className={readOnlyClasses}
            />
          </div>
          <div>
            <Label>Email</Label>
            <Input value={user?.email || ''} disabled className={readOnlyClasses} />
          </div>
        </div>
      </div>

      {/* Notification Settings */}
      <div className={cardClasses}>
        <div className="flex items-center gap-3 mb-3">
          <Bell className="w-7 h-7 text-amber-600" />
          <h2 className="text-xl font-semibold">Low Stock Alerts</h2>
        </div>

        <Separator />

        {/* Email Notifications */}
        <div className="flex flex-col gap-2 mt-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Mail className="w-6 h-6 text-gray-700" />
              <div>
                <Label>Email Notifications</Label>
                <p className="text-gray-500 text-sm">Receive alerts via email</p>
              </div>
            </div>
            <Switch
              checked={preferences.emailEnabled}
              onCheckedChange={(checked: boolean) =>
                setPreferences({ ...preferences, emailEnabled: checked })
              }
            />
          </div>

          {preferences.emailEnabled && (
            <Input
              type="email"
              value={preferences.email || ''}
              onChange={(e) => setPreferences({ ...preferences, email: e.target.value })}
              placeholder="alerts@yourshop.com"
              className={inputClasses}
            />
          )}
        </div>

        <Separator className="my-4" />

        {/* Test Alert Button */}
       <div className="mt-6 flex justify-end">
          <Button
            onClick={handleTestAlert}
            disabled={isTesting}
            className="
              text-lg font-semibold
              shadow-lg hover:shadow-xl
              active:scale-[0.98]
              transition-all duration-300
              py-3 px-6
              bg-primary text-black
              flex items-center
            "
          >
            {!isTesting && <TestTube className="w-5 h-5 mr-2" />}
            {isTesting ? "Sending..." : "Send Test Alert"}
          </Button>
        </div>

      </div>
    </div>
  );
}

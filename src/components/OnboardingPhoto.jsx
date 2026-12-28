import { useState } from 'react';
import toast from 'react-hot-toast';
import { Upload } from 'lucide-react';
import api, { toastError } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Avatar, Button, Card } from './ui';

const photoOf = (user) => ({ ...user, avatar: user.onboardingPhoto });

// The official staff photo. It is added once; the display picture on the profile stays changeable.
export default function OnboardingPhoto() {
  const { user, setUser } = useAuth();
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);

  const choose = (e) => {
    const picked = e.target.files?.[0];
    if (preview) URL.revokeObjectURL(preview);
    setFile(picked || null);
    setPreview(picked ? URL.createObjectURL(picked) : '');
  };

  const upload = async () => {
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('onboardingPhoto', file);
      const { data } = await api.post('/users/me/onboarding-photo', fd);
      setUser(data);
      toast.success('Staff photo saved');
    } catch (err) { toastError(err); } finally { setBusy(false); }
  };

  return (
    <Card title="Staff photo">
      {user.onboardingPhoto ? (
        <div className="flex flex-wrap items-center gap-4">
          <Avatar user={photoOf(user)} size="xl" />
          <p className="min-w-0 flex-1 text-sm text-slate-600">This is your official staff photo and stays on your record. You can still change your display picture from your profile. If this photo is wrong, ask HR to reset it.</p>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-slate-600">Upload a clear, front-facing photo of yourself. <b>You can only do this once</b>, so check it before you save.</p>
          <div className="flex flex-wrap items-center gap-4">
            {preview && <img src={preview} alt="Photo to be saved" className="h-24 w-24 rounded-full object-cover" />}
            <input type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" aria-label="Choose a staff photo" onChange={choose} className="min-w-0 text-sm" />
          </div>
          <Button onClick={upload} loading={busy} disabled={!file}><Upload className="h-4 w-4" /> Save staff photo</Button>
        </div>
      )}
    </Card>
  );
}

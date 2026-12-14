import { Smartphone, Download } from 'lucide-react';
import useFetch from '../lib/useFetch';

// Shown on the staff portal when an admin has published the mobile app. Tapping downloads the APK.
export default function GetTheApp() {
  const { data } = useFetch('/app-releases/latest', { initial: null });
  if (!data || !data.downloadUrl) return null;
  return (
    <a
      href={data.downloadUrl}
      className="mb-6 flex animate-slide-down items-center gap-4 rounded-3xl border border-brand-200 bg-gradient-to-br from-brand-50 to-white p-4 transition hover:border-brand-300 hover:shadow-sm"
    >
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-600 text-white">
        <Smartphone className="h-6 w-6" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-slate-900">Get the {data.name} app</p>
        <p className="text-sm text-slate-500">Check in and out from your phone{data.version ? ` · v${data.version}` : ''}. Tap to download.</p>
      </div>
      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white">
        <Download className="h-4 w-4" /> Download
      </span>
    </a>
  );
}

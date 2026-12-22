import { navigate } from '../lib/router.js';
import { CopyButton, Icon } from '../ui.jsx';
import AuthLayout from './AuthLayout.jsx';

// Right after sign up. The one thing to take away from this screen is the shop ID.
export default function Welcome({ account }) {
  const { storeId, link } = account;
  const shareText = `My shop website\nShop ID: ${storeId}\nLink: ${link}`;
  const linkText = link.replace(/^https?:\/\//, '');

  return (
    <AuthLayout
      step={{ label: 'Step 2 of 3 · Shop details', progress: 66 }}
      title="Your shop is ready"
      sub="Write down your shop ID. You need it with your password to log in."
    >
      <div className="flex flex-col gap-lg">
        <div className="rounded-xl bg-tint/50 border border-tint p-md flex flex-col items-center gap-sm text-center">
          <p className="text-label-sm text-on-tint">Your shop ID</p>
          <p className="font-mono text-[1.75rem] leading-9 sm:text-[2rem] sm:leading-10 tracking-tight tabular-nums break-all text-primary">{storeId}</p>
          <div className="flex flex-wrap justify-center gap-sm pt-xs">
            <CopyButton text={storeId} label="Copy ID" />
            <a href={`https://wa.me/?text=${encodeURIComponent(shareText)}`} target="_blank" rel="noopener noreferrer" className="btn-quiet pill">
              <Icon name="chat" className="text-title-md" />
              Send to my WhatsApp
            </a>
          </div>
        </div>

        <div className="flex items-start gap-sm">
          <span className="w-10 h-10 rounded-lg bg-inset text-primary flex items-center justify-center shrink-0"><Icon name="storefront" className="text-headline-md" /></span>
          <div className="min-w-0">
            <p className="text-label-sm text-muted">Your website address</p>
            <p className="font-mono text-mono-md break-all">{linkText}</p>
            <p className="text-label-sm text-muted mt-xs">It goes live when you submit your shop details.</p>
          </div>
        </div>

        <div className="flex flex-col gap-sm">
          <button type="button" onClick={() => navigate('/admin#details')} className="btn-primary pill-lg w-full">
            Fill shop details
            <Icon name="arrow_forward" className="text-headline-md" />
          </button>
          <button type="button" onClick={() => navigate('/admin#medicines')} className="btn-ghost pill w-full">
            Add medicines first
          </button>
        </div>
      </div>
    </AuthLayout>
  );
}

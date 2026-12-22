import { Brand } from '../ui.jsx';

// Shared frame for sign up and login: brand on top, one card, nothing else to distract
export default function AuthLayout({ step, title, sub, children, footer }) {
  return (
    <div className="min-h-dvh flex flex-col">
      <header className="max-w-5xl w-full mx-auto px-md md:px-lg h-16 flex items-center">
        <Brand />
      </header>
      <main className="flex-1 flex items-start sm:items-center justify-center px-md pb-xl">
        <div className="w-full max-w-md flex flex-col gap-md pt-md sm:pt-0">
          {step && (
            <div className="flex flex-col gap-xs">
              <p className="text-label-sm text-muted">{step.label}</p>
              {/* one thin bar instead of a multi-step tracker */}
              <div className="h-1 rounded-full bg-track overflow-hidden">
                <div className="h-full bg-primary rounded-full transition-[width] duration-300" style={{ width: `${step.progress}%` }} />
              </div>
            </div>
          )}
          <div>
            <h1 className="font-headline text-display-sm">{title}</h1>
            {sub && <p className="text-body-md text-muted mt-xs">{sub}</p>}
          </div>
          <div className="card p-md sm:p-lg">{children}</div>
          {footer && <p className="text-body-md text-center text-muted">{footer}</p>}
        </div>
      </main>
    </div>
  );
}

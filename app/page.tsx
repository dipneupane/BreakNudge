import { site, features } from "@/lib/site";

function AddToChrome({ className = "" }: { className?: string }) {
  return (
    <a
      className={`btn btn-primary ${className}`.trim()}
      href={site.chromeStoreUrl}
      target="_blank"
      rel="noopener noreferrer"
    >
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path
          fill="currentColor"
          d="M12 3v11.17l3.59-3.58L17 12l-5 5-5-5 1.41-1.41L11 14.17V3h1zm-7 16h14v2H5v-2z"
        />
      </svg>
      Add to Chrome — it&apos;s free
    </a>
  );
}

export default function HomePage() {
  return (
    <>
      {/* Hero */}
      <section className="hero">
        <div className="container hero-inner">
          <span className="pill">🌿 Healthy work habits, on autopilot</span>
          <h1>
            Gentle nudges for a <span className="grad">healthier workday</span>.
          </h1>
          <p className="lead">
            {site.extensionName} reminds you to rest your eyes, stretch, drink
            water, and stay focused with a built-in Pomodoro timer — all from a lightweight Chrome extension that respects your
            privacy.
          </p>
          <div className="hero-actions">
            <AddToChrome />
            <a className="btn btn-ghost" href="#features">
              See what it does
            </a>
          </div>
          <p className="hero-note">
            Free on the Chrome Web Store · No account needed · No tracking
          </p>
        </div>
      </section>

      {/* Features */}
      <section className="section" id="features">
        <div className="container">
          <div className="section-head center">
            <span className="eyebrow">Features</span>
            <h2>Everything you need to work well</h2>
            <p>
              Turn on the reminders you care about and set your own intervals.{" "}
              {site.extensionName} does the rest — quietly.
            </p>
          </div>
          <div className="grid">
            {features.map((f) => (
              <div className="card" key={f.title}>
                <div className="icon" aria-hidden>
                  {f.icon}
                </div>
                <h3>{f.title}</h3>
                <p>{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="section section-soft" id="how">
        <div className="container">
          <div className="section-head center">
            <span className="eyebrow">How it works</span>
            <h2>Set it once, feel better all day</h2>
          </div>
          <div className="steps">
            <div className="step">
              <div className="num">1</div>
              <h3>Install the extension</h3>
              <p>
                <a href={site.chromeStoreUrl} target="_blank" rel="noopener noreferrer">
                  Add {site.extensionName} to Chrome
                </a>
                . No sign-up, no account — just install and go.
              </p>
            </div>
            <div className="step">
              <div className="num">2</div>
              <h3>Choose your reminders</h3>
              <p>
                Turn on eye-rest and stretch, water, or Pomodoro reminders and
                pick the intervals and working hours that fit your day.
              </p>
            </div>
            <div className="step">
              <div className="num">3</div>
              <h3>Get gentle nudges</h3>
              <p>
                Receive quiet notifications at the right moments. Reminders even
                pause when you step away from your computer.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Final call to action */}
      <section className="section" id="get">
        <div className="container">
          <div className="privacy-band">
            <div>
              <h2>Ready for better breaks?</h2>
              <p>
                Install {site.extensionName} in seconds. It&apos;s free, needs no
                account, and keeps your settings in your browser.
              </p>
            </div>
            <AddToChrome />
          </div>
        </div>
      </section>
    </>
  );
}

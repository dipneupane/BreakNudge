import Link from "next/link";
import { site, features } from "@/lib/site";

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
            {site.extensionName} reminds you to drink water, fix your posture,
            move, rest your eyes, and stay focused with a built-in Pomodoro
            timer — all from a lightweight Chrome extension that respects your
            privacy.
          </p>
          <div className="hero-actions">
            {site.chromeStoreUrl ? (
              <a
                className="btn btn-primary"
                href={site.chromeStoreUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Add to Chrome
              </a>
            ) : (
              <a className="btn btn-primary" href="#features">
                See what it does
              </a>
            )}
            <Link className="btn btn-ghost" href="/privacy">
              Read our privacy policy
            </Link>
          </div>
          <p className="hero-note">
            🔒 No account needed · No tracking · Settings stay on your device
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
              Turn on the reminders you care about and set your own intervals.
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
                Add {site.extensionName} to Chrome. No sign-up, no account —
                just install and go.
              </p>
            </div>
            <div className="step">
              <div className="num">2</div>
              <h3>Choose your reminders</h3>
              <p>
                Enable water, posture, movement, eye-rest, or Pomodoro
                reminders and pick the intervals that fit your day.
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

      {/* Privacy band */}
      <section className="section">
        <div className="container">
          <div className="privacy-band">
            <div>
              <h2>Your data stays yours</h2>
              <p>
                {site.extensionName} stores your preferences locally in your
                browser. We don&apos;t collect personal information, track your
                browsing, or use your data for advertising.
              </p>
            </div>
            <Link className="btn" href="/privacy">
              Read the full policy →
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

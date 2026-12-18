import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: `Privacy Policy — ${site.extensionName}`,
  description: `How ${site.extensionName} handles your information.`,
};

export default function PrivacyPage() {
  return (
    <section className="legal">
      <div className="container legal-wrap">
        <Link href="/" className="back-link">
          ← Back to home
        </Link>

        <h1>Privacy Policy</h1>
        <p className="updated">Last updated: {site.privacyLastUpdated}</p>

        <p className="intro">
          This Privacy Policy explains how {site.extensionName} (&ldquo;the
          Extension&rdquo;) handles information when you use our Chrome
          extension. The Extension is designed to provide simple health and
          wellness reminders, such as posture checks, water breaks, movement
          breaks, eye-rest reminders, and other healthy-work-habit
          notifications.
        </p>

        <h2 id="collect">1. Information We Collect</h2>
        <p>
          We do not sell, rent, or share your personal information with
          advertisers or other third parties. The Extension is designed to
          operate with minimal data collection.
        </p>
        <p>
          Depending on the features you use, the Extension may store the
          following information locally in your browser:
        </p>
        <ul>
          <li>Reminder preferences and schedules</li>
          <li>Enabled/disabled reminder types</li>
          <li>Reminder intervals</li>
          <li>Extension settings and preferences</li>
          <li>Basic usage settings required for the Extension to function</li>
        </ul>
        <p>The Extension does not require you to create an account.</p>
        <p>We do not intentionally collect:</p>
        <ul>
          <li>Your name</li>
          <li>Email address</li>
          <li>Phone number</li>
          <li>Precise location</li>
          <li>Browsing history</li>
          <li>Website content</li>
          <li>Passwords</li>
          <li>Financial information</li>
          <li>Health records</li>
          <li>Medical information</li>
          <li>Personally identifiable health information</li>
        </ul>

        <h2 id="health">2. Health-Related Information</h2>
        <p>
          The Extension provides general wellness reminders and is not a medical
          device or medical service. For example, the Extension may remind you
          to:
        </p>
        <ul>
          <li>Check your posture</li>
          <li>Drink water</li>
          <li>Stand or move</li>
          <li>Take a short break</li>
          <li>Rest your eyes</li>
          <li>Stretch</li>
        </ul>
        <p>
          The Extension does not diagnose, treat, or monitor medical conditions.
          Any health-related preferences you configure are used only to provide
          the corresponding reminder functionality.
        </p>

        <h2 id="use">3. How We Use Information</h2>
        <p>
          Information stored by the Extension is used solely to operate and
          personalize the Extension. For example, your settings may be used to:
        </p>
        <ul>
          <li>Schedule reminders</li>
          <li>Determine which notifications to display</li>
          <li>Remember your preferred reminder intervals</li>
          <li>Maintain your Extension preferences</li>
          <li>Provide the Extension&apos;s core functionality</li>
        </ul>
        <p>
          We do not use your information for advertising or behavioral
          profiling.
        </p>

        <h2 id="storage">4. Data Storage</h2>
        <p>
          The Extension may use Chrome&apos;s <code>storage</code> functionality
          to save your preferences. Where applicable, this information is stored
          using Chrome&apos;s extension storage mechanisms. The Extension does
          not transmit your stored preferences to our servers unless a feature
          explicitly requires such transmission and this Privacy Policy is
          updated accordingly.
        </p>

        <h2 id="notifications">5. Notifications</h2>
        <p>
          The Extension may use Chrome notifications to display reminders such
          as:
        </p>
        <ul>
          <li>Water-break reminders</li>
          <li>Posture reminders</li>
          <li>Movement reminders</li>
          <li>Eye-rest reminders</li>
          <li>Other wellness reminders configured by you</li>
        </ul>
        <p>
          Notifications are generated to provide the Extension&apos;s core
          functionality.
        </p>

        <h2 id="alarms">6. Alarms and Scheduled Reminders</h2>
        <p>
          The Extension may use Chrome&apos;s alarms functionality to schedule
          reminders. Alarms are used solely to determine when a configured
          reminder should be triggered. The Extension does not use alarms to
          track your browsing activity.
        </p>

        <h2 id="idle">7. Idle State</h2>
        <p>
          The Extension may use Chrome&apos;s idle functionality to determine
          whether your computer has been inactive. This may be used to avoid
          displaying unnecessary reminders while you are away from your computer
          or to adjust reminder behavior based on activity. The Extension does
          not use idle information to identify you or track your browsing
          behavior.
        </p>

        <h2 id="browsing">8. Browsing Activity</h2>
        <p>
          The Extension does not collect, sell, or transmit your browsing
          history. The Extension does not monitor the websites you visit for
          advertising, analytics, or user profiling. If the Extension requires
          access to a webpage for a particular feature, that access is limited to
          what is necessary for that feature to function.
        </p>

        <h2 id="remote-code">9. Remote Code</h2>
        <p>
          The Extension does not intentionally download or execute remote
          JavaScript code to provide its core functionality. The Extension&apos;s
          functionality is contained within the code submitted to and reviewed
          by the Chrome Web Store, except for standard external services that may
          be required for explicitly disclosed functionality.
        </p>

        <h2 id="third-party">10. Third-Party Services</h2>
        <p>
          The Extension does not use third-party analytics, advertising,
          tracking, or data-processing services.
        </p>

        <h2 id="sharing">11. Data Sharing</h2>
        <p>We do not sell or rent user data.</p>
        <p>We do not share user data with advertisers or data brokers.</p>
        <p>We only disclose information where necessary to:</p>
        <ul>
          <li>Provide a feature explicitly requested by the user;</li>
          <li>Operate a necessary third-party service;</li>
          <li>Comply with applicable law or a valid legal request; or</li>
          <li>Protect the security and integrity of the Extension.</li>
        </ul>

        <h2 id="security">12. Data Security</h2>
        <p>
          We take reasonable measures to protect information handled by the
          Extension. Because the Extension primarily stores settings locally in
          the user&apos;s browser and does not require an account, the amount of
          personal information handled by the Extension is intentionally limited.
          However, no method of electronic storage or transmission can be
          guaranteed to be completely secure.
        </p>

        <h2 id="children">13. Children&apos;s Privacy</h2>
        <p>
          The Extension is not specifically directed toward children. We do not
          knowingly collect personal information from children.
        </p>

        <h2 id="changes">14. Changes to This Privacy Policy</h2>
        <p>
          We may update this Privacy Policy when the Extension&apos;s
          functionality, data practices, or applicable requirements change. When
          we make changes, we will update the &ldquo;Last updated&rdquo; date at
          the top of this Privacy Policy.
        </p>

        <h2 id="contact">15. Contact Us</h2>
        <p>
          If you have questions about this Privacy Policy or the Extension&apos;s
          privacy practices, contact us at:
        </p>
        <div className="contact-card">
          <p>
            <strong>Email:</strong>{" "}
            <a href={`mailto:${site.email}`}>{site.email}</a>
          </p>
          <p>
            <strong>Extension:</strong> {site.extensionName}
          </p>
          <p>
            <strong>Developer:</strong>{" "}
            <a href={site.developerUrl} target="_blank" rel="noopener noreferrer">
              {site.developer}
            </a>
          </p>
          {site.website ? (
            <p>
              <strong>Website:</strong>{" "}
              <a href={site.website} target="_blank" rel="noopener noreferrer">
                {site.website}
              </a>
            </p>
          ) : null}
        </div>

        <div className="summary-box">
          <p style={{ margin: 0 }}>
            <strong>Summary:</strong> {site.extensionName} is designed to provide
            simple wellness reminders while minimizing data collection. Your
            reminder preferences are used to provide the Extension&apos;s
            functionality, and we do not sell or use your information for
            advertising or behavioral profiling.
          </p>
        </div>
      </div>
    </section>
  );
}

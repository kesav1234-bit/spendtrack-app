import React from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  CreditCard,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Wallet,
} from 'lucide-react';

interface OpeningIntroProps {
  onComplete: () => void;
}

const chartBars = [34, 48, 40, 62, 52, 72, 58, 84, 66, 92, 75, 100];

export const OpeningIntro: React.FC<OpeningIntroProps> = ({ onComplete }) => (
  <div className="landing-page" id="top">
    <header className="landing-header">
      <a className="landing-brand" href="#top" aria-label="SpendTrack home">
        <span className="landing-brand-mark"><Wallet aria-hidden="true" /></span>
        <span>SpendTrack</span>
      </a>

      <nav className="landing-nav" aria-label="Main navigation">
        <a href="#features">Features</a>
        <a href="#preview">Your overview</a>
        <a href="#privacy">Privacy</a>
      </nav>

      <button type="button" className="landing-signin" onClick={onComplete}>
        Log in <ArrowUpRight aria-hidden="true" />
      </button>
    </header>

    <main>
      <section className="landing-hero">
        <div className="landing-copy">
          <div className="landing-eyebrow">
            <span className="landing-eyebrow-dot" />
            A clearer view of your money
          </div>
          <h1>
            Money, made <span>clear.</span>
          </h1>
          <p className="landing-lede">
            Bring everyday spending, budgets, and investments together in one calm,
            easy-to-understand place.
          </p>
          <div className="landing-actions">
            <button type="button" className="landing-primary" onClick={onComplete}>
              Get started <ArrowRight aria-hidden="true" />
            </button>
            <a className="landing-secondary" href="#features">
              Explore the features <ArrowDown aria-hidden="true" />
            </a>
          </div>
          <div className="landing-trust">
            <span><ShieldCheck aria-hidden="true" /> Your account, your data</span>
            <span><TrendingUp aria-hidden="true" /> Progress you can understand</span>
          </div>
        </div>

        <div className="landing-visual" id="preview" aria-label="Illustrative SpendTrack dashboard preview">
          <div className="landing-visual-orb landing-visual-orb-one" />
          <div className="landing-visual-orb landing-visual-orb-two" />

          <div className="landing-dashboard">
            <div className="landing-window-bar">
              <span /><span /><span />
              <p>SpendTrack <b>/</b> Overview</p>
              <span className="landing-window-date">SAMPLE PREVIEW</span>
            </div>
            <div className="landing-dashboard-body">
              <div className="landing-dashboard-greeting">
                <div>
                  <span className="landing-preview-label">YOUR MONEY AT A GLANCE</span>
                  <h2>Small steps add up.</h2>
                </div>
                <span className="landing-avatar">S</span>
              </div>

              <div className="landing-summary-card">
                <div>
                  <span>Total balance</span>
                  <strong>₹84,250</strong>
                  <small><TrendingUp aria-hidden="true" /> 8.4% this month</small>
                </div>
                <div className="landing-balance-icon"><Wallet aria-hidden="true" /></div>
              </div>

              <div className="landing-chart-card">
                <div className="landing-chart-heading">
                  <span>Cash flow</span>
                  <span>Last 12 months <ArrowDown aria-hidden="true" /></span>
                </div>
                <div className="landing-chart">
                  {chartBars.map((height, index) => (
                    <span
                      key={index}
                      className={index === chartBars.length - 2 ? 'highlight' : ''}
                      style={{ height: `${height}%` }}
                    />
                  ))}
                </div>
                <div className="landing-chart-months">
                  <span>JAN</span><span>APR</span><span>JUL</span><span>OCT</span><span>DEC</span>
                </div>
              </div>

              <div className="landing-activity-card">
                <div className="landing-activity-heading">
                  <span>Recent activity</span><span>View all <ArrowRight aria-hidden="true" /></span>
                </div>
                <div className="landing-activity-row">
                  <span className="landing-activity-icon food"><CreditCard aria-hidden="true" /></span>
                  <span><b>Market &amp; groceries</b><small>Today · Daily needs</small></span>
                  <strong>−₹840</strong>
                </div>
                <div className="landing-activity-row">
                  <span className="landing-activity-icon income"><TrendingUp aria-hidden="true" /></span>
                  <span><b>Monthly income</b><small>Yesterday · Salary</small></span>
                  <strong className="positive">+₹32,000</strong>
                </div>
              </div>
            </div>
          </div>

          <div className="landing-phone" aria-hidden="true">
            <div className="landing-phone-notch" />
            <div className="landing-phone-top"><span>9:41</span><span>•••</span></div>
            <div className="landing-phone-title">Your overview <span>⌘</span></div>
            <div className="landing-phone-label">TOTAL BALANCE</div>
            <strong>₹84,250</strong>
            <div className="landing-phone-growth"><TrendingUp aria-hidden="true" /> You’re moving forward</div>
            <div className="landing-phone-chart">
              {chartBars.slice(1, 10).map((height, index) => (
                <span key={index} style={{ height: `${height}%` }} />
              ))}
            </div>
            <div className="landing-phone-bottom">
              <span><Wallet aria-hidden="true" /> Home</span>
              <span><BarChart3 aria-hidden="true" /> Insights</span>
              <span><CreditCard aria-hidden="true" /> Activity</span>
            </div>
          </div>

          <div className="landing-float-note">
            <span><Sparkles aria-hidden="true" /></span>
            <div><b>A little more clarity</b><small>Your month, in focus</small></div>
          </div>
        </div>
      </section>

      <section className="landing-proof-strip" aria-label="SpendTrack features">
        <span>Made for everyday money</span>
        <b><Wallet aria-hidden="true" /> Spending</b>
        <b><CalendarDays aria-hidden="true" /> Budgets</b>
        <b><TrendingUp aria-hidden="true" /> Investments</b>
        <b><BarChart3 aria-hidden="true" /> Insights</b>
      </section>

      <section className="landing-features" id="features">
        <div className="landing-section-intro">
          <span className="landing-section-kicker">A little more clarity, every day</span>
          <h2>Know where it goes.<br /><span>Choose where it grows.</span></h2>
          <p>SpendTrack keeps the moving parts of your money simple, so your next decision feels easier.</p>
        </div>

        <div className="landing-feature-grid">
          <article className="landing-feature-card landing-feature-card-tall">
            <span className="landing-feature-icon mint"><CreditCard aria-hidden="true" /></span>
            <h3>Keep up with the everyday</h3>
            <p>Log income, expenses, and transfers in moments. Add a note or category to make each entry useful later.</p>
            <div className="landing-mini-receipt">
              <div><span className="landing-mini-icon">↗</span><span><b>Lunch with friends</b><small>Today · Food</small></span><strong>−₹620</strong></div>
              <div><span className="landing-mini-icon blue">↓</span><span><b>Project payment</b><small>Yesterday · Income</small></span><strong className="positive">+₹8,500</strong></div>
              <div><span className="landing-mini-icon gold">↗</span><span><b>Monthly investment</b><small>Yesterday · Investing</small></span><strong>−₹2,000</strong></div>
            </div>
          </article>

          <article className="landing-feature-card">
            <span className="landing-feature-icon blue"><CalendarDays aria-hidden="true" /></span>
            <h3>Plan without the pressure</h3>
            <p>Set monthly limits that feel realistic and see how much room you have left at a glance.</p>
            <div className="landing-budget-demo">
              <div><span>Monthly budget</span><b>₹18,000 <small>of ₹25,000</small></b></div>
              <span className="landing-budget-track"><i /></span>
              <small>₹7,000 left to spend</small>
            </div>
          </article>

          <article className="landing-feature-card">
            <span className="landing-feature-icon gold"><TrendingUp aria-hidden="true" /></span>
            <h3>See progress take shape</h3>
            <p>Bring your investments into the same picture and follow how your plans change over time.</p>
            <div className="landing-growth-demo">
              <span>Invested value</span>
              <b>₹1,24,600</b>
              <svg viewBox="0 0 260 65" role="img" aria-label="Illustrative upward trend">
                <path d="M2 54 C 28 48, 34 58, 58 38 S 94 48, 113 31 S 150 44, 174 23 S 207 30, 230 13 S 248 18, 258 5" />
              </svg>
            </div>
          </article>
        </div>
      </section>

      <section className="landing-dark-panel" id="privacy">
        <div className="landing-dark-copy">
          <span className="landing-section-kicker">Built around your choices</span>
          <h2>Your money story,<br /><span>all in one view.</span></h2>
          <p>Move between your monthly activity, budgets, and investments without losing the bigger picture.</p>
          <button type="button" className="landing-dark-button" onClick={onComplete}>
            Open SpendTrack <ArrowRight aria-hidden="true" />
          </button>
          <div className="landing-privacy-note"><ShieldCheck aria-hidden="true" /> Your account data stays yours.</div>
        </div>

        <div className="landing-insights-card" aria-hidden="true">
          <div className="landing-insights-header"><span>Monthly insight</span><span>•••</span></div>
          <div className="landing-insights-title">A steady month</div>
          <p>Your spending stayed within your plan.</p>
          <div className="landing-insight-metric">
            <span className="metric-dot green" /><b>Income</b><strong>₹42,500</strong>
            <div><i style={{ width: '78%' }} /></div>
          </div>
          <div className="landing-insight-metric">
            <span className="metric-dot coral" /><b>Spending</b><strong>₹26,340</strong>
            <div><i style={{ width: '54%' }} /></div>
          </div>
          <div className="landing-insights-foot"><span>MORE ROOM FOR YOUR GOALS</span><TrendingUp aria-hidden="true" /></div>
        </div>
      </section>

      <section className="landing-final-cta">
        <span className="landing-section-kicker">A clearer start is one step away</span>
        <h2>Make your money easier to manage.</h2>
        <p>Start with what matters today. Build a picture that grows with you.</p>
        <button type="button" className="landing-primary" onClick={onComplete}>
          Get started <ArrowRight aria-hidden="true" />
        </button>
      </section>
    </main>

    <footer className="landing-footer">
      <a className="landing-brand" href="#top">
        <span className="landing-brand-mark"><Wallet aria-hidden="true" /></span>
        <span>SpendTrack</span>
      </a>
      <span>Personal finance, made more understandable.</span>
      <button type="button" onClick={onComplete}>Log in <ArrowUpRight aria-hidden="true" /></button>
    </footer>
  </div>
);

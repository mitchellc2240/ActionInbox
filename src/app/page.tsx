import Link from "next/link";
import { redirect } from "next/navigation";
import { Icon } from "@/components/icon";
import { ProductPreview } from "@/components/product-preview";
import { PublicHeader, SiteFooter } from "@/components/site-chrome";
import { getAuth } from "@/lib/auth";
import { planOptions } from "@/lib/plan-options";

const features = [
  { icon: "sparkles" as const, number: "01", title: "Summaries that get to the point", text: "See who needs what, by when, and the context that matters, without rereading a long thread.", note: "The important details, at a glance." },
  { icon: "tasks" as const, number: "02", title: "Tasks with real due dates", text: "Requests become tasks you accept or decline. “By Friday” becomes a date on your Calendar, with priorities and checkboxes.", note: "Less remembering. More doing." },
  { icon: "reply" as const, number: "03", title: "A reply draft in your tone", text: "Get a short, editable reply in the tone you choose, with your sign-off. Copy it into your email when it’s right.", note: "Your judgment. A helpful head start." },
];
const steps = [
  { title: "Bring an email", text: "Paste the email text, or upload or paste a screenshot of it." },
  { title: "Review the plan", text: "Read the summary, accept the tasks you want, and adjust dates or priorities." },
  { title: "Get it done", text: "Track tasks on your Calendar, check them off, and send the reply when it’s ready." },
];
const faqs = [
  { q: "Is ActionInbox free?", a: "Free includes 20 analyses per month. Plus is $5.99/month for 200, and Pro is $12.99/month for 500. All plans include summaries, tasks, Calendar, editable replies, and AI preferences." },
  { q: "What happens to the emails I paste?", a: "They’re sent to OpenAI to create your plan and aren’t stored by ActionInbox. Only the summary, tasks and draft are saved to your account, and you can delete them anytime." },
  { q: "Does ActionInbox read my inbox or send email?", a: "No. You choose exactly which email to analyze, and you send replies yourself. ActionInbox never connects to your inbox." },
  { q: "Can I cancel a subscription?", a: "Anytime, from your Account page. You keep it through the end of the period you paid for." },
];

export const dynamic = "force-dynamic";

export default async function Home() {
  const auth = getAuth();
  const session = auth ? (await auth.getSession()).data : null;
  if (session?.user) redirect("/workspace");


  return <>
    <a className="skip-link" href="#main">Skip to content</a>
    <PublicHeader sections />
    <main id="main" className="marketing">
      <section className="hero container">
        <div className="launch-badge"><span className="status-dot" /> Free during the public beta</div>
        <h1>Turn your inbox into<br className="desktop-break" /> an <span>action plan.</span></h1>
        <p className="hero-description">Paste a client email or drop in a screenshot. Get a clear summary,<br className="wide-break" /> tasks with real due dates, and a reply draft you can send.</p>
        <div className="hero-actions">
          <Link className="button button-primary" href="/account?mode=signup">Create a free account <Icon name="arrow" /></Link>
          <a className="text-link" href="#how-it-works">See how it works <span aria-hidden="true">↓</span></a>
        </div>
        <p className="hero-note">No credit card needed. Built for people with more to do than time to read.</p>
        <ProductPreview />
      </section>

      <section className="audience-strip" aria-label="Who it's for">
        <div className="container">
          <p>Made for the people who keep things moving</p>
          <div><span>Busy professionals</span><span aria-hidden="true" className="audience-dot">✳</span><span>Independent freelancers</span><span aria-hidden="true" className="audience-dot">✳</span><span>Small-business owners</span></div>
        </div>
      </section>

      <section id="features" className="section container" aria-labelledby="features-heading">
        <div className="section-heading">
          <div><p className="eyebrow">Less inbox. More intention.</p><h2 id="features-heading">A busy inbox shouldn’t<br />run your day.</h2></div>
          <p>Important work gets buried in long threads.<br className="desktop-break" /> ActionInbox pulls it into a plan you control.</p>
        </div>
        <div className="feature-grid">
          {features.map((feature) => <article className="feature-card" key={feature.number}>
            <div className="feature-top"><span className="feature-icon"><Icon name={feature.icon} /></span><span aria-hidden="true">{feature.number}</span></div>
            <h3>{feature.title}</h3>
            <p>{feature.text}</p>
            <div className="feature-note"><Icon name="check" />{feature.note}</div>
          </article>)}
        </div>
      </section>

      <section id="how-it-works" className="workflow-section" aria-labelledby="workflow-heading">
        <div className="container">
          <div className="workflow-intro">
            <p className="eyebrow">A simple workflow, by design</p>
            <h2 id="workflow-heading">From “I’ll get to it”<br />to “I know what’s next.”</h2>
            <p>One email in. A clear plan out, usually in under 15 seconds.</p>
          </div>
          <ol className="steps">{steps.map((step, i) => <li key={step.title}><span className="step-number" aria-hidden="true">0{i + 1}</span><div><h3>{step.title}</h3><p>{step.text}</p></div></li>)}</ol>
        </div>
      </section>

      <section id="pricing" className="section container" aria-labelledby="pricing-heading">
        <div className="section-heading">
          <div><p className="eyebrow">Pricing</p><h2 id="pricing-heading">A plan for your workload.</h2></div>
          <p>Start free. Choose more analyses when you need them.</p>
        </div>
        <div className="pricing-grid">
          {Object.entries(planOptions).map(([key, plan]) => <article key={key} className={`price-card ${key === "plus" ? "price-card-featured" : ""}`}>
            <h3>{plan.name}</h3>
            <p className="price-amount"><strong>${plan.price.toFixed(2)}</strong><span> / month</span></p>
            <p>{plan.description}</p>
            <ul>
              <li><Icon name="check" />{plan.limit} analyses per month</li>
              <li><Icon name="check" />Summaries, tasks and editable replies</li>
              <li><Icon name="check" />Text and screenshots</li>
              <li><Icon name="check" />Calendar, priorities and AI preferences</li>
              {key === "pro" && <li><Icon name="check" />Outlook selected-email add-in</li>}
            </ul>
            <Link className={`button ${key === "plus" ? "button-primary" : "button-secondary"}`} href="/account?mode=signup">{key === "free" ? "Create a free account" : `Explore ${plan.name}`}</Link>
          </article>)}
        </div>
      </section>

      <section id="faq" className="section container faq" aria-labelledby="faq-heading">
        <div className="faq-intro">
          <p className="eyebrow">Questions</p>
          <h2 id="faq-heading">Good to know.</h2>
          <p className="faq-more">More detail in the <Link href="/privacy">Privacy Policy</Link> and <Link href="/terms">Terms</Link>.</p>
        </div>
        <div className="faq-list">
          {faqs.map((item) => <details key={item.q}><summary>{item.q}</summary><p>{item.a}</p></details>)}
        </div>
      </section>

      <section className="container cta-section" aria-labelledby="cta-heading">
        <div className="cta-panel">
          <div className="launch-badge"><span className="status-dot" /> Free during the beta</div>
          <h2 id="cta-heading">Your next email,<br />already organized.</h2>
          <p>Try it with the email that’s been sitting in your inbox.</p>
          <Link className="button button-light" href="/account?mode=signup">Get started free <Icon name="arrow" /></Link>
          <p className="cta-note">Paste an email, review the plan, and track what’s done.</p>
        </div>
      </section>
    </main>
    <SiteFooter />
  </>;
}

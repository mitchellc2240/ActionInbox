import { Icon } from "./icon";

const tasks = [
  { title: "Send the updated proposal", due: "Due Fri, Dec 4", priority: "Urgent" },
  { title: "Review the homepage design", due: "Due Wed, Dec 2", priority: null },
  { title: "Confirm a kickoff time", due: null, priority: null },
];

/** A static picture of the real Workspace, built from a fictional email. Decorative for assistive tech beyond its label. */
export function ProductPreview() {
  return <figure className="preview" aria-label="Example: an email from Jordan Lee turned into a summary, three tasks and a draft reply">
    <div className="preview-top" aria-hidden="true">
      <span className="window-dots"><i /><i /><i /></span>
      <span>actioninbox · Workspace</span>
      <span />
    </div>
    <div className="preview-body" aria-hidden="true">
      <div className="preview-email">
        <p className="preview-label">Pasted email</p>
        <div className="preview-sender"><span className="preview-avatar">JL</span><div><strong>Jordan Lee</strong><span>Website launch: next steps</span></div></div>
        <p className="preview-quote">Hi Sam, could you send the updated proposal by Friday? We’ll also need you to review the homepage design by Wednesday and confirm a kickoff time.</p>
        <span className="preview-button">Analyze email</span>
      </div>
      <div className="preview-plan">
        <div className="preview-plan-head"><strong>Website launch: next steps</strong><span className="preview-badge">3 open tasks</span></div>
        <div className="preview-summary"><Icon name="sparkles" /><p>Jordan needs the updated proposal by Friday, a homepage design review by Wednesday, and a kickoff time.</p></div>
        <ul className="preview-tasks">
          {tasks.map((task) => <li key={task.title}>
            <span className="preview-check" />
            <span><strong>{task.title}</strong>{task.due && <small>{task.due}</small>}</span>
            {task.priority && <span className="preview-priority">{task.priority}</span>}
          </li>)}
        </ul>
        <div className="preview-reply"><Icon name="reply" /><p>Hi Jordan, thanks for the update. I’ll send the revised proposal by Friday and review the homepage by Wednesday. Would Monday at 10am work for kickoff?</p></div>
      </div>
    </div>
    <figcaption>Example plan from a fictional email.</figcaption>
  </figure>;
}

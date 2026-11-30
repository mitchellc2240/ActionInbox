"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { formatCalendarDate, formatDueDate } from "@/lib/deadlines";
import { taskPriorities, type TaskPriority } from "@/lib/task-priorities";
import { TaskCheckbox } from "../task-checkbox";
import { TaskEditor } from "../task-editor";
import styles from "../workspace.module.css";
import calendar from "./calendar.module.css";

type AgendaTask = {
  planId: string;
  planTitle: string | null;
  assignedBy: string | null;
  index: number;
  title: string;
  done: boolean;
  date: string | null;
  deadline: string | null;
  priority?: TaskPriority | null;
  deadlineSuggested?: boolean;
};

function taskKey(task: AgendaTask) {
  return `${task.planId}-${task.index}`;
}

function TaskRow({ task, selected, onSelect }: { task: AgendaTask; selected: boolean; onSelect: () => void }) {
  return (
    <li className={calendar.task} data-selected={selected || undefined}>
      <TaskCheckbox planId={task.planId} index={task.index} title={task.title} done={task.done} />
      <button type="button" className={calendar.taskName} id={`task-${taskKey(task)}`}
        onClick={onSelect} aria-expanded={selected} aria-controls={selected ? "calendar-task-details" : undefined}>
        <span>
          <span className={task.done ? styles.done : undefined}>{task.title}</span>
          {task.deadlineSuggested && <span className={styles.muted}>Suggested date</span>}
          {task.assignedBy && <span className={styles.assignedBy}>Assigned by {task.assignedBy}</span>}
        </span>
        {task.priority && <span className={styles.priority} data-priority={task.priority}>{taskPriorities[task.priority]}</span>}
      </button>
    </li>
  );
}

export function AgendaList({ dated, undated, today }: { dated: [string, AgendaTask[]][]; undated: AgendaTask[]; today: string }) {
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const detail = useRef<HTMLElement>(null);
  const selected = dated.flatMap(([, tasks]) => tasks).concat(undated).find((task) => taskKey(task) === selectedKey);

  useEffect(() => {
    if (selectedKey) {
      detail.current?.querySelector("h3")?.focus({ preventScroll: true });
      if (window.matchMedia("(max-width: 760px)").matches) detail.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [selectedKey]);

  function close() {
    document.getElementById(`task-${selectedKey}`)?.focus();
    setSelectedKey(null);
  }

  const taskList = (tasks: AgendaTask[]) => (
    <ul className={calendar.taskList}>
      {tasks.map((task) => {
        const key = taskKey(task);
        return <TaskRow key={key} task={task} selected={selectedKey === key}
          onSelect={() => setSelectedKey(selectedKey === key ? null : key)} />;
      })}
    </ul>
  );

  return (
    <div className={selected ? calendar.agendaSplit : undefined}>
      <div>
        {dated.map(([date, tasks]) => {
          const overdue = date < today && tasks.some((task) => !task.done);
          return <section key={date} id={`tasks-${date}`} className={calendar.group}>
            <h3 data-today={date === today || undefined} data-overdue={overdue || undefined}>
              <time dateTime={date}>{formatCalendarDate(new Date(`${date}T00:00:00Z`), { weekday: "short", month: "short", day: "numeric", year: "numeric" })}</time>
              {date === today && " · Today"}
              {overdue && " · Overdue"}
            </h3>
            {taskList(tasks)}
          </section>;
        })}
        {undated.length > 0 && <section className={calendar.group}><h3>No due date</h3>{taskList(undated)}</section>}
      </div>
      {selected && (
        <aside ref={detail} className={calendar.detail} id="calendar-task-details" aria-labelledby="task-detail-title">
          <div className={calendar.detailHeader}>
            <h3 id="task-detail-title" tabIndex={-1}>{selected.title}</h3>
            <button type="button" className={calendar.closeDetails} aria-label="Close task details" onClick={close}>×</button>
          </div>
          <p className={styles.muted}>
            From <Link href={`/workspace?plan=${selected.planId}#plan-${selected.planId}`}>{selected.planTitle ?? "Email plan"}</Link>
            {selected.date && <> · {selected.deadlineSuggested ? "Suggested date: " : "Due "}{formatDueDate(selected.date)}</>}
          </p>
          {selected.assignedBy && <p className={styles.muted}>Assigned by {selected.assignedBy}</p>}
          {!selected.date && selected.deadline && <p className={styles.note}>Email deadline: &ldquo;{selected.deadline}&rdquo;</p>}
          <TaskEditor key={selectedKey} planId={selected.planId} index={selected.index} dueDate={selected.date}
            priority={selected.priority} expanded />
        </aside>
      )}
    </div>
  );
}

import type { ReactNode } from "react";
import styles from "./CustomerLoginTicket.module.css";

export default function CustomerLoginTicket({
  stage,
  children,
}: {
  stage: "details" | "code" | "complete";
  children: ReactNode;
}) {
  return (
    <div className={styles.ticket} data-stage={stage}>
      {stage !== "complete" && (
        <ol className={styles.steps} aria-label="Sign-in progress">
          <li aria-current={stage === "details" ? "step" : undefined}>Your details</li>
          <li aria-current={stage === "code" ? "step" : undefined}>Verification</li>
        </ol>
      )}
      <div className={styles.body}>{children}</div>
    </div>
  );
}

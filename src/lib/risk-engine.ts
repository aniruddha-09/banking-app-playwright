import type { Account, Card, RiskEvaluation, RiskRuleHit, Transfer } from "./types";

export const HIGH_VALUE_CENTS = 250_000;
export const VELOCITY_WINDOW_MS = 60_000;
export const VELOCITY_THRESHOLD = 4;

const SANCTIONED_PATTERNS: Array<{ id: string; pattern: RegExp; label: string }> = [
  { id: "SANCTIONED_RECIPIENT", pattern: /sanctioned/i, label: "Sanctioned recipient" },
  { id: "BLOCKED_RECIPIENT", pattern: /blocked@/i, label: "Blocked recipient mailbox" },
  { id: "OFFSHORE_SHELL", pattern: /offshore-shell/i, label: "Offshore shell recipient" },
];

export type RiskContext = {
  source: Account;
  sourceCard?: Card;
  recipientName?: string;
  amountCents: number;
  recentTransfers: Transfer[];
  now?: number;
};

function hit(id: string, label: string, detail: string): RiskRuleHit {
  return { id, label, detail };
}

export function evaluateRisk(context: RiskContext): RiskEvaluation {
  const triggeredRules: RiskRuleHit[] = [];
  const recipient = context.recipientName?.trim() ?? "";

  if (context.source.frozen || context.sourceCard?.frozen) {
    triggeredRules.push(
      hit("SOURCE_FROZEN", "Source account frozen", "Outbound transfers are blocked while the source account or debit card is frozen."),
    );
  }

  for (const rule of SANCTIONED_PATTERNS) {
    if (recipient && rule.pattern.test(recipient)) {
      triggeredRules.push(
        hit(rule.id, rule.label, `Destination "${recipient}" matches the ${rule.label.toLowerCase()} pattern.`),
      );
    }
  }

  if (triggeredRules.length > 0) {
    return {
      decision: "block",
      riskScore: 100,
      triggeredRules,
    };
  }

  if (context.amountCents >= HIGH_VALUE_CENTS) {
    triggeredRules.push(
      hit(
        "HIGH_VALUE",
        "High-value transfer",
        `Amount is at or above the $2,500.00 review threshold.`,
      ),
    );
  }

  const now = context.now ?? Date.now();
  // Velocity applies to outbound recipient payments. Internal book transfers stay
  // eligible for concurrency settlement until the source balance is exhausted.
  const recentCount = recipient
    ? context.recentTransfers.filter((transfer) => {
        if (transfer.fromAccountId !== context.source.id || !transfer.recipientName) {
          return false;
        }
        if (transfer.status === "rejected" || transfer.status === "blocked") {
          return false;
        }
        return now - new Date(transfer.createdAt).getTime() <= VELOCITY_WINDOW_MS;
      }).length
    : 0;

  if (recentCount + 1 >= VELOCITY_THRESHOLD) {
    triggeredRules.push(
      hit(
        "VELOCITY_BURST",
        "Velocity burst",
        `This would be transfer ${recentCount + 1} from the source account within 60 seconds.`,
      ),
    );
  }

  if (triggeredRules.length > 0) {
    const riskScore = Math.min(95, 55 + triggeredRules.length * 15 + (context.amountCents >= HIGH_VALUE_CENTS ? 10 : 0));
    return {
      decision: "review",
      riskScore,
      triggeredRules,
    };
  }

  return {
    decision: "approve",
    riskScore: 8,
    triggeredRules: [],
  };
}

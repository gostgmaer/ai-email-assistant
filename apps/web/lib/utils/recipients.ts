import type { RecipientInput } from "@/lib/services/email.service";
import type { Participant } from "@/lib/api/types";

/** Parses a comma-separated list of addresses into recipient objects. */
export function parseRecipients(value: string): RecipientInput[] {
  return value
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((address) => ({ address }));
}

// Deliberately loose (the server does the strict check): catches typos
// like a missing "@" or domain before the request, with a readable message.
const EMAIL_SHAPE = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/;

/** The entries of a comma-separated list that aren't email addresses. */
export function invalidRecipients(value: string | undefined): string[] {
  return parseRecipients(value ?? "")
    .map((recipient) => recipient.address)
    .filter((address) => !EMAIL_SHAPE.test(address));
}

/** A form error for a recipient field, or undefined when it's fine. */
export function recipientsError(value: string | undefined): string | undefined {
  const invalid = invalidRecipients(value);
  if (!invalid.length) return undefined;
  return invalid.length === 1
    ? `"${invalid[0]}" isn't a valid email address`
    : `These aren't valid email addresses: ${invalid.map((a) => `"${a}"`).join(", ")}`;
}

export function recipientsToInputValue(list: Participant[]): string {
  return list.map((participant) => participant.address).join(", ");
}

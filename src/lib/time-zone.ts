import { cookies } from "next/headers";
import { localDate, validTimeZone } from "./deadlines";

export const timeZoneCookie = "actioninbox_tz";

/** The signed-in browser's time zone, saved by <TimeZoneSync />. Falls back to UTC. */
export async function userTimeZone() {
  return validTimeZone((await cookies()).get(timeZoneCookie)?.value);
}

export async function userToday() {
  return localDate(new Date(), await userTimeZone());
}

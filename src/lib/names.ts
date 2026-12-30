// The first name, to greet someone. Anyone can type anything as a name and
// have it emailed to another person, so links and the like are left out.
export function firstName(fullName: unknown) {
  const first = typeof fullName === "string" ? fullName.trim().split(/\s+/)[0] : "";
  return /^[\p{L}\p{M}'’-]{1,30}$/u.test(first) ? first : "";
}

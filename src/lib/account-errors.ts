import { cleanEmail, emailError, isPhone } from "@/lib/contact";

// Used by the forms and again by the server. The values are the codes found
// under account.signUp.errors in the dictionaries.
export type SignUpField = "fullName" | "email" | "password";
export type AccountErrors = Partial<Record<SignUpField | "phone", string>>;

const isEmpty = (value: unknown) =>
  typeof value !== "string" || value.trim().length === 0;

export function profileErrors(values: { fullName: unknown; phone: unknown }) {
  const errors: AccountErrors = {};
  if (isEmpty(values.fullName)) errors.fullName = "required";
  // Optional here: booking asks for it, which is when the guide needs it.
  if (!isEmpty(values.phone) && !isPhone(values.phone)) {
    errors.phone = "invalidPhone";
  }
  return errors;
}

export function passwordError(password: unknown) {
  if (typeof password !== "string" || password.length === 0) return "required";
  if (password.length < 8) return "shortPassword";
  // Supabase refuses more than 72 bytes.
  return new TextEncoder().encode(password).length > 72 ? "longPassword" : null;
}

export function signUpErrors(values: Partial<Record<SignUpField, unknown>>) {
  const errors: AccountErrors = {};
  if (isEmpty(values.fullName)) errors.fullName = "required";
  const email = emailError(cleanEmail(values.email));
  if (email) errors.email = email;
  const password = passwordError(values.password);
  if (password) errors.password = password;
  return errors;
}

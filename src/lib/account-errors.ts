import { cleanEmail, emailError, isPhone } from "@/lib/contact";

// Used by the forms and again by the server. The values are the codes found
// under account.signUp.errors in the dictionaries.
export type AccountField =
  | "fullName"
  | "email"
  | "phone"
  | "password"
  | "confirmPassword";
export type AccountErrors = Partial<Record<AccountField, string>>;

const isEmpty = (value: unknown) =>
  typeof value !== "string" || value.trim().length === 0;

export function profileErrors(values: { fullName: unknown; phone: unknown }) {
  const errors: AccountErrors = {};
  if (isEmpty(values.fullName)) errors.fullName = "required";
  if (!isPhone(values.phone)) {
    errors.phone = isEmpty(values.phone) ? "required" : "invalidPhone";
  }
  return errors;
}

export function signUpErrors(values: Record<AccountField, unknown>) {
  const errors = profileErrors(values);
  const email = emailError(cleanEmail(values.email));
  if (email) errors.email = email;

  const { password, confirmPassword } = values;
  if (typeof password !== "string" || password.length === 0) {
    errors.password = "required";
  } else if (password.length < 8) {
    errors.password = "shortPassword";
  } else if (password !== confirmPassword) {
    errors.confirmPassword = "passwordMismatch";
  }
  return errors;
}

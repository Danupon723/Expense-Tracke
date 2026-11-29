// แยกจาก actions.ts เพราะไฟล์ "use server" export ได้เฉพาะ async function

export type AuthFormState = {
  error?: string;
  fieldErrors?: Partial<Record<"email" | "password" | "confirmPassword", string>>;
  success?: string;
  email?: string;
};

export const MIN_PASSWORD_LENGTH = 8;

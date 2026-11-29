// แยกจาก actions.ts เพราะไฟล์ "use server" export ได้เฉพาะ async function

export type AccountFormState = {
  error?: string;
  success?: string;
  fieldErrors?: Record<string, string | undefined>;
};

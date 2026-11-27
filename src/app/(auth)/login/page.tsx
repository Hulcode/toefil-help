import LoginForm from "@/components/auth/login-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ verified?: string; verification?: string }>;
}) {
  const { verified, verification } = await searchParams;
  return (
    <main className="flex w-full max-w-md items-center px-1">
      <LoginForm verified={verified === "1"} verificationRequired={verification === "required"} />
    </main>
  );
}

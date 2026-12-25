import { SignInForm } from '../components/SignInForm';
import { usePageMeta } from '@/shared/hooks/use-page-meta';

export function SignInPage() {
  usePageMeta('Sign in');

  return (
    <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-sm">
        <SignInForm />
      </div>
    </div>
  );
}

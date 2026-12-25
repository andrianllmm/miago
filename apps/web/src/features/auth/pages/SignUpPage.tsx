import { SignUpForm } from '../components/SignUpForm';
import { usePageMeta } from '@/shared/hooks/use-page-meta';

export function SignUpPage() {
  usePageMeta('Sign up');

  return (
    <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-sm">
        <SignUpForm />
      </div>
    </div>
  );
}

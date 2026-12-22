import { type ButtonHTMLAttributes, forwardRef } from 'react';

interface LoginButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label?: string;
  variant?: 'primary' | 'outline';
}

const LoginButton = forwardRef<HTMLButtonElement, LoginButtonProps>(
  ({ label = 'Đăng nhập', variant = 'primary', className = '', onClick, ...rest }, ref) => {
    const baseStyles = 'rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed';

    const variants = {
      primary: 'bg-blue-600 text-white hover:bg-blue-700',
      outline: 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50',
    };

    return (
      <button
        ref={ref}
        type="button"
        className={`${baseStyles} ${variants[variant]} ${className}`}
        onClick={onClick}
        {...rest}
      >
        {label}
      </button>
    );
  }
);

LoginButton.displayName = 'LoginButton';

export default LoginButton;
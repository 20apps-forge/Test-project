import { ReactNode } from 'react';

export interface MainLayoutProps {
  topNav?: ReactNode;
  children: ReactNode;
}

export function MainLayout({ topNav, children }: MainLayoutProps) {
  return (
    <div className="flex flex-col h-screen bg-fb-bg overflow-hidden font-sans text-gray-900">
      {topNav ?? null}
      <div className="flex flex-1 overflow-hidden">{children}</div>
    </div>
  );
}

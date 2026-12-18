import type {Metadata} from 'next';
import type {ReactNode} from 'react';
import {WorkspaceShell} from '../src/ui/WorkspaceShell';
import './globals.css';

export const metadata: Metadata = {
  title: 'Clipzen Studio',
  description: 'Internal workspace for creating educational videos.',
};

export default function RootLayout({children}: {children: ReactNode}) {
  return <html lang="en"><body><WorkspaceShell>{children}</WorkspaceShell></body></html>;
}

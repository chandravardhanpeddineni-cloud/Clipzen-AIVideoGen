import type {SVGProps} from 'react';

type IconName = 'dashboard' | 'video' | 'settings' | 'plus' | 'arrow' | 'layers' | 'menu' | 'close' | 'film';
const paths: Record<IconName, React.ReactNode> = {
  dashboard: <><rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/></>,
  video: <><rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/></>,
  settings: <><path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2.5" fill="currentColor" stroke="none"/><circle cx="15" cy="17" r="2.5" fill="currentColor" stroke="none"/></>,
  plus: <path d="M12 5v14M5 12h14"/>,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6"/>,
  layers: <><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/></>,
  menu: <path d="M4 7h16M4 12h16M4 17h16"/>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  film: <><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4m-4 6h4m10-6h4m-4 6h4"/></>,
};
export function Icon({name, ...props}: SVGProps<SVGSVGElement> & {name: IconName}) {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{paths[name]}</svg>;
}
export function BrandMark() {
  return <svg width="36" height="36" viewBox="0 0 36 36" fill="none" aria-hidden="true"><path d="M5 12 18 5l13 7-13 7L5 12Z" fill="#A7EBCB"/><path d="m5 18 13 7 13-7v5l-13 8-13-8v-5Z" fill="#71CDA6"/><path d="m5 15 13 7 13-7v3l-13 8-13-8v-3Z" fill="#A7EBCB"/></svg>;
}
